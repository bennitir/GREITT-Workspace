import assert from "node:assert/strict";
import test from "node:test";

import { readConfirmedVatBasis } from "./confirmed-rules";
import {
  extractDeterministicPurchaseLinesForTemplate,
  tryParseDeterministicPageReceiptBundle,
  tryParseDeterministicSinglePagePosReceipt,
} from "./ingestion";

const posReceiptText = `
Olís ehf. Bls. 1/1
Kt.: 500269-0109
Kvittun nr.: POS-001234
Dags.: 09.12.2026

Vara Magn Eining Verð Samtals
Dísil 20,00 L 300,00 6.000,00
Heildar greiðsla: 6.000,00
Samtals ISK án VSK 4.838,71
24% VSK 1.161,29
`;

test("single-page POS receipt preserves line details and reconciled VAT without AI", () => {
  assert.equal(
    tryParseDeterministicPageReceiptBundle({ pages: [posReceiptText] }),
    null,
  );
  const parsed = tryParseDeterministicSinglePagePosReceipt({
    pages: [posReceiptText],
  });

  assert.ok(parsed);
  assert.equal(parsed.analysisSource, "DETERMINISTIC_TEMPLATE");
  assert.equal(parsed.templateId, "LABELED_POS_RECEIPT_V1");
  assert.equal(parsed.result.documentCount, 1);
  assert.equal(parsed.result.totalAmount, 6000);
  assert.deepEqual(parsed.result.documents[0]?.purchaseLines, [
    {
      description: "Dísil",
      quantity: 20,
      unit: "L",
      unitPrice: 300,
      lineTotal: 6000,
      stockCandidate: true,
      confidence: 0.99,
    },
  ]);
  assert.deepEqual(parsed.result.documents[0]?.bookingEntries, []);
  assert.deepEqual(
    readConfirmedVatBasis(
      { analysisSource: "DETERMINISTIC_TEMPLATE" },
      parsed.result.documents[0]?.summary ?? "",
      6000,
    ),
    { netAmount: 4838.71, vatAmount: 1161.29, vatRate: 24 },
  );
  assert.deepEqual(
    extractDeterministicPurchaseLinesForTemplate(
      posReceiptText,
      "LABELED_POS_RECEIPT_V1",
    ),
    parsed.result.documents[0]?.purchaseLines,
  );
});

test("three isolated POS receipts all resolve deterministically with no AI fallback", () => {
  const receipts = [
    posReceiptText,
    posReceiptText
      .replace("POS-001234", "POS-001235")
      .replace("20,00 L 300,00 6.000,00", "15,00 L 300,00 4.500,00")
      .replace("Heildar greiðsla: 6.000,00", "Heildar greiðsla: 4.500,00")
      .replace("4.838,71", "3.629,03")
      .replace("1.161,29", "870,97"),
    posReceiptText
      .replace("POS-001234", "POS-001236")
      .replace("20,00 L 300,00 6.000,00", "10,00 L 300,00 3.000,00")
      .replace("Heildar greiðsla: 6.000,00", "Heildar greiðsla: 3.000,00")
      .replace("4.838,71", "2.419,35")
      .replace("1.161,29", "580,65"),
  ];
  const results = receipts.map((page) =>
    tryParseDeterministicSinglePagePosReceipt({ pages: [page] }),
  );

  assert.equal(results.filter(Boolean).length, 3);
  assert.deepEqual(
    results.map((result) => result?.result.totalAmount),
    [6000, 4500, 3000],
  );
  assert.deepEqual(
    results.map((result) => result?.analysisSource),
    Array(3).fill("DETERMINISTIC_TEMPLATE"),
  );
});

test("single-page POS parser reconciles every printed line to the receipt total", () => {
  const text = posReceiptText
    .replace(
      "Heildar greiðsla: 6.000,00",
      "Kaffi 2 stk 250,00 500,00\nHeildar greiðsla: 6.500,00",
    )
    .replace("4.838,71", "5.241,94")
    .replace("1.161,29", "1.258,06");
  const parsed = tryParseDeterministicSinglePagePosReceipt({ pages: [text] });

  assert.equal(parsed?.result.documents[0]?.totalAmount, 6500);
  assert.deepEqual(
    parsed?.result.documents[0]?.purchaseLines.map((line) => ({
      description: line.description,
      quantity: line.quantity,
      unit: line.unit,
      unitPrice: line.unitPrice,
      lineTotal: line.lineTotal,
    })),
    [
      {
        description: "Dísil",
        quantity: 20,
        unit: "L",
        unitPrice: 300,
        lineTotal: 6000,
      },
      {
        description: "Kaffi",
        quantity: 2,
        unit: "stk",
        unitPrice: 250,
        lineTotal: 500,
      },
    ],
  );
});

test("single-page POS parser handles reversed quantity and price columns", () => {
  const text = posReceiptText
    .replace("Vara Magn Eining Verð Samtals", "Vara Verð Magn Eining Samtals")
    .replace("Dísil 20,00 L 300,00 6.000,00", "Dísil 300,00 20,00 L 6.000,00")
    .replace(/Samtals ISK án VSK[\s\S]*$/, "");
  const parsed = tryParseDeterministicSinglePagePosReceipt({ pages: [text] });

  assert.equal(parsed?.result.documents[0]?.purchaseLines[0]?.description, "Dísil");
  assert.equal(parsed?.result.documents[0]?.purchaseLines[0]?.quantity, 20);
  assert.equal(parsed?.result.documents[0]?.purchaseLines[0]?.unitPrice, 300);
  assert.equal(parsed?.result.documents[0]?.purchaseLines[0]?.lineTotal, 6000);
});

test("single-page POS parser preserves sub-cent quantity precision", () => {
  const text = posReceiptText
    .replace("20,00 L 300,00 6.000,00", "20,005 L 300,00 6.001,50")
    .replace("Heildar greiðsla: 6.000,00", "Heildar greiðsla: 6.001,50")
    .replace(/Samtals ISK án VSK[\s\S]*$/, "");
  const parsed = tryParseDeterministicSinglePagePosReceipt({ pages: [text] });

  assert.equal(parsed?.result.totalAmount, 6001.5);
  assert.equal(parsed?.result.documents[0]?.purchaseLines[0]?.quantity, 20.005);
  assert.equal(parsed?.result.documents[0]?.purchaseLines[0]?.lineTotal, 6001.5);
});

test("single-page POS parser falls back when line arithmetic or visible VAT does not reconcile", () => {
  const lineMismatch = posReceiptText.replace(
    "Dísil 20,00 L 300,00 6.000,00",
    "Dísil 20,00 L 300,00 5.999,00",
  );
  const unparsedVat = posReceiptText
    .replace("Samtals ISK án VSK 4.838,71", "VSK samantekt")
    .replace("24% VSK 1.161,29", "VSK upplýsingar ófullnægjandi");
  const inconsistentVat = posReceiptText
    .replace("4.838,71", "4.800,00")
    .replace("1.161,29", "1.200,00");

  assert.equal(
    tryParseDeterministicSinglePagePosReceipt({ pages: [lineMismatch] }),
    null,
  );
  assert.equal(
    tryParseDeterministicSinglePagePosReceipt({ pages: [unparsedVat] }),
    null,
  );
  assert.equal(
    tryParseDeterministicSinglePagePosReceipt({ pages: [inconsistentVat] }),
    null,
  );
  assert.equal(
    tryParseDeterministicSinglePagePosReceipt({
      pages: [`${posReceiptText}\nKvittun nr.: POS-005678`],
    }),
    null,
  );
});
