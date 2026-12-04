import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import crypto from "node:crypto";
import test from "node:test";
import ts from "typescript";

// Execute the actual action body with isolated storage/DB/Next/AI substitutes.
// No application imports, credentials, database or network are used.
const source = readFileSync(new URL("../../app/actions/receiptActions.ts", import.meta.url), "utf8");
const action = source.slice(source.indexOf("export async function createReceipt("),
  source.indexOf("export async function createManualReceipt("));
const compiled = ts.transpileModule(action.replace("export async", "async"), {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
}).outputText;

function harness(preparationMode = "HYBRID", duplicate = false, race = false) {
  const rows: Record<string, unknown>[] = [];
  const callbacks: Array<() => Promise<void>> = [];
  let aiCalls = 0;
  let uploads = 0;
  let removed = 0;
  const dependencies = {
    Buffer, File, crypto,
    requireActiveCompanyPrepareBookkeepingAccess: async () => 7,
    assertReceiptSize: () => {}, assertReceiptContent: () => {},
    cookies: async () => ({ get: () => ({ value: "7" }) }),
    getBookkeepingWorkflowSettings: async (id: number) => {
      assert.equal(id, 7);
      return { preparationMode };
    },
    buildReceiptIngestKey: (id: number, hash: string) => `${id}:${hash}`,
    buildReceiptSourceSnapshot: async () => ({ sourceText: null, sourceTextHash: null,
      sourceTextSource: "NONE", deterministicData: {} }),
    saveReceiptFile: async () => {
      uploads++;
      return { fileName: "original.jpg", filePath: "original", storagePath: "7/original" };
    },
    prisma: { receipt: {
      findFirst: async () => duplicate ? { id: 1 } : null,
      create: async ({ data }: { data: Record<string, unknown> }) => {
        if (race) throw Object.assign(new Error("duplicate"), { code: "P2002" });
        rows.push(data);
        return { id: 9001 };
      },
    } },
    supabaseAdmin: { storage: { from: () => ({ remove: async () => { removed++; } }) } },
    RECEIPT_PROCESSING_VERSION: "test",
    after: (callback: () => Promise<void>) => callbacks.push(callback),
    analyzeReceiptWithAI: async () => { aiCalls++; return { createdDocumentIds: [] }; },
    runAutomaticInsightForDocuments: async () => {},
    revalidatePath: () => {},
  };
  const run = new Function(...Object.keys(dependencies), `${compiled}; return createReceipt;`)(
    ...Object.values(dependencies),
  ) as (data: FormData) => Promise<{ receiptId: number; analysisScheduled: boolean }>;
  return { run, rows, callbacks, counts: () => ({ aiCalls, uploads, removed }) };
}

function form(mode?: string, name = "photo.jpg") {
  const data = new FormData();
  data.set("file", new File(["synthetic document"], name));
  if (mode) data.set("processingMode", mode);
  return data;
}

for (const mode of ["AI", "HYBRID", "MANUAL"]) {
  test(`SAVE_ONLY preserves original/company/duplicate keys without scheduling AI (${mode})`, async () => {
    const h = harness(mode);
    assert.equal((await h.run(form("SAVE_ONLY"))).analysisScheduled, false);
    assert.equal(h.rows.length, 1);
    assert.equal(h.rows[0].companyId, 7);
    assert.equal(h.rows[0].storagePath, "7/original");
    assert.equal(h.rows[0].status, "NEW");
    assert.ok(h.rows[0].fileHash);
    assert.ok(h.rows[0].ingestKey);
    assert.equal(h.callbacks.length, 0);
    assert.equal(h.counts().aiCalls, 0);
  });
}

test("MANUAL overrides explicit AUTO and legacy upload requests on the server", async () => {
  for (const mode of ["AUTO", undefined]) {
    const h = harness("MANUAL");
    assert.equal((await h.run(form(mode))).analysisScheduled, false);
    assert.equal(h.callbacks.length, 0);
  }
});

test("explicit automatic image reading and existing PDF flow still use the existing analyzer", async () => {
  for (const [mode, name] of [["AUTO", "photo.jpg"], [undefined, "document.pdf"]]) {
    const h = harness();
    assert.equal((await h.run(form(mode, name))).analysisScheduled, true);
    assert.equal(h.callbacks.length, 1);
    await h.callbacks[0]();
    assert.equal(h.counts().aiCalls, 1);
  }
});

test("duplicates and unique-key races never schedule analysis", async () => {
  for (const race of [false, true]) {
    const h = harness("HYBRID", !race, race);
    await assert.rejects(h.run(form("SAVE_ONLY")), /þegar/);
    assert.equal(h.rows.length, 0);
    assert.equal(h.callbacks.length, 0);
    assert.equal(h.counts().removed, race ? 1 : 0);
  }
});

test("invalid processing mode is rejected before upload", async () => {
  const h = harness();
  await assert.rejects(h.run(form("unexpected")), /vinnslustilling/);
  assert.equal(h.counts().uploads, 0);
});
