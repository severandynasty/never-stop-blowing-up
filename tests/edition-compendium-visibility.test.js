import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  filterEditionCompendia,
  getEditionPackNames,
  registerEditionCompendiumFilter,
} from "../scripts/edition/edition-compendium-visibility.js";

const SYSTEM_ID = "never-stop-blowing-up";

function makeDirectory(entries) {
  return {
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

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("edition compendium availability", () => {
  it("maps each edition to its four static packs", () => {
    expect(getEditionPackNames("modern")).toEqual([
      "abilities",
      "group-abilities",
      "rules-reference",
      "system-guide",
    ]);
    expect(getEditionPackNames("fantasy")).toEqual([
      "fantasy-abilities",
      "fantasy-group-abilities",
      "fantasy-rules-reference",
      "fantasy-system-guide",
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

    expect(hiddenCount).toBe(4);
    expect(hiddenNames).toHaveLength(4);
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
});
