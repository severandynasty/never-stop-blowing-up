import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { afterEach, describe, expect, it, vi } from "vitest";

const require = createRequire(import.meta.url);
const { buildAbilitiesCompendium, buildGroupAbilitiesCompendium, main } = require("../scripts/build-compendiums.js");

afterEach(() => {
  vi.restoreAllMocks();
});

describe("compendium sources", () => {
  it("builds distinct packs from each edition's CSVs and icons", () => {
    const write = vi.spyOn(fs, "writeFileSync").mockImplementation(() => {});
    const read = vi.spyOn(fs, "readFileSync");

    main();

    expect(read.mock.calls.map(([file]) => file)).toEqual([
      path.resolve("game_data", "editions", "modern", "abilities.csv"),
      path.resolve("game_data", "editions", "modern", "group_abilities.csv"),
      path.resolve("game_data", "editions", "fantasy", "abilities.csv"),
      path.resolve("game_data", "editions", "fantasy", "group_abilities.csv"),
    ]);
    expect(write.mock.calls.map(([file]) => file)).toEqual([
      path.resolve("packs", "abilities.db"),
      path.resolve("packs", "group-abilities.db"),
      path.resolve("packs", "fantasy-abilities.db"),
      path.resolve("packs", "fantasy-group-abilities.db"),
    ]);

    const [modernAbilities, modernGroups, fantasyAbilities, fantasyGroups] =
      write.mock.calls.map(([, content]) => content.split("\n").map(JSON.parse));
    expect(modernAbilities.find((item) => item.name === "Smokin'").system.description)
      .toBe("Lower the DC of a Hot Check by 3 when making a first impression.");
    expect(modernGroups.find((item) => item.name === "1 La Familia: Tough").system.description)
      .toBe("(Once Per Episode) Roll Tough on someone else's behalf.");
    expect(fantasyAbilities.find((item) => item.name === "Apprentice").system.description)
      .toBe("-1 to DCs for a Stat of your choice.");
    expect(fantasyGroups.find((item) => item.name === "1 The Fellowship: Tokens").system.description)
      .toBe("Spend Mana Tokens for other people at a 1:1 exchange rate.");
    for (const [edition, entries, folder, type] of [
      ["modern", modernAbilities, "abilities", "ability"],
      ["modern", modernGroups, "individual-group-abilities", "group-ability"],
      ["fantasy", fantasyAbilities, "abilities", "ability"],
      ["fantasy", fantasyGroups, "individual-group-abilities", "group-ability"],
    ]) {
      expect(entries.length).toBeGreaterThan(0);
      const prefix = `systems/never-stop-blowing-up/assets/editions/${edition}/${folder}/`;
      for (const item of entries) {
        expect(item.type).toBe(type);
        expect(item.img.startsWith(prefix)).toBe(true);
        expect(fs.existsSync(path.join("assets", "editions", edition, folder, item.img.slice(prefix.length)))).toBe(true);
      }
    }
  });

  describe("compendium manifest", () => {
    it("registers distinct Modern and Fantasy packs with existing files", () => {
      const manifest = JSON.parse(fs.readFileSync("system.json", "utf8"));
      const packs = manifest.packs;
      expect(new Set(packs.map((pack) => pack.name)).size).toBe(packs.length);
      expect(new Set(packs.map((pack) => pack.label)).size).toBe(packs.length);

      for (const [name, label, file] of [
        ["abilities", "Player Abilities", "abilities.db"],
        ["group-abilities", "Group Abilities", "group-abilities.db"],
        ["fantasy-abilities", "Fantasy Player Abilities", "fantasy-abilities.db"],
        ["fantasy-group-abilities", "Fantasy Group Abilities", "fantasy-group-abilities.db"],
      ]) {
        const pack = packs.find((entry) => entry.name === name);
        expect(pack).toMatchObject({
          label,
          path: `packs/${file}`,
          type: "Item",
          system: manifest.id,
        });
        expect(fs.existsSync(path.join("packs", file))).toBe(true);
      }
    });
  });

  it("preserves Modern defaults and rejects unknown editions before writing", () => {
    const write = vi.spyOn(fs, "writeFileSync").mockImplementation(() => {});

    buildAbilitiesCompendium();
    buildGroupAbilitiesCompendium();
    expect(write.mock.calls.map(([file]) => path.basename(file))).toEqual(["abilities.db", "group-abilities.db"]);

    expect(() => buildAbilitiesCompendium("../fantasy")).toThrow("Unknown edition");
    expect(() => buildGroupAbilitiesCompendium("unknown")).toThrow("Unknown edition");
    expect(write).toHaveBeenCalledTimes(2);
  });

  it("reports missing and colliding icon paths without writing a pack", () => {
    const write = vi.spyOn(fs, "writeFileSync").mockImplementation(() => {});
    const read = vi.spyOn(fs, "readFileSync").mockReturnValue("Ability Name,Effect\nExample,Effect");
    const exists = vi.spyOn(fs, "existsSync").mockReturnValue(false);

    expect(() => buildAbilitiesCompendium("fantasy")).toThrow("Missing icon:");
    exists.mockReturnValue(true);
    read.mockReturnValue("Ability Name,Effect\nSame Name,First\nsame name,Second");
    expect(() => buildAbilitiesCompendium("fantasy")).toThrow("Duplicate icon path:");
    expect(write).not.toHaveBeenCalled();
  });
});
