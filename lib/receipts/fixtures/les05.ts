// Reconstructed structure and arithmetic only. No original seller, identifier or products.
export const freeLines=`Seljandi: Gervisala F
Sundurliðuð kvittun
Kvittun nr.: TEST-F40
Dags. 28.09.2026
Vörunr. Vörulýsing Verð Magn Afsl.m/vsk Nettóupph. VSK Samtals
8801 Prufuvara
með viðbót 1.490 1 224 1.140,54 125,46 1.266
8802 Valkostur A 0 1 0 0 0 0
8803 Valkostur B 0 1 0 0 0 0
8804 Prufudrykkur 0,5 ltr 419 1 21 358,56 39,44 398
Samtals 4 245,00 1.499,10 164,90 1.664,00
Heildar greiðsla: 1.664,00`;
export const freeUnits=freeLines.replace("Magn ","Magn Eining ").replaceAll(" 1 0 0 0 0"," 1 stk 0 0 0 0")
 .replace("1.490 1 224","1.490 1 stk 224").replace("419 1 21","419 1 kg 21")
 .replace("A 0 1 stk 0","A 100 1 stk 100").replace("4 245,00","4 345,00");
export const credit=`Kreditreikningur
Seller: Test Shop
Bill to: Example Client
Issued by: Test Agent
Service provider: Test Partner
Receipt No. CN-34
Transaction date 15/12/2026
Due date 2027-01-05
Net amount -100
VAT amount -24
Grand total -124`;
