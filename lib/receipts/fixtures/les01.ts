import { olisFiveColumnTotals, olisReceipt } from "./olis01";
/** Synthetic suppliers only. Explicit seller labels avoid confusing buyer and issuer. */
export const lesReceipt = olisFiveColumnTotals.replace("Olís ehf.", "Seljandi: Gerviverslun LES ehf.\nKaupandi: Gervikaupandi ehf.")
  .replace("GERVI-OLIS-DATE-TOTALS", "LES01-A").replace("6.10.2026 11:42 f.h.", "2026-10-06");
export const lesReordered = lesReceipt.replace("Gerviverslun LES ehf.", "Önnur gerviverslun ehf.").replace("LES01-A", "LES01-B")
  .replace("2026-10-06", "6/10/2026")
  .replace("Verð Magn Afsl.m/vsk Nettóupph. VSK Samtals", "Magn Verð Afsl.m/vsk Samtals VSK Nettóupph.")
  .replace("1.000,00 1 100,00 810,81 89,19 900,00", "1 1.000,00 100,00 900,00 89,19 810,81")
  .replace("1.200,00 1 200,00 900,90 99,10 1.000,00", "1 1.200,00 200,00 1.000,00 99,10 900,90")
  .replace("1.500,00 1 574,00 834,24 91,76 926,00", "1 1.500,00 574,00 926,00 91,76 834,24");
export const lesMixedVat = olisReceipt.replace("Olís ehf.", "Seljandi: Gervisala LES ehf.").replace("GERVI-OLIS-001", "LES01-C");
export const lesMismatch = lesReceipt.replace("LES01-A", "LES01-D").replace("Samtals 3 874,00", "Samtals 3 875,00");
