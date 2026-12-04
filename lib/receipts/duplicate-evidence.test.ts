import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import ts from "typescript";
import * as jsx from "react/jsx-runtime";
import * as comparison from "./duplicate-comparison";

// Run the actual server component with isolated dependencies. No real DB,
// Storage, authentication, or provider calls are loaded.
const code = ts.transpileModule(readFileSync(new URL("../../components/ReceiptDuplicateEvidence.tsx", import.meta.url), "utf8"), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
}).outputText;

function harness(allowed = true, candidateCompany = 7, linkedId: number | null = 2) {
  const queries: unknown[] = [];
  const signed: string[] = [];
  const doc = {
    ...{ merchantName: "Gerviverslun", merchantKennitala: "1234567890", receiptNumber: "TEST-1",
      date: new Date("2026-12-04"), totalAmount: 500, documentFingerprint: "test" },
    id: 1, receiptId: 10, duplicateMarkedAt: new Date(), duplicateOfDocumentId: linkedId,
    disposition: null, disposedAt: null, voucherNumber: null, approvedAt: null, pageNumber: 1,
    receipt: { companyId: 7, storagePath: "7/current", filePath: null, fileName: "current.pdf", voucherNumber: null },
  };
  const older = { ...doc, id: 2, receiptId: 20, voucherNumber: 88,
    receipt: { ...doc.receipt, companyId: candidateCompany, storagePath: "7/older" } };
  const modules: Record<string, unknown> = {
    "react/jsx-runtime": jsx,
    "next/link": { default: "a" },
    "./ReceiptReviewSourceViewer": { default: "viewer" },
    "@/lib/receipts/duplicate-comparison": comparison,
    "@/lib/locale": { formatDate: (d: Date) => d.toISOString(), formatNumber: String },
    "@/lib/core/access-control": { getCompanyAccess: async () => ({ allowed }) },
    "@/lib/prisma": { prisma: {
      aiDetectedDocument: { findFirst: async (query: { where: { id: number; receipt: { companyId: number } } }) => {
        queries.push(query);
        assert.equal(query.where.receipt.companyId, 7);
        const result = query.where.id === 1 ? doc : older;
        return result.receipt.companyId === query.where.receipt.companyId ? result : null;
      } },
      auditEvent: { findFirst: async (query: { where: { companyId: number; entityId: number; parentEntityId: number } }) => {
        queries.push(query);
        assert.equal(query.where.companyId, 7);
        assert.equal(query.where.entityId, 1);
        assert.equal(query.where.parentEntityId, 2);
        return null;
      } },
    } },
    "@/lib/supabase": { supabaseAdmin: { storage: { from: () => ({
      createSignedUrl: async (path: string) => { signed.push(path); return { data: { signedUrl: `https://fixture.invalid/${path}` } }; },
    }) } } },
  };
  const exports: { default?: (props: object) => Promise<unknown> } = {};
  new Function("require", "exports", code)((name: string) => {
    assert.ok(name in modules, `Unexpected dependency ${name}`);
    return modules[name];
  }, exports);
  return { queries, signed, render: () => exports.default!({ companyId: 7, documentId: 1, language: "is" }) };
}

test("unauthorized viewer receives no duplicate data or signed URLs", async () => {
  const h = harness(false);
  assert.equal(await h.render(), null);
  assert.equal(h.queries.length, 0);
  assert.equal(h.signed.length, 0);
});

test("cross-company stored link never exposes candidate or source", async () => {
  const h = harness(true, 8);
  const result = JSON.stringify(await h.render());
  assert.match(result, /ekki tiltækt innan þessa fyrirtækis/);
  assert.equal(h.signed.length, 0);
});

test("missing historical link is explicit and does not discover guessed candidates", async () => {
  const h = harness(true, 7, null);
  assert.match(JSON.stringify(await h.render()), /Tenging við eldra skjal var ekki varðveitt/);
  assert.equal(h.queries.length, 1);
  assert.equal(h.signed.length, 0);
});

test("saved candidate has both source viewers and honest missing-evidence explanation", async () => {
  const h = harness();
  const result = JSON.stringify(await h.render());
  assert.match(result, /Nákvæmar samsvörunarforsendur við merkingu voru ekki varðveittar/);
  assert.match(result, /\/fylgiskjol\/20\?document=2/);
  assert.match(result, /Bókað/);
  assert.deepEqual(h.signed, ["7/current", "7/older"]);
});
