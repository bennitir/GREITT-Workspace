import { mkdirSync, writeFileSync } from "node:fs";
import { lesReceipt, lesReordered, lesMixedVat, lesMismatch } from "../../lib/receipts/fixtures/les01";
import { syntheticOlisPdf } from "../../lib/receipts/fixtures/olis01-pdf";
const directory = "docs/profunargogn/les01";
mkdirSync(directory, { recursive: true });
for (const [name, source] of Object.entries({ "01-annars-seljanda": lesReceipt, "02-onnur-dalkarod": lesReordered,
  "03-blandadar-vsk-fjarhaedir": lesMixedVat, "04-osamraemi": lesMismatch })) {
  writeFileSync(`${directory}/${name}.pdf`, syntheticOlisPdf([source]));
}
console.log("4 merkt LES-01 gervi-PDF vistuð staðbundið; engin DB-/net-/AI-vinnsla.");
