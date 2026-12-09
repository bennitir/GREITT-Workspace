import assert from "node:assert/strict";
import test from "node:test";

import {
  hasReceiptPromptDomainSignal,
  selectRelevantReceiptContext,
} from "./analysis-context";

test("receipt prompt context keeps all knowledge when source text is unavailable", () => {
  const items = [{ name: "Festa" }, { name: "VÍS" }];

  assert.deepEqual(
    selectRelevantReceiptContext(null, items, (item) => [item.name]),
    items,
  );
  assert.equal(hasReceiptPromptDomainSignal(null, "LOAN"), true);
  assert.equal(hasReceiptPromptDomainSignal("", "INSURANCE"), true);
});

test("receipt prompt context selects only source-matching company knowledge", () => {
  const items = [
    { name: "Olís ehf", identifier: "500269-0109" },
    { name: "VÍS tryggingar", identifier: "POL-7788" },
  ];

  assert.deepEqual(
    selectRelevantReceiptContext(
      "OLÍS ehf. Kvittun nr. 12345",
      items,
      (item) => [item.name, item.identifier],
    ),
    [items[0]],
  );
  assert.equal(
    hasReceiptPromptDomainSignal("Olís, Dísil, Heildar greiðsla", "LOAN"),
    false,
  );
  assert.equal(
    hasReceiptPromptDomainSignal("Greiðsla tryggingarskírteinis", "INSURANCE"),
    true,
  );
  assert.equal(hasReceiptPromptDomainSignal("Lánsnúmer 12345", "LOAN"), true);
});

test("receipt prompt context removes unrelated high-volume knowledge", () => {
  const sourceText = "Olís ehf. Dísil kvittun 12345";
  const facts = Array.from({ length: 80 }, (_, index) => ({
    label: `Tryggingafélag ${index}`,
  }));
  const patterns = [
    { matchKey: "merchant:Olís ehf", observedText: null },
    ...Array.from({ length: 39 }, (_, index) => ({
      matchKey: `merchant:Birgir ${index}`,
      observedText: null,
    })),
  ];
  const examples = [
    { merchantName: "Olís ehf" },
    ...Array.from({ length: 11 }, (_, index) => ({
      merchantName: `Birgir ${index}`,
    })),
  ];
  const loans = [
    { name: "Festa", identifierValue: "LN-1001" },
    { name: "Landsbankinn", identifierValue: "LN-1002" },
  ];

  assert.equal(selectRelevantReceiptContext(sourceText, facts, (item) => [item.label]).length, 0);
  assert.equal(
    selectRelevantReceiptContext(sourceText, patterns, (item) => [item.matchKey, item.observedText]).length,
    1,
  );
  assert.equal(
    selectRelevantReceiptContext(sourceText, examples, (item) => [item.merchantName]).length,
    1,
  );
  assert.equal(
    selectRelevantReceiptContext(sourceText, loans, (item) => [item.name, item.identifierValue]).length,
    0,
  );
});
