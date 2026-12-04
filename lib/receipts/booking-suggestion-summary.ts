// Only remove exact system-owned sentences/paragraphs. Preserve invoice facts
// and bookkeeper prose; a status update is a replacement, never an append-only log.
const notes = [
  "Bókunartillaga endurnýtt úr staðfestum bókunum án AI.",
  "Hluti bókunartillögu endurnýttur úr staðfestum bókunum án AI.",
  "Heilt debetsnið endurnýtt úr yfirförnum skjölum með sömu fjárhæðum. VSK-meðferð bíður yfirferðar bókara.",
  "Tillaga að reikningslyklum úr fyrri ákvörðunum. VSK-meðferð bíður ákvörðunar bókara.",
  "Tillaga úr rekjanlegum reglum bókara án AI. VSK og frádráttarhlutfall reiknuð af fjárhæðum þessa skjals.",
  "Tillaga úr rekjanlegum reglum bókara án AI. VSK-meðferð bíður ákvörðunar bókara.",
];
export function replaceBookingSuggestionStatus(summary: string, note: string) {
  let result = summary;
  for (const old of notes) {
    const escaped = old.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    result = result.replace(new RegExp(`^[ \\t]*GLÖGGT: ${escaped}[ \\t]*$`, "gm"), "");
  }
  for (const placeholder of [
    "Bókunarlyklar hafa ekki verið ágiskaðir.",
    "Bókunarlykill og greiðslumótreikningur hafa ekki verið ágiskuð; þau bíða staðfestingar.",
  ]) result = result.split(placeholder).join("");
  return `${result.trim().replace(/\n[ \t]*\n(?:[ \t]*\n)+/g, "\n\n")}\n\nGLÖGGT: ${note}`.trim();
}
