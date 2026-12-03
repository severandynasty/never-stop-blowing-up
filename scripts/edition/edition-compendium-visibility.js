import { getSelectedEdition } from "./edition-selection.js";

const SYSTEM_ID = "never-stop-blowing-up";

const EDITION_PACKS = Object.freeze({
  modern: Object.freeze([
    "abilities",
    "group-abilities",
    "rules-reference",
    "system-guide",
  ]),
  fantasy: Object.freeze([
    "fantasy-abilities",
    "fantasy-group-abilities",
    "fantasy-rules-reference",
    "fantasy-system-guide",
  ]),
});

const ALL_EDITION_PACKS = new Set(Object.values(EDITION_PACKS).flat());

export function getEditionPackNames(edition) {
  return EDITION_PACKS[edition] ?? [];
}

export function filterEditionCompendia(html, edition) {
  const availablePacks = new Set(getEditionPackNames(edition));
  let hiddenCount = 0;

  html.find("[data-pack]").each((_index, element) => {
    const packName = getSystemPackName(element.dataset?.pack);
    if (packName && !availablePacks.has(packName)) {
      element.remove();
      hiddenCount += 1;
    }
  });

  return hiddenCount;
}

export function registerEditionCompendiumFilter() {
  Hooks.on("renderCompendiumDirectory", (_application, html) => {
    filterEditionCompendia(html, getSelectedEdition());
  });
}

function getSystemPackName(collection) {
  if (typeof collection !== "string") return undefined;
  if (ALL_EDITION_PACKS.has(collection)) return collection;

  const prefix = `${SYSTEM_ID}.`;
  if (!collection.startsWith(prefix)) return undefined;

  const packName = collection.slice(prefix.length);
  return ALL_EDITION_PACKS.has(packName) ? packName : undefined;
}
