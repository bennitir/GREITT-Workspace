import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";
import { originalReceiptFileName, unreadReceiptWhere } from "./unread-reading";
import type { ReceiptReadResult } from "./unread-reading";

// Exercise the actual public action and shared lease, with no network or AI.
const source = readFileSync(new URL("../../app/actions/receiptActions.ts", import.meta.url), "utf8");
const actions = source.slice(source.indexOf("async function withReceiptAnalysisLease<"), source.indexOf("async function reconcileReceiptAfterKnowledgeChange("));
const compiled = ts.transpileModule(actions.replaceAll("export async", "async"), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS } }).outputText;

function fixture(options: { company?: number; read?: boolean; permitted?: boolean; fail?: boolean; hold?: Promise<void>; attention?: boolean } = {}) {
  let analyzed = options.read ?? false;
  let lease: Date | null = null;
  let calls = 0;
  let failures = 0;
  const companyId = options.company ?? 7;
  const deps = {
    requireActiveCompanyPrepareBookkeepingAccess: async () => {
      if (options.permitted === false) throw new Error("Not permitted");
      return 7;
    },
    unreadReceiptWhere,
    prisma: { receipt: {
      findFirst: async ({ where }: { where: { companyId: number; AND?: unknown } }) =>
        where.companyId !== companyId || ("AND" in where && analyzed) ? null : { id: 11 },
      findUniqueOrThrow: async () => ({ status: options.attention ? "NEEDS_ATTENTION" : "NEW", aiDetectedDocuments: [{ duplicateMarkedAt: options.attention ? new Date() : null, needsAttentionAt: null }] }),
      updateMany: async ({ where, data }: { where: { analysisLeaseUntil?: Date }; data: { analysisLeaseUntil?: Date | null; status?: string } }) => {
        if ("analysisLeaseUntil" in data) {
          if (data.analysisLeaseUntil) {
            if (lease && lease > new Date()) return { count: 0 };
            lease = data.analysisLeaseUntil;
          } else if (where.analysisLeaseUntil === lease) lease = null;
          return { count: 1 };
        }
        if (!analyzed && data.status === "NEEDS_ATTENTION") failures++;
        return { count: analyzed ? 0 : 1 };
      },
    } },
    analyzeReceiptWithAIInternal: async () => {
      calls++;
      await options.hold;
      if (options.fail) throw new Error("A provider/internal error must not reach the browser");
      analyzed = true;
      return { createdDocumentIds: [1] };
    },
    revalidatePath: () => {},
  };
  const read = new Function(...Object.keys(deps), `${compiled}; return readUnreadReceipt;`)(...Object.values(deps)) as (id: number, company: number) => Promise<ReceiptReadResult>;
  return { read, calls: () => calls, failures: () => failures, lease: () => lease };
}

test("original filename removes only the known upload prefix", () => {
  assert.equal(originalReceiptFileName("1796630735680-Olís desember.pdf"), "Olís desember.pdf");
  assert.equal(originalReceiptFileName("2026-reikningur.pdf"), "2026-reikningur.pdf");
});
test("timestamp-only partial analysis remains eligible without treating intake version as a result", () => {
  const filters = unreadReceiptWhere(7).AND;
  const analysisState = Array.isArray(filters) ? filters[0] : undefined;
  assert.deepEqual(analysisState, {
    OR: [
      { lastAnalyzedAt: null },
      {
        AND: [
          { lastAnalyzedAt: { not: null } },
          { merchantName: null },
          { merchantKennitala: null },
          { receiptNumber: null },
          { ocrText: null },
          { ocrConfidence: null },
          { ocrStatus: null },
          { aiDate: null },
          { aiAmount: null },
          { documentCount: null },
          { suggestedDebitAccount: null },
          { suggestedCreditAccount: null },
          { suggestedBookingText: null },
        ],
      },
    ],
  });
});
test("completed analysis is not repeated by a stale queue", async () => {
  const f = fixture();
  assert.equal((await f.read(11, 7)).status, "READ");
  assert.equal((await f.read(11, 7)).status, "SKIPPED");
  assert.equal(f.calls(), 1);
  assert.equal(f.lease(), null);
});
test("two concurrent requests can invoke the engine only once", async () => {
  let release!: () => void;
  const hold = new Promise<void>(resolve => { release = resolve; });
  const f = fixture({ hold });
  const first = f.read(11, 7);
  await new Promise(resolve => setImmediate(resolve));
  assert.equal((await f.read(11, 7)).status, "BUSY");
  release();
  assert.equal((await first).status, "READ");
  assert.equal(f.calls(), 1);
});
test("company switching, foreign IDs and revoked permissions never invoke reading", async () => {
  for (const [f, expected] of [[fixture(), 8], [fixture({ company: 8 }), 7], [fixture({ permitted: false }), 7]] as const) {
    await assert.rejects(f.read(11, expected));
    assert.equal(f.calls(), 0);
    assert.equal(f.lease(), null);
  }
});
test("invalid IDs are rejected before reading", async () => {
  const f = fixture();
  for (const id of [0, -1, 1.5, NaN]) await assert.rejects(f.read(id, 7));
  assert.equal(f.calls(), 0);
});
test("failure is reported safely, marked for attention and releases the lease", async () => {
  const f = fixture({ fail: true });
  const result = await f.read(11, 7);
  assert.equal(result.status, "FAILED");
  assert.doesNotMatch(result.message, /provider\/internal/);
  assert.equal(f.failures(), 1);
  assert.equal(f.lease(), null);
});
test("duplicate/attention results are not presented as ready to book", async () => {
  const f = fixture({ attention: true });
  assert.equal((await f.read(11, 7)).status, "ATTENTION");
  assert.equal((await f.read(11, 7)).status, "SKIPPED");
});
