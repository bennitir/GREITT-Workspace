import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";

// Exercise the existing automatic orchestration with only its side-effect boundaries replaced.
const source = readFileSync(new URL("../../app/actions/receiptActions.ts", import.meta.url), "utf8");
const section = source.slice(source.indexOf("async function runAutomaticInsightForDocuments("), source.indexOf("export async function createReceipt("));
const compiled = ts.transpileModule(section, { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText;
test("OFF/ASK blocking deep AI still persists available local insight", async () => {
  const derived: number[] = [];
  let ai = 0;
  let deepMarks = 0;
  const run = new Function("prisma", "persistReceiptDerivedInsight", "shouldRunDeepInsight", "queueInsightForDocument", "runInsightWorker", `${compiled}; return runAutomaticInsightForDocuments;`)(
    { aiDetectedDocument: { findUnique: async () => ({ id: 5, date: null, duplicateMarkedAt: null, _count: { bookingEntries: 0 } }), update: async () => { deepMarks++; } } },
    async (id: number) => { derived.push(id); }, () => true,
    async () => ({ status: "AI_DISABLED", created: false, jobId: null }), async () => { ai++; },
  ) as (ids: number[]) => Promise<void>;
  await run([5]);
  assert.deepEqual(derived, [5]);
  assert.equal(deepMarks, 0);
  assert.equal(ai, 0);
});
