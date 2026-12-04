import { getSelectedEdition } from "./edition-selection.js";

const SYSTEM_ID = "never-stop-blowing-up";

const EDITION_PACKS = Object.freeze({
  modern: Object.freeze([
    "abilities",
    "group-abilities",
    "modern-guides",
  ]),
  fantasy: Object.freeze([
    "fantasy-abilities",
    "fantasy-group-abilities",
    "fantasy-guides",
  ]),
});

const ALL_EDITION_PACKS = new Set(Object.values(EDITION_PACKS).flat());

export function getEditionPackNames(edition) {
  return EDITION_PACKS[edition] ?? [];
}

export function filterEditionCompendia(html, edition) {
  const packNames = getEditionPackNames(edition);
  const availablePacks = new Set(packNames);
  const siblings = new Map();
  let hiddenCount = 0;

  html.find("[data-pack]").each((_index, element) => {
    const packName = getSystemPackName(element.dataset?.pack);
    if (packName && !availablePacks.has(packName)) {
      element.remove();
      hiddenCount += 1;
    } else if (packName && element.parentElement) {
      const entries = siblings.get(element.parentElement) ?? [];
      entries.push({ element, order: packNames.indexOf(packName) });
      siblings.set(element.parentElement, entries);
    }
  });

  for (const [parent, entries] of siblings) {
    if (entries.length < 2) continue;
    const placeholders = entries.map(({ element }) => {
      const placeholder = parent.ownerDocument.createComment("nsbu-pack-order");
      parent.replaceChild(placeholder, element);
      return placeholder;
    });
    entries.sort((a, b) => a.order - b.order);
    for (const [index, placeholder] of placeholders.entries()) {
      parent.replaceChild(entries[index].element, placeholder);
    }
  }

  return hiddenCount;
}

export function registerEditionCompendiumFilter() {
  Hooks.on("renderCompendiumDirectory", (_application, html) => {
    filterEditionCompendia(html.jquery ? html : $(html), getSelectedEdition());
  });
}

export async function initializeGroupPackSorting() {
  const names = ["group-abilities", "fantasy-group-abilities"]
    .map(name => `${SYSTEM_ID}.${name}`);
  const modes = game.settings.get("core", "collectionSortingModes");
  const missing = names.filter(name => !Object.prototype.hasOwnProperty.call(modes, name));
  if (!missing.length) return;

  const packs = missing.map(name => {
    const pack = game.packs.get(name);
    if (!pack) throw new Error(`Missing group ability compendium: ${name}`);
    return pack;
  });
  const updated = { ...modes };
  for (const name of missing) updated[name] = "m";
  await game.settings.set("core", "collectionSortingModes", updated);
  for (const pack of packs) pack.initializeTree();
}

function getSystemPackName(collection) {
  if (typeof collection !== "string") return undefined;
  if (ALL_EDITION_PACKS.has(collection)) return collection;

  const prefix = `${SYSTEM_ID}.`;
  if (!collection.startsWith(prefix)) return undefined;

  const packName = collection.slice(prefix.length);
  return ALL_EDITION_PACKS.has(packName) ? packName : undefined;
}
