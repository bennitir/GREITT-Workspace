import { sourceType } from "./reading/assistance";
import assert from "node:assert/strict";
import { readFieldEvidence } from "./reading/field-evidence";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ReceiptReadingDiagnostic from "../../components/ReceiptReadingDiagnostic";
import { OLIS_TEMPLATE, isOlisText, tryParseOlisReceipt } from "./olis";
import { indexed, indexedBreakdown, payroll, notice, correction } from "./fixtures/les06";
import { financialTemplate, readFinancial, recognizesFinancial } from "./reading/financial";
import { recognizesStructuredReceipt, tryParseStructuredReceipt } from "./reading/detailed-reader";
import { lesReceipt, lesReordered, lesMismatch } from "./fixtures/les01";
import { DETAILED_TEMPLATE } from "./reading/detailed-layout";
import { buildReceiptIngestKey, dedupeDetectedDocuments, extractDeterministicPurchaseLinesForTemplate, shouldRunDeepInsight } from "./ingestion";
import { extractTextFromPdfBuffer, extractTextPagesFromPdfBuffer } from "../core/pdf-text";
import { syntheticOlisPdf } from "./fixtures/olis01-pdf";
import { makeReadingDiagnostic } from "./reading-diagnostic";
import { olisReceipt, olisStatement, olisMismatch, olisIncomplete, olisFiveColumnTotals } from "./fixtures/olis01";

const parse = (text = olisReceipt) => tryParseOlisReceipt({ pages: [text] })!.result.documents[0];
test("owner layout: Icelandic time suffix and five printed totals stay separate from derived sums", () => {
  for (const suffix of ["f.h.", "e.h.", "f. h.", ""]) {
    const d = parse(olisFiveColumnTotals.replace("f.h.", suffix).replace("GERVI-OLIS-DATE-TOTALS", `GERVI-${suffix || "NO-TIME-SUFFIX"}`.replaceAll(" ", "")));
    assert.equal(d.date, "2026-10-06");
    assert.equal(d.documentRole, "BOOKABLE");
    assert.equal(d.purchaseLines.length, 3);
    assert.equal(d.totalAmount, 2826);
    assert.deepEqual(d.localReadingEvidence.printedTotals, { quantity: 3, discountIncludingVat: 874, netAmount: 2545.95, vatAmount: 280.05, totalAmount: 2826 });
    assert.equal(d.localReadingEvidence.derived.lineSums?.quantity, 3);
    assert.equal(d.localReadingEvidence.derived.lineSums?.discountIncludingVat, 874);
    assert.ok(Math.abs(d.localReadingEvidence.derived.lineSums!.netAmount - 2545.95) < 1e-7);
    assert.equal(d.localReadingEvidence.rawTotalsRow, "3 874,00 2.545,95 280,05 2.826,00");
    assert.deepEqual(d.localReadingEvidence.issues, []);
    assert.deepEqual(d.bookingEntries, []);
  }
  assert.equal(parse(olisFiveColumnTotals).localReadingEvidence.rawDateLine, "Dags. 6.10.2026 11:42 f.h.");
  for (const bad of ["Dags. ólæsilegt", "Dags. 31.02.2026 11:42 f.h.", ""]) {
    const d = parse(olisFiveColumnTotals.replace("Dags. 6.10.2026 11:42 f.h.", bad));
    assert.equal(d.date, null); // Never substitute the still-present print date.
    assert.ok(d.localReadingEvidence.issues.includes("OLIS_DATE"));
  }
});
test("each five-column total is independently checked without correcting printed values", () => {
  const row = "3 874,00 2.545,95 280,05 2.826,00";
  for (const [wrong, label] of [["4 874,00 2.545,95 280,05 2.826,00", "Magn"], ["3 875,00 2.545,95 280,05 2.826,00", "Afsláttur"],
    ["3 874,00 2.546,95 280,05 2.826,00", "Nettó"], ["3 874,00 2.545,95 281,05 2.826,00", "VSK"], ["3 874,00 2.545,95 280,05 2.827,00", "Samtals"]]) {
    const d = parse(olisFiveColumnTotals.replace(row, wrong));
    assert.equal(d.documentRole, "REVIEW");
    assert.equal(d.localReadingEvidence.rawTotalsRow, wrong);
    assert.ok(d.localReadingEvidence.issueDetails.some(detail => detail.message.includes(`— ${label}:`)));
    assert.equal(d.purchaseLines.length, 3);
  }
  for (const wrong of ["3 874,00 2.545,95 280,05", "3 874,00 2.545,95 280,05 2.826,00 0", "3 874,00 2.54,95 280,05 2.826,00"]) {
    assert.ok(parse(olisFiveColumnTotals.replace(row, wrong)).localReadingEvidence.issues.includes("OLIS_TOTALS_LAYOUT"));
  }
  const noPayment = parse(olisFiveColumnTotals.replace("Heildar greiðsla: 2.826,00", "Heildar greiðsla: 2.827,00"));
  assert.ok(noPayment.localReadingEvidence.issueDetails.some(d => d.message.startsWith("Heildar greiðsla stemmir ekki")));
});
test("owner layout review identifies missing date and mismatched column once in main UI", () => {
  const text = olisFiveColumnTotals.replace("Dags. 6.10.2026 11:42 f.h.", "Dags. ólæsilegt").replace("Samtals 3 874,00", "Samtals 3 875,00");
  const result = tryParseOlisReceipt({ pages: [text] })!.result;
  const value = makeReadingDiagnostic({ startedAt: Date.now(), method: "LOCAL", template: OLIS_TEMPLATE, reason: "OLIS_DATE", sourceHash: "fixture", uploads: 0, calls: 0 }, "READ", result);
  const html = renderToStaticMarkup(createElement(ReceiptReadingDiagnostic, { value, sourceText: null, currentAiMode: "OFF" }));
  assert.equal(html.match(/Viðskiptadagsetningu á Dags\.-línu/g)?.length, 1);
  assert.equal(html.match(/Samtölulína — Afsláttur:/g)?.length, 1);
  assert.doesNotMatch(html, /Númer, dagsetning, seljandi eða samtala vantar|línufjárhæðir, afslættir, VSK eða samtölur stemma ekki/);
  assert.match(html, /Summa vörulína \(afleitt\)/);
  assert.match(html, /Kostnaður: 0 kr\./);
});
test("documented Olís columns retain amounts, discounts, date and raw versus derived evidence", () => {
  const d = parse();
  assert.equal(d.documentRole, "BOOKABLE");
  assert.equal(d.date, "2026-10-13");
  assert.equal(d.receiptNumber, "GERVI-OLIS-001");
  assert.equal(d.totalAmount, 18650);
  assert.equal(d.purchaseLines.length, 2);
  assert.equal(d.purchaseLines[0].evidence.vatAmount, 59.26);
  assert.equal(d.purchaseLines[0].evidence.discountIncludingVat, 31);
  assert.equal(d.purchaseLines[1].evidence.netAmount, 14558.06);
  assert.equal(d.purchaseLines[1].evidence.discountPerLitreIncludingVat, 15);
  assert.equal(d.purchaseLines[1].quantity, 58.84);
  assert.ok(Math.abs(d.purchaseLines[1].evidence.derived.grossBeforeDiscount - 18934.712) < 1e-6);
  assert.equal(d.purchaseLines[0].evidence.vatRate, null);
  assert.equal(d.merchantKennitala, null);
  assert.deepEqual(d.bookingEntries, []);
  assert.deepEqual(extractDeterministicPurchaseLinesForTemplate(olisReceipt, OLIS_TEMPLATE), d.purchaseLines);
});
test("wrapped description and column headings preserve rows", () => {
  const d = parse(olisReceipt.replace("Halls 629", "Halls\n hálstöflur 629").replace("Nettóupph. VSK", "Nettóupph.\n VSK"));
  assert.equal(d.documentRole, "BOOKABLE");
  assert.equal(d.purchaseLines[0].description, "Halls hálstöflur");
});
test("zero price and fully discounted items remain present", () => {
  const text = olisReceipt.replace("114657 Halls 629 1 31 538,74 59,26 598", "114657 Halls 0 1 0 0,00 0,00 0\n114658 Afsláttarvara 375 1 375 0,00 0,00 0")
    .replace("15.096,80 3.553,20 18.650,00", "14.558,06 3.493,94 18.052,00").replace("Heildar greiðsla: 18.650,00", "Heildar greiðsla: 18.052,00");
  const d = parse(text);
  assert.equal(d.documentRole, "BOOKABLE");
  assert.equal(d.purchaseLines.length, 3);
  assert.equal(d.purchaseLines[1].evidence.discountIncludingVat, 375);
});
test("incomplete, invalid calendar, malformed numbers and inconsistent amounts require review", () => {
  for (const text of [olisMismatch, olisIncomplete, olisReceipt.replace("13.10.2026", "31.02.2026"),
    olisReceipt.replace("14.558,06", "14.55,06"), olisReceipt.replace("629 1 31", "829 1 31"),
    olisReceipt.replace("Heildar greiðsla: 18.650,00", "Heildar greiðsla: 18.651,00"),
    olisReceipt.replace("538,74 59,26 598", "538,74 59,26"),
    olisReceipt.replace("15.096,80 3.553,20 18.650,00", "18.650,00")]) {
    assert.equal(parse(text).documentRole, "REVIEW");
  }
  assert.equal(parse(olisReceipt.replace("13.10.2026", "1/2/2026")).date, "2026-02-01");
});
test("statements are supporting, unknown Olís layouts require review, unrelated documents do not match", () => {
  const statement = parse(olisStatement);
  assert.equal(statement.documentType, "STATEMENT");
  assert.equal(statement.documentRole, "SUPPORTING");
  assert.equal(statement.totalAmount, null);
  assert.deepEqual(statement.purchaseLines, []);
  assert.equal(parse("Olís\nÓþekkt skjal").documentRole, "REVIEW");
  assert.equal(tryParseOlisReceipt({ pages: [olisReceipt.replace("Olís ehf.", "Annar seljandi")] }), null);
  assert.equal(isOlisText("Reikningur frá öðrum seljanda\nVara: Olís"), false);
});
test("duplicate protection uses existing content identity; repeated references cannot add a bookable page", () => {
  assert.equal(buildReceiptIngestKey(1, "same-file"), buildReceiptIngestKey(1, "same-file"));
  assert.notEqual(buildReceiptIngestKey(1, "same-file"), buildReceiptIngestKey(2, "same-file"));
  const documents = tryParseOlisReceipt({ pages: [olisReceipt, olisReceipt] })!.result.documents;
  assert.equal(documents.filter(d => d.documentRole === "BOOKABLE").length, 0);
  assert.equal(documents[1].localReadingEvidence.issues.includes("OLIS_DUPLICATE"), true);
  const deduped = dedupeDetectedDocuments([parse(), parse()]);
  assert.equal(deduped.documents.length, 1);
  assert.equal(dedupeDetectedDocuments(documents).documents[0].documentRole, "REVIEW");
});
test("reading diagnostic reports review instead of claiming successful reconciliation", () => {
  const diagnostic = makeReadingDiagnostic({ startedAt: Date.now(), method: "LOCAL", template: OLIS_TEMPLATE,
    reason: "OLIS_AMOUNTS", sourceHash: "fixture", uploads: 0, calls: 0 }, "READ", tryParseOlisReceipt({ pages: [olisMismatch] })!.result);
  assert.match(diagnostic.validation, /stemma ekki/);
  assert.equal(diagnostic.costIsk, 0);
  assert.equal(diagnostic.olisDocuments?.length, 1);
});

test("shared PDF extraction reads synthetic text and preserves page identity", async () => {
  for (const source of [olisReceipt, olisMismatch, olisIncomplete, olisStatement, olisFiveColumnTotals]) {
    const pdf = syntheticOlisPdf([source]);
    const pages = await extractTextPagesFromPdfBuffer(pdf);
    assert.equal(pages.length, 1);
    assert.ok(isOlisText(await extractTextFromPdfBuffer(pdf)));
    const document = tryParseOlisReceipt({ pages })!.result.documents[0];
    assert.equal(document.documentRole, parse(source).documentRole);
    assert.equal(document.date, parse(source).date);
    assert.deepEqual(document.localReadingEvidence.printedTotals, parse(source).localReadingEvidence.printedTotals);
    assert.deepEqual(document.purchaseLines.map(l => l.lineTotal), parse(source).purchaseLines.map(l => l.lineTotal));
  }
  const pages = await extractTextPagesFromPdfBuffer(syntheticOlisPdf([olisReceipt, olisReceipt]));
  assert.equal(pages.length, 2);
  assert.equal(tryParseOlisReceipt({ pages })!.result.documents[1].documentRole, "REVIEW");
});
test("Olís review never automatically queues a second paid insight read, including AUTO", () => {
  for (const source of [olisReceipt, olisIncomplete, olisStatement, "Olís\nÓþekkt skjal"]) {
    assert.equal(shouldRunDeepInsight({ ...parse(source), extractionMetadata: { deterministicTemplateId: OLIS_TEMPLATE } }), false);
  }
});
test("main receipt diagnostic renders Olís amounts, review and zero AI cost", () => {
  const result = tryParseOlisReceipt({ pages: [olisReceipt] })!.result;
  const value = makeReadingDiagnostic({ startedAt: Date.now(), method: "LOCAL", template: OLIS_TEMPLATE,
    reason: null, sourceHash: "fixture", uploads: 0, calls: 0 }, "READ", result);
  const html = renderToStaticMarkup(createElement(ReceiptReadingDiagnostic, { value, sourceText: olisReceipt, currentAiMode: "OFF" }));
  assert.match(html, /Lesin gögn og sannprófun/);
  assert.match(html, /59,26/);
  assert.match(html, /Afsl\. m\/VSK/);
  assert.match(html, /Kostnaður: 0 kr\./);
  assert.match(html, /Prentuð gildi og afleiddir útreikningar eru aðgreind/);
  assert.match(html, /Engin sjálfvirk bókun/);
});

// Execute the actual action selector, replacing only external boundaries; no Prisma or network import.
const actionSource = readFileSync(new URL("../../app/actions/receiptActions.ts", import.meta.url), "utf8");
const selector = actionSource.slice(actionSource.indexOf("  let deterministicBundleAnalysis:"), actionSource.indexOf("  let uploadedFileId:", actionSource.indexOf("  let deterministicBundleAnalysis:")));
const compiled = ts.transpileModule(selector, { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText;
test("OFF: Olís valid/review/statement all use the real local selector with zero AI preparations or uploads", async () => {
  let aiPreparations = 0;
  let genericCalls = 0;
  const run = new Function("recognizesFinancial", "readFinancial", "recognizesStructuredReceipt", "tryParseStructuredReceipt", "extractTextPagesFromPdfBuffer", "prepareReceiptAiContext", "getEffectiveUser",
    "sourceType", "readFieldEvidence", "extractPdfPositions", "tryParseDeterministicSinglePagePosReceipt", "tryParseDeterministicPageReceiptBundle", "tryParseDeterministicKontoSalesInvoice", "tryParseDeterministicLabeledPurchaseInvoice",
    `return async (sourceTextForAnalysis) => { const extension = '.pdf'; const sourceBuffer = sourceTextForAnalysis; const receiptId = 1;
      const receipt = { sourceTextHash: 'fixture', fileHash: 'fixture', company: {name:'Test',kennitala:null,vatRegistered:false,accounts:[]} };
      const options = {}; const attempt = {method:'LOCAL', reason:null}; ${compiled}; return { deterministicAnalysis, attempt }; };`)(
      recognizesFinancial, readFinancial, recognizesStructuredReceipt, tryParseStructuredReceipt, async (text: string) => [text], async () => { aiPreparations++; throw new Error("OFF"); }, async () => ({ id: 1 }),
      sourceType, readFieldEvidence, async () => [],
      ...Array.from({ length: 4 }, () => () => { genericCalls++; return null; }),
    );
  for (const text of [olisReceipt, olisMismatch, olisIncomplete, olisStatement, olisFiveColumnTotals]) {
    const result = await run(text);
    assert.equal(result.deterministicAnalysis.templateId, OLIS_TEMPLATE);
    assert.equal(result.attempt.method, "LOCAL");
  }
  for (const text of [lesReceipt, lesReordered, lesMismatch]) {
    const result = await run(text);
    assert.equal(result.deterministicAnalysis.templateId, DETAILED_TEMPLATE);
    assert.equal(result.attempt.method, "LOCAL");
  }
  assert.equal(aiPreparations, 0);
  for (const text of [indexed, indexedBreakdown, payroll, notice, correction]) {
    const result = await run(text);
    assert.equal(result.deterministicAnalysis.templateId, financialTemplate);
    assert.equal(result.attempt.method, "LOCAL");
  }
  assert.equal(aiPreparations, 0);
  assert.equal(genericCalls, 0);
  await assert.rejects(run("Óþekkt skjal"), /OFF/);
  assert.equal(aiPreparations, 1); // Unknown input still reaches the existing policy gate.
});
