import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  filterEditionCompendia,
  getEditionPackNames,
  initializeGroupPackSorting,
  registerEditionCompendiumFilter,
} from "../scripts/edition/edition-compendium-visibility.js";

const SYSTEM_ID = "never-stop-blowing-up";

function makeDirectory(entries) {
  return {
    jquery: "test",
    find: vi.fn(() => ({
      each(callback) {
        entries.forEach((entry, index) => callback(index, entry));
      },
    })),
  };
}

function makePack(collection) {
  return {
    dataset: { pack: collection },
    remove: vi.fn(),
  };
}

function makeParent(children) {
  const parent = {
    children,
    ownerDocument: { createComment: () => ({}) },
    replaceChild(replacement, child) {
      const index = this.children.indexOf(child);
      if (index < 0) throw new Error("Child not found");
      this.children[index] = replacement;
      child.parentElement = null;
      replacement.parentElement = this;
    },
  };
  for (const child of children) child.parentElement = parent;
  return parent;
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("edition compendium availability", () => {
  it("maps each edition to its three static packs", () => {
    expect(getEditionPackNames("modern")).toEqual([
      "abilities",
      "group-abilities",
      "modern-guides",
    ]);
    expect(getEditionPackNames("fantasy")).toEqual([
      "fantasy-abilities",
      "fantasy-group-abilities",
      "fantasy-guides",
    ]);
    expect(getEditionPackNames("unknown")).toEqual([]);

    const manifest = JSON.parse(readFileSync(new URL("../system.json", import.meta.url), "utf8"));
    expect([...getEditionPackNames("modern"), ...getEditionPackNames("fantasy")].sort())
      .toEqual(manifest.packs.map((pack) => pack.name).sort());
  });

  it.each(["modern", "fantasy"])("keeps only %s packs in the directory", (edition) => {
    const editionPacks = [
      ...getEditionPackNames("modern"),
      ...getEditionPackNames("fantasy"),
    ];
    const entries = [
      ...editionPacks.map((name) => makePack(`${SYSTEM_ID}.${name}`)),
      makePack("another-system.abilities"),
    ];

    const hiddenCount = filterEditionCompendia(makeDirectory(entries), edition);
    const selected = new Set(getEditionPackNames(edition));
    const hiddenNames = entries
      .filter((entry) => entry.remove.mock.calls.length > 0)
      .map((entry) => entry.dataset.pack.split(".").pop());

    expect(hiddenCount).toBe(3);
    expect(hiddenNames).toHaveLength(3);
    expect(hiddenNames.every((name) => !selected.has(name))).toBe(true);
    expect(entries.find((entry) => entry.dataset.pack === "another-system.abilities").remove)
      .not.toHaveBeenCalled();
  });

  it("hides all edition packs if no valid edition is selected", () => {
    const entries = [
      makePack(`${SYSTEM_ID}.abilities`),
      makePack(`${SYSTEM_ID}.fantasy-abilities`),
    ];

    expect(filterEditionCompendia(makeDirectory(entries), undefined)).toBe(2);
    expect(entries.every((entry) => entry.remove.mock.calls.length === 1)).toBe(true);
  });

  it("filters each Compendium Directory render using the saved world edition", () => {
    const on = vi.fn();
    vi.stubGlobal("Hooks", { on });
    vi.stubGlobal("game", { settings: { get: () => "fantasy" } });

    registerEditionCompendiumFilter();

    expect(on).toHaveBeenCalledWith("renderCompendiumDirectory", expect.any(Function));
    const renderHook = on.mock.calls[0][1];
    const modernPack = makePack(`${SYSTEM_ID}.abilities`);
    const fantasyPack = makePack(`${SYSTEM_ID}.fantasy-abilities`);
    renderHook({}, makeDirectory([modernPack, fantasyPack]));

    expect(modernPack.remove).toHaveBeenCalledOnce();
    expect(fantasyPack.remove).not.toHaveBeenCalled();
  });

  it("wraps a V13 HTMLElement before filtering the directory", () => {
    const on = vi.fn();
    const modernPack = makePack(`${SYSTEM_ID}.abilities`);
    const fantasyPack = makePack(`${SYSTEM_ID}.fantasy-abilities`);
    const element = {};
    const wrap = vi.fn(() => makeDirectory([modernPack, fantasyPack]));
    vi.stubGlobal("Hooks", { on });
    vi.stubGlobal("game", { settings: { get: () => "modern" } });
    vi.stubGlobal("$", wrap);

    registerEditionCompendiumFilter();
    on.mock.calls[0][1]({}, element);

    expect(wrap).toHaveBeenCalledWith(element);
    expect(modernPack.remove).not.toHaveBeenCalled();
    expect(fantasyPack.remove).toHaveBeenCalledOnce();
  });

  it.each([
    ["modern", "abilities", "group-abilities", "modern-guides"],
    ["fantasy", "fantasy-abilities", "fantasy-group-abilities", "fantasy-guides"],
  ])("orders %s packs within their existing sibling slots", (edition, abilities, groups, guides) => {
    const player = makePack(`${SYSTEM_ID}.${abilities}`);
    const group = makePack(`${SYSTEM_ID}.${groups}`);
    const guide = makePack(`${SYSTEM_ID}.${guides}`);
    const other = makePack("another-system.items");
    const folder = { name: "unrelated folder" };
    const parent = makeParent([guide, other, group, folder, player]);

    filterEditionCompendia(makeDirectory([guide, other, group, player]), edition);

    expect(parent.children).toEqual([player, other, group, folder, guide]);
  });

  it("does not move packs between compendium folders", () => {
    const player = makePack(`${SYSTEM_ID}.abilities`);
    const group = makePack(`${SYSTEM_ID}.group-abilities`);
    const guide = makePack(`${SYSTEM_ID}.modern-guides`);
    const first = makeParent([guide, player]);
    const second = makeParent([group]);

    filterEditionCompendia(makeDirectory([guide, player, group]), "modern");

    expect(first.children).toEqual([player, guide]);
    expect(second.children).toEqual([group]);
  });

  it("defaults only unspecified group pack sorting to manual", async () => {
    const modern = { initializeTree: vi.fn() };
    const fantasy = { initializeTree: vi.fn() };
    const set = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("game", {
      settings: {
        get: () => ({ "another-system.items": "a", [`${SYSTEM_ID}.group-abilities`]: "a" }),
        set,
      },
      packs: new Map([
        [`${SYSTEM_ID}.group-abilities`, modern],
        [`${SYSTEM_ID}.fantasy-group-abilities`, fantasy],
      ]),
    });

    await initializeGroupPackSorting();

    expect(set).toHaveBeenCalledWith("core", "collectionSortingModes", {
      "another-system.items": "a",
      [`${SYSTEM_ID}.group-abilities`]: "a",
      [`${SYSTEM_ID}.fantasy-group-abilities`]: "m",
    });
    expect(modern.initializeTree).not.toHaveBeenCalled();
    expect(fantasy.initializeTree).toHaveBeenCalledOnce();
  });

  it("does not overwrite existing group pack sort choices", async () => {
    const set = vi.fn();
    vi.stubGlobal("game", {
      settings: { get: () => ({
        [`${SYSTEM_ID}.group-abilities`]: "m",
        [`${SYSTEM_ID}.fantasy-group-abilities`]: "a",
      }), set },
    });
    await initializeGroupPackSorting();
    expect(set).not.toHaveBeenCalled();
  });
});
