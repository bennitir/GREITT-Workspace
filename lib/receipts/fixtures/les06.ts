// Synthetic only. No source receipt or real identifiers.
export const indexed = `Greiðsluseðill
Lánveitandi: Dæmasjóður
Innheimtuaðili: Gerviþjónusta
Lánsnúmer: 880012
Innheimtubréfsnúmer: B-403
Útgáfudagur skuldabréfs: 01.02.2022
Dagsetning seðils: 15.09.2026
Afborgun 4 af 24
Gjalddagi: 01.10.2026
Afborgun nafnverðs 10.000
Afborgun verðbóta 500
Vextir 900
Verðbætur vaxta 90
Innheimtugjald 20
Greiðslugjald 10
Eftirstöðvar láns 200.000
Heild til greiðslu 11.520`;
export const plain = indexed.replace("4 af", "5 af").replace("01.10", "01.11")
  .replace("B-403","B-404").replace("Afborgun verðbóta 500\n","")
  .replace("Verðbætur vaxta 90\n","").replace("11.520","10.930");
export const payroll = `Ný skattkrafa
Kröfuhafi: Gerviálagning
Kröfunúmer: SK-121
Dagsetning: 04.10.2026
Gjalddagi: 15.10.2026
Staðgreiðsla 5.000
Tryggingagjald 750
Samtals 5.750`;
export const notice = payroll.replace("Ný skattkrafa","Greiðsluseðill vegna eldri kröfu");
export const correction = payroll.replace("Ný skattkrafa","Kreditreikningur\nUpprunaleg krafa: SK-121")
  .replace("Kröfunúmer: SK-121","Kreditreikningsnúmer: KR-93");

// Synthetic reconstruction from the reported labels. No original PDF or identifiers.
export const indexedBreakdown = `Greiðsluseðill
Lánveitandi: Tilbúinn lánasjóður
Innheimtuaðili: Dæmainnheimta
Lánsnúmer: 771002
Innheimtubréf númer: D-18
Útgáfudagur skuldabréfs: 02.11.2026
Gjalddagi: 01.12.2026
Afborgun 1 af 480
Afborgun nafnverðs 39.009 kr.
Afborgun verðbóta 326 kr.
Vextir 168.300 kr.
Verðbætur vaxta 1.405 kr.
Tilkynningar- og greiðslugjald 474 kr.
Heild til greiðslu 209.514 kr.
Eftirstöðvar með verðbótum 51.386.522 kr.`;
