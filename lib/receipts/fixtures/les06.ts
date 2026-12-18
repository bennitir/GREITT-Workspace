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

