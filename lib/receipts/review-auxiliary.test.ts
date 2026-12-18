import { canDraftBooking, needsEnvironmentCheck } from "./reading/booking-draft";
import { tableRowEvidence } from "./table-workflow";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import crypto from "node:crypto";
import test from "node:test";
import ts from "typescript";

// Execute the actual action with isolated transactional doubles. No live DB,
// Storage, credentials, AI, or Next runtime is imported.
const source = readFileSync(new URL("../../app/actions/receiptActions.ts", import.meta.url), "utf8");
const action = source.slice(source.indexOf("export async function reviewDetectedDocument("),
  source.indexOf("export async function continueLegacyDetectedDocumentWithManualDraft"));
const compiled = ts.transpileModule(action.replace("export async", "async"), {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
}).outputText;

type Audit = { id: number; action: string; userId: number; companyId: number;
  parentEntityType: string; parentEntityId: number; metadata: Record<string, unknown> };
function harness(options: { learningFails?: boolean; auditFails?: boolean;
  materializationFails?: boolean; schedulingFails?: boolean } = {}) {
  let state = {
    document: {
      id: 9001, receiptId: 9000, receipt: { companyId: 7 },
      merchantName: "Synthetic merchant", documentType: "ACCOUNTING_DOCUMENT",
      classificationSource: "AI", bookingEntries: [], entityLinks: [],
      contentRevision: 1, reviewedContentRevision: null as number | null,
      reviewedAt: null as Date | null, disposedAt: null, disposition: null,
      duplicateMarkedAt: null, approvedAt: null, voucherNumber: null,
      pageNumber: null, extractionMetadata: {},
    },
    receiptStatus: "NEW", audits: [] as Audit[], patternWrites: 0, productWrites: 0,
  };
  const callbacks: Array<() => Promise<void>> = [];
  let transactionCount = 0;
  let companyLocks = 0;
  const makeTx = (draft: typeof state) => ({
    aiDetectedDocument: {
      findFirst: async ({ where }: { where: Record<string, unknown> }) => {
        assert.equal((where.receipt as { companyId: number }).companyId, 7);
        if ("reviewedAt" in where && (
          draft.document.contentRevision !== where.contentRevision ||
          draft.document.reviewedContentRevision !== where.reviewedContentRevision ||
          draft.document.reviewedAt?.getTime() !== (where.reviewedAt as Date).getTime()
        )) return null;
        return structuredClone(draft.document);
      },
      updateMany: async ({ where, data }: { where: Record<string, unknown>; data: object }) => {
        if (draft.document.contentRevision !== where.contentRevision || draft.document.reviewedAt !== null) return { count: 0 };
        Object.assign(draft.document, data);
        return { count: 1 };
      },
    },
    receipt: { update: async ({ data }: { data: { status: string } }) => { draft.receiptStatus = data.status; } },
    auditEvent: {
      create: async ({ data }: { data: Omit<Audit, "id"> }) => {
        if (options.auditFails && data.action === "REVIEW_DETECTED_DOCUMENT") throw Error("audit unavailable");
        const event = { id: draft.audits.length + 1, ...data };
        draft.audits.push(event);
        return event;
      },
      findFirst: async () => draft.audits.find(a => a.action === "REVIEW_LEARNING_COMPLETED") ?? null,
    },
    draft,
  });
  const deps = {
    tableRowEvidence, canDraftBooking, needsEnvironmentCheck,
    learnReviewedRules: async () => 0, // No booking lines in this isolated fixture.
    crypto, console: { info: () => {}, error: () => {} },
    Prisma: { TransactionIsolationLevel: { Serializable: "Serializable" } },
    requireActiveCompanyReviewBookkeepingAccess: async () => 7,
    getEffectiveUser: async () => ({ id: 13 }),
    lockDocumentIdentityCompany: async () => { companyLocks++; },
    allowFinancialEvent: async () => true,
    financialTemplate: "LES-06-v1",
    ruleRecord: (value: unknown) => value ?? {},
    materializeReviewedPaymentSchedule: async () => {},
    materializeReviewedFinancialDocument: async () => {
      if (options.materializationFails) throw Error("financial materialization failed");
    },
    learnConfirmedAccountSelectionPatterns: async (tx: ReturnType<typeof makeTx>) => { tx.draft.patternWrites++; },
    learnGlobalProductKnowledgeFromReview: async (tx: ReturnType<typeof makeTx>) => {
      if (options.learningFails) throw Object.assign(Error("expired transaction"), { code: "P2028" });
      tx.draft.productWrites++;
      return { learned: 4 };
    },
    after: (callback: () => Promise<void>) => {
      if (options.schedulingFails) throw Error("scheduler unavailable");
      callbacks.push(callback);
    },
    revalidatePath: () => {},
    prisma: {
      aiDetectedDocument: { findFirst: async () => structuredClone(state.document) },
      auditEvent: { create: async (args: Parameters<ReturnType<typeof makeTx>["auditEvent"]["create"]>[0]) => makeTx(state).auditEvent.create(args) },
      $transaction: async (callback: (tx: ReturnType<typeof makeTx>) => Promise<unknown>, txOptions?: object) => {
        transactionCount++;
        if (transactionCount > 1) assert.deepEqual(txOptions, { isolationLevel: "Serializable" });
        const draft = structuredClone(state);
        const result = await callback(makeTx(draft));
        state = draft;
        return result;
      },
    },
  };
  const run = new Function(...Object.keys(deps), `${compiled}; return reviewDetectedDocument;`)(...Object.values(deps)) as (id: number) => Promise<void>;
  return { run: () => run(9001), callbacks, state: () => state, companyLocks: () => companyLocks };
}

test("review and actor audit commit before any learning runs", async () => {
  const h = harness();
  await h.run();
  assert.equal(h.state().receiptStatus, "REVIEWED");
  assert.ok(h.state().document.reviewedAt);
  assert.equal(h.state().document.reviewedContentRevision, 1);
  assert.equal(h.state().patternWrites, 0);
  assert.equal(h.state().productWrites, 0);
  const audit = h.state().audits[0];
  assert.equal(audit.action, "REVIEW_DETECTED_DOCUMENT");
  assert.equal(audit.userId, 13);
  assert.equal(audit.companyId, 7);
  assert.equal(audit.parentEntityType, "Receipt");
  assert.equal(audit.parentEntityId, 9000);
  assert.equal(h.callbacks.length, 1);
});

test("P2028 in product learning rolls back only auxiliary writes and records failure", async () => {
  const h = harness({ learningFails: true });
  await h.run();
  const reviewedAt = h.state().document.reviewedAt?.getTime();
  await h.callbacks[0]();
  assert.equal(h.state().document.reviewedAt?.getTime(), reviewedAt);
  assert.equal(h.state().receiptStatus, "REVIEWED");
  assert.equal(h.state().patternWrites, 0);
  assert.equal(h.state().productWrites, 0);
  assert.equal(h.state().audits[1].action, "REVIEW_LEARNING_FAILED");
  assert.equal(h.state().audits[1].metadata.errorCode, "P2028");
  assert.equal(h.state().audits[1].userId, 13);
});

test("audit failure prevents review and schedules no background work", async () => {
  const h = harness({ auditFails: true });
  await assert.rejects(h.run(), /audit unavailable/);
  assert.equal(h.state().document.reviewedAt, null);
  assert.equal(h.state().receiptStatus, "NEW");
  assert.equal(h.callbacks.length, 0);
});

test("necessary financial failure still rolls back review atomically", async () => {
  const h = harness({ materializationFails: true });
  await assert.rejects(h.run(), /financial materialization failed/);
  assert.equal(h.state().document.reviewedAt, null);
  assert.equal(h.callbacks.length, 0);
});

test("changed content is not learned and is recorded as skipped", async () => {
  const h = harness();
  await h.run();
  h.state().document.contentRevision = 2;
  h.state().document.reviewedAt = null;
  await h.callbacks[0]();
  assert.equal(h.state().productWrites, 0);
  assert.equal(h.state().patternWrites, 0);
  assert.equal(h.state().audits[1].action, "REVIEW_LEARNING_SKIPPED");
});

test("repeated callback does not repeat completed learning", async () => {
  const h = harness();
  await h.run();
  await h.callbacks[0]();
  await h.callbacks[0]();
  assert.equal(h.state().productWrites, 1);
  assert.equal(h.state().patternWrites, 1);
  assert.equal(h.state().audits.filter(a => a.action === "REVIEW_LEARNING_COMPLETED").length, 1);
  assert.equal(h.companyLocks(), 1, "learning must not reacquire the company bookkeeping lock");
});

test("scheduling failure never reports committed review as failed", async () => {
  const h = harness({ schedulingFails: true });
  await h.run();
  assert.ok(h.state().document.reviewedAt);
  assert.equal(h.state().audits[1].action, "REVIEW_LEARNING_FAILED");
});
