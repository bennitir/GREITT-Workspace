// Synthetic only. Column order and example amounts from the 2026-12-09 handoff.
export const olisReceipt = `GERVIPRÓFUN — EKKI RAUNVERULEGT FYLGISKJAL
Prentað 08.12.2026
Olís ehf.
Sundurliðuð kvittun
Kvittun nr.: GERVI-OLIS-001
Nr. viðskipta: GERVI-01
Dags.: 13.10.2026
Staða færslu Bókað
Vörunr. Vörulýsing Verð Magn Afsl.m/vsk Nettóupph. VSK Samtals Afsl.pr.ltr. m/vsk
114657 Halls 629 1 31 538,74 59,26 598
999001 Eldsneyti 321,80 58,84 882,60 14.558,06 3.493,94 18.052,00 15,00
Samtals 15.096,80 3.553,20 18.650,00
Greiðslumáti
Heildar greiðsla: 18.650,00
`;
export const olisStatement = `GERVIPRÓFUN — EKKI RAUNVERULEGT FYLGISKJAL
Olís ehf.
Reikningsyfirlit
Dags.: 31.10.2026
Kvittun nr.: GERVI-OLIS-001
Heildar greiðsla: 18.650,00
`;
export const olisMismatch = olisReceipt.replace("3.493,94", "3.593,94").replace("GERVI-OLIS-001", "GERVI-OLIS-002");
export const olisIncomplete = olisReceipt.replace("Dags.: 13.10.2026", "Dags.: ólæsilegt").replace("GERVI-OLIS-001", "GERVI-OLIS-003");

// Sanitized layout regression from owner feedback, not a copy of a customer receipt.
// Fictional number, item codes and products; no customer, payment or card details.
export const olisFiveColumnTotals = `GERVIPRÓFUN — EKKI RAUNVERULEGT FYLGISKJAL
Prentað 08.12.2026
Olís ehf.
Sundurliðuð kvittun
Kvittun nr.: GERVI-OLIS-DATE-TOTALS
Dags. 6.10.2026 11:42 f.h.
Vörunr. Vörulýsing Verð Magn Afsl.m/vsk Nettóupph. VSK Samtals
990001 Prufuvara A 1.000,00 1 100,00 810,81 89,19 900,00
990002 Prufuvara B 1.200,00 1 200,00 900,90 99,10 1.000,00
990003 Prufuvara C 1.500,00 1 574,00 834,24 91,76 926,00
Samtals 3 874,00 2.545,95 280,05 2.826,00
Greiðslumáti
Heildar greiðsla: 2.826,00
`;
