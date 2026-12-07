import type { UiLanguage } from "./ui";

const text = {
  is: {
    defer: "Setja allar óbókaðar hreyfingar til hliðar",
    deferHelp: "Óunnar hreyfingar, drög og yfirfarnar hreyfingar eru sett til hliðar. Fyrri yfirferð, bókunardrög og dagsetningar varðveitast óbreytt. Hreyfingarnar birtast áfram undir „Þarf nánari skoðun“ og má setja aftur í yfirferð hverja fyrir sig. Ekkert er bókað eða eytt.",
  },
  en: {
    defer: "Set all unbooked movements aside",
    deferHelp: "Unprocessed movements, drafts, and reviewed movements are set aside. Previous reviews, booking drafts, and dates remain unchanged. They remain under Needs further review and can be returned to the review queue individually. Nothing is booked or deleted.",
  },
  pl: {
    defer: "Odłóż wszystkie niezaksięgowane operacje",
    deferHelp: "Nieprzetworzone operacje, szkice i sprawdzone operacje zostaną odłożone. Wcześniejsza weryfikacja, szkice księgowań i daty pozostaną bez zmian. Pozostaną w sekcji wymagającej dalszej weryfikacji i można je pojedynczo przywrócić do kolejki. Nic nie zostanie zaksięgowane ani usunięte.",
  },
  sr: {
    defer: "Остави све незакњижене трансакције по страни",
    deferHelp: "Необрађене трансакције, нацрти и прегледане трансакције биће остављене по страни. Претходни прегледи, нацрти књижења и датуми остају непромењени. Остају у одељку за додатни преглед и могу се појединачно вратити у ред. Ништа се не књижи нити брише.",
  },
} satisfies Record<UiLanguage, {
  defer: string;
  deferHelp: string;
}>;

export function tableStatementText(language: UiLanguage) {
  return text[language];
}
