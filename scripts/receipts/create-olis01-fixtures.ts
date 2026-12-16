import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { olisReceipt, olisMismatch, olisIncomplete, olisStatement } from "../../lib/receipts/fixtures/olis01";
import { syntheticOlisPdf } from "../../lib/receipts/fixtures/olis01-pdf";

const directory = path.resolve("docs/profunargogn/olis01");
mkdirSync(directory, { recursive: true });
for (const [name, pages] of Object.entries({
  "01-stemmir": [olisReceipt], "02-osamraemi": [olisMismatch],
  "03-ofullnaegjandi": [olisIncomplete], "04-yfirlit": [olisStatement],
  "05-tvitekning": [olisReceipt, olisReceipt],
})) writeFileSync(path.join(directory, `${name}.pdf`), syntheticOlisPdf(pages));
console.log("5 merkt gervi-PDF vistuð í docs/profunargogn/olis01; engin tenging við gagnagrunn eða net.");
