import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { afterEach, describe, expect, it, vi } from "vitest";

const require = createRequire(import.meta.url);
const {
  buildAbilitiesCompendium,
  buildGroupAbilitiesCompendium,
  buildJournalCompendium,
  createGroupAbilityDocuments,
  createJournalDocuments,
  markdownToJournalPages,
} = require("../scripts/build-compendiums.js");

afterEach(() => {
  vi.restoreAllMocks();
});

describe("compendium sources", () => {
  it("uses valid paint values for Modern ability artwork", () => {
    for (const folder of ["abilities", "individual-group-abilities", "group-abilities"]) {
      const directory = path.resolve("assets", "editions", "modern", folder);
      for (const file of fs.readdirSync(directory).filter((name) => name.endsWith(".svg"))) {
        expect(fs.readFileSync(path.join(directory, file), "utf8"), file)
          .not.toMatch(/\b(?:fill|stroke)="undefined"/);
      }
    }
  });

  it("provides distinct Fantasy ability artwork without relying on labels", () => {
    const artwork = [];
    for (const folder of ["abilities", "individual-group-abilities"]) {
      const directory = path.resolve("assets", "editions", "fantasy", folder);
      for (const file of fs.readdirSync(directory).filter((name) => name.endsWith(".svg"))) {
        artwork.push(fs.readFileSync(path.join(directory, file), "utf8")
          .replace(/<text\b[^>]*>[\s\S]*?<\/text>/g, ""));
      }
    }
    expect(artwork.length).toBeGreaterThan(0);
    expect(new Set(artwork).size).toBe(artwork.length);
  });

  it("builds distinct packs from each edition's CSVs and icons", () => {
    const write = vi.spyOn(fs, "writeFileSync").mockImplementation(() => {});
    const read = vi.spyOn(fs, "readFileSync");

    buildAbilitiesCompendium("modern");
    const modernGroups = createGroupAbilityDocuments("modern").items;
    const modernJournals = createJournalDocuments("modern");
    buildAbilitiesCompendium("fantasy");
    const fantasyGroups = createGroupAbilityDocuments("fantasy").items;
    const fantasyJournals = createJournalDocuments("fantasy");

    expect(read.mock.calls.map(([file]) => file)).toEqual([
      path.resolve("game_data", "editions", "modern", "abilities.csv"),
      path.resolve("game_data", "editions", "modern", "group_abilities.csv"),
      path.resolve("game_data", "editions", "modern", "group_ability_ids.json"),
      path.resolve("game_data", "editions", "modern", "game_rules.md"),
      path.resolve("game_data", "editions", "modern", "game_rules.md"),
      path.resolve("game_data", "editions", "modern", "system_guide.md"),
      path.resolve("game_data", "editions", "fantasy", "abilities.csv"),
      path.resolve("game_data", "editions", "fantasy", "group_abilities.csv"),
      path.resolve("game_data", "editions", "fantasy", "group_ability_ids.json"),
      path.resolve("game_data", "editions", "fantasy", "game_rules.md"),
      path.resolve("game_data", "editions", "fantasy", "game_rules.md"),
      path.resolve("game_data", "editions", "fantasy", "system_guide.md"),
    ]);
    expect(write.mock.calls.map(([file]) => file)).toEqual([
      path.resolve("packs", "abilities.db"),
      path.resolve("packs", "fantasy-abilities.db"),
    ]);

    const itemPacks = new Map(write.mock.calls
      .filter(([file]) => /abilities\.db$/.test(file) && !/rules-reference|system-guide/.test(file))
      .map(([file, content]) => [
        path.basename(file),
        content.split("\n").map(JSON.parse),
      ]));
    const modernAbilities = itemPacks.get("abilities.db");
    const fantasyAbilities = itemPacks.get("fantasy-abilities.db");
    expect(modernAbilities.find((item) => item.name === "Smokin'").system.description)
      .toBe("Lower the DC of a Hot Check by 3 when making a first impression.");
    expect(modernGroups.find((item) => item.name === "La Familia: Tough").system.description)
      .toBe("(Once Per Episode) Roll Tough on someone else's behalf.");
    expect(fantasyAbilities.find((item) => item.name === "Apprentice").system.description)
      .toBe("-1 to DCs for a Stat of your choice.");
    expect(fantasyGroups.find((item) => item.name === "The Fellowship: Tokens").system.description)
      .toBe("Spend Mana Tokens for other people at a 1:1 exchange rate.");
    expect(modernJournals.map((journal) => journal.name)).toEqual(["Game Rules", "System Guide"]);
    expect(fantasyJournals.map((journal) => journal.name)).toEqual(["Game Rules", "System Guide"]);
    const modernRules = modernJournals[0].pages[0].text.content;
    expect(modernRules).toContain("The Continentals (d8)");
    expect(modernRules).toContain("Tactical Command (d12)");
    expect(modernRules).not.toContain("The Continentals (d12)");
    expect(modernRules).not.toContain("Tactical Command (d8)");
    expect(modernJournals[1].pages.length).toBeGreaterThan(1);
    expect(fantasyJournals[0].pages[0].text.content)
      .toContain("Allure");
    expect(fantasyJournals[1].pages[0].text.content)
      .toContain("Mana Tokens");
    for (const journal of [...modernJournals, ...fantasyJournals]) {
      expect(journal.pages.length).toBeGreaterThan(0);
      expect(journal.pages.every((page) => page.type === "text" && page.text.format === 1)).toBe(true);
    }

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

  it("publishes the resolved ability rulings in both edition sources", () => {
    const write = vi.spyOn(fs, "writeFileSync").mockImplementation(() => {});
    buildAbilitiesCompendium("modern");
    buildAbilitiesCompendium("fantasy");
    const modernRules = createJournalDocuments("modern")[0].pages[0].text.content;
    const fantasyRules = createJournalDocuments("fantasy")[0].pages[0].text.content;
    const output = new Map(write.mock.calls.map(([file, content]) => [path.basename(file), content]));
    const modern = output.get("abilities.db").split("\n").map(JSON.parse);
    const fantasy = output.get("fantasy-abilities.db").split("\n").map(JSON.parse);
    expect(modern.find((item) => item.name === "Leap of Faith").system.description)
      .not.toContain("Neck Snapper");
    expect(modern.find((item) => item.name === "Neck Snapper")).toMatchObject({
      img: "systems/never-stop-blowing-up/assets/editions/modern/abilities/neck-snapper.svg",
      system: { description: "Roll a Brawl Check to harmlessly incapacitate any opponent." },
    });
    expect(fantasy.find((item) => item.name === "Neckbreaker").system.description)
      .toContain("does not have Mana Tokens");
    expect(fantasy.find((item) => item.name === "Journeyman").system.description)
      .toContain("(Replaces Apprentice)");
    expect(fantasy.find((item) => item.name === "Master").system.description)
      .toContain("(Replaces Journeyman)");

    const modernGroups = createGroupAbilityDocuments("modern").items;
    const fantasyGroups = createGroupAbilityDocuments("fantasy").items;
    const effect = (items, name) => items.find((item) => item.name === name).system.description;
    const fantasyExplosion = effect(fantasyGroups, "Beast Masters: Double Explosion");
    expect(fantasyExplosion).toContain("two dice explode in a row during a single check");
    expect(fantasyExplosion).toContain("whether naturally or by spending Mana Tokens");
    expect(fantasyExplosion).toContain("after any spending needed for the second explosion");
    expect(effect(modernGroups, "Diesel Circus: Double Explosion").replaceAll("Turbo", "Mana"))
      .toBe(fantasyExplosion);
    expect(effect(fantasyGroups, "Bardic College: Alluring Hands"))
      .toContain("in a row by the same player in the same scene");
    expect(effect(modernGroups, "The Continentals: Hot Checks").replaceAll("Hot", "Allure"))
      .toBe(effect(fantasyGroups, "Bardic College: Alluring Hands"));
    expect(effect(fantasyGroups, "Bardic College: Cutting Words"))
      .toBe(effect(modernGroups, "The Continentals: Melee"));
    const cunningAction = "When another player makes an Antics check, you may spend a mana token to roll your Antics or Wits and add that number to the result.";
    expect(effect(fantasyGroups, "Bardic College: Cunning Action")).toBe(cunningAction);
    expect(fantasyRules).toContain(cunningAction);

    for (const [content, terms] of [
      [modernRules, ["Neck Snapper", "second explosion", "same player in the same scene"]],
      [fantasyRules, ["Replaces Apprentice", "Replaces Journeyman", "second explosion", "same player", "same scene"]],
    ]) {
      for (const term of terms) expect(content).toContain(term);
      expect(content).not.toContain("Unresolved Content Decisions");
      expect(content).not.toContain("PDF");
    }
  });

  it("keeps the affected generated content aligned with the rulings", () => {
    const readItems = (file) => fs.readFileSync(path.resolve("packs", file), "utf8")
      .trim().split("\n").map(JSON.parse);
    for (const [edition, file, names] of [
      ["modern", "group-abilities.db", ["Diesel Circus: Double Explosion", "The Continentals: Hot Checks", "The Continentals: Melee"]],
      ["fantasy", "fantasy-group-abilities.db", ["Beast Masters: Double Explosion", "Bardic College: Alluring Hands", "Bardic College: Cunning Action"]],
    ]) {
      const source = createGroupAbilityDocuments(edition).items;
      const generated = readItems(file);
      for (const name of names) {
        expect(generated.find((item) => item.system.originalName === name).system.description)
          .toBe(source.find((item) => item.name === name).system.description);
      }
    }
    expect(readItems("abilities.db").find((item) => item.name === "Neck Snapper").img)
      .toContain("/modern/abilities/neck-snapper.svg");
    const fantasyRules = createJournalDocuments("fantasy")[0].pages[0].text.content;
    expect(fantasyRules).not.toContain("Unresolved Content Decisions");
    expect(fantasyRules).toContain("after any spending needed for the second explosion");
  });

  describe("compendium manifest", () => {
    it("registers distinct Modern and Fantasy packs with existing files", () => {
      const manifest = JSON.parse(fs.readFileSync("system.json", "utf8"));
      const packs = manifest.packs;
      expect(new Set(packs.map((pack) => pack.name)).size).toBe(packs.length);
      expect(new Set(packs.map((pack) => pack.label)).size).toBe(packs.length);

      for (const [name, label, file] of [
        ["abilities", "Modern Player Abilities", "abilities.db"],
        ["group-abilities", "Modern Group Abilities", "group-abilities"],
        ["fantasy-abilities", "Fantasy Player Abilities", "fantasy-abilities.db"],
        ["fantasy-group-abilities", "Fantasy Group Abilities", "fantasy-group-abilities"],
        ["modern-guides", "Modern Guides", "modern-guides"],
        ["fantasy-guides", "Fantasy Guides", "fantasy-guides"],
      ]) {
        const pack = packs.find((entry) => entry.name === name);
        expect(pack).toMatchObject({
          label,
          path: `packs/${file}`,
          type: name.includes("guides") ? "JournalEntry" : "Item",
          system: manifest.id,
        });
        expect(fs.existsSync(path.join("packs", file))).toBe(true);
      }
    });
  });

  it("preserves Modern defaults and rejects unknown editions before writing", async () => {
    const write = vi.spyOn(fs, "writeFileSync").mockImplementation(() => {});

    buildAbilitiesCompendium();
    expect(createGroupAbilityDocuments()).toEqual(createGroupAbilityDocuments("modern"));
    expect(write.mock.calls.map(([file]) => path.basename(file))).toEqual(["abilities.db"]);

    expect(() => buildAbilitiesCompendium("../fantasy")).toThrow("Unknown edition");
    await expect(buildGroupAbilitiesCompendium("unknown")).rejects.toThrow("Unknown edition");
    expect(write).toHaveBeenCalledTimes(1);
  });

  it.each(["modern", "fantasy"])("groups %s items by suite with stable identities", (edition) => {
    const first = createGroupAbilityDocuments(edition);
    const second = createGroupAbilityDocuments(edition);
    expect(first).toEqual(second);
    expect(first.folders).toHaveLength(9);
    expect(first.items).toHaveLength(27);
    for (const folder of first.folders) {
      expect(folder).toMatchObject({ type: "Item", folder: null, sorting: "m" });
      const members = first.items.filter((item) => item.folder === folder._id);
      expect(members).toHaveLength(3);
      for (const item of members) {
        expect(folder.name).toBe(`${item.system.groupSuite} (Unlocks at ${item.system.diceRequirement.toUpperCase()})`);
      }
    }
    const ids = JSON.parse(fs.readFileSync(path.resolve("game_data", "editions", edition, "group_ability_ids.json"), "utf8"));
    for (const item of first.items) {
      expect(item._id).toBe(ids[item.system.originalName]);
      expect(item.name).toBe(item.system.originalName);
    }
  });

  it.each([
    ["modern", ["Criminal Conspiracy (Unlocks at D6)", "La Familia (Unlocks at D6)",
      "Diesel Circus (Unlocks at D8)", "The Continentals (Unlocks at D8)",
      "Alpha Squad (Unlocks at D10)", "Marauders (Unlocks at D10)",
      "Tactical Command (Unlocks at D12)", "The Ones (Unlocks at D12)",
      "Bustin' Makes Me Feel Good (Unlocks at D20)"]],
    ["fantasy", ["The Fellowship (Unlocks at D6)", "Court of Miracles (Unlocks at D6)",
      "Beast Masters (Unlocks at D8)", "Bardic College (Unlocks at D8)",
      "Kingsguard (Unlocks at D10)", "Barbarian Marauders (Unlocks at D10)",
      "The One Ring (Unlocks at D12)", "Tacticus (Unlocks at D12)",
      "Champions of the Gods (Unlocks at D20)"]],
  ])("orders %s suite folders as in the rules", (edition, expected) => {
    const folders = createGroupAbilityDocuments(edition).folders;
    expect(folders.sort((a, b) => a.sort - b.sort).map((folder) => folder.name)).toEqual(expected);
  });

  it("rejects rules that omit a source suite", () => {
    const originalRead = fs.readFileSync.bind(fs);
    vi.spyOn(fs, "readFileSync").mockImplementation((file, ...args) => {
      const content = originalRead(file, ...args);
      return String(file).endsWith("game_rules.md")
        ? content.replace("Tactical Command (d12)", "Unknown Squad (d12)")
        : content;
    });
    expect(() => createGroupAbilityDocuments("modern")).toThrow("Unknown, ambiguous, or duplicate group suite");
  });

  it("rejects group unlocks that disagree with the rules", () => {
    const originalRead = fs.readFileSync.bind(fs);
    vi.spyOn(fs, "readFileSync").mockImplementation((file, ...args) => {
      const content = originalRead(file, ...args);
      return String(file).endsWith("game_rules.md")
        ? content.replace("Tactical Command (d12)", "Tactical Command (d8)")
        : content;
    });
    expect(() => createGroupAbilityDocuments("modern")).toThrow("Group suite unlock does not match game rules");
  });

  it("rejects a group entry with no unlock die", () => {
    const originalRead = fs.readFileSync.bind(fs);
    vi.spyOn(fs, "readFileSync").mockImplementation((file, ...args) => {
      const content = originalRead(file, ...args);
      return String(file).endsWith("group_abilities.csv")
        ? content.replace("Tactical Command (Unlocked at d12)", "Tactical Command")
        : content;
    });
    expect(() => createGroupAbilityDocuments("modern")).toThrow("Group suite unlock does not match game rules");
  });

  it("rejects missing and duplicate group IDs before writing", () => {
    const originalRead = fs.readFileSync.bind(fs);
    const ids = JSON.parse(originalRead(path.resolve("game_data", "editions", "modern", "group_ability_ids.json"), "utf8"));
    const read = vi.spyOn(fs, "readFileSync");
    read.mockImplementation((file, ...args) => {
      if (String(file).endsWith("group_ability_ids.json")) return "{}";
      return originalRead(file, ...args);
    });
    expect(() => createGroupAbilityDocuments("modern")).toThrow("Missing, invalid, or duplicate group ability ID");
    const names = Object.keys(ids);
    ids[names[1]] = ids[names[0]];
    read.mockImplementation((file, ...args) => String(file).endsWith("group_ability_ids.json")
      ? JSON.stringify(ids)
      : originalRead(file, ...args));
    expect(() => createGroupAbilityDocuments("modern")).toThrow("Missing, invalid, or duplicate group ability ID");
  });

  it("round-trips both group packs through the Foundry LevelDB compiler", async () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "nsbu-pack-test-"));
    try {
      const { extractPack } = await import("@foundryvtt/foundryvtt-cli");
      for (const [edition, pack] of [["modern", "group-abilities"], ["fantasy", "fantasy-group-abilities"]]) {
        await buildGroupAbilitiesCompendium(edition, root);
        const extracted = path.join(root, `${edition}-source`);
        await extractPack(path.join(root, pack), extracted);
        const docs = fs.readdirSync(extracted).map((file) => JSON.parse(fs.readFileSync(path.join(extracted, file), "utf8")));
        const { folders, items } = createGroupAbilityDocuments(edition);
        expect(docs).toHaveLength(folders.length + items.length);
        for (const doc of [...folders, ...items]) {
          expect(docs.find((candidate) => candidate._id === doc._id)).toMatchObject(doc);
        }
      }
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });

  it("round-trips both Guides packs with ordered, stable journals and pages", async () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "nsbu-guides-test-"));
    try {
      const { extractPack } = await import("@foundryvtt/foundryvtt-cli");
      for (const [edition, pack, ids, pageIds] of [
        ["modern", "modern-guides", ["k3l5m7n9o1p3q5r7", "a8f3d9e2b4c6h1k5"], [
          ["s9t1u3v5w7x9y1z3"],
          ["m7n9p2q4r6s8t0u1", "v3w5x7y9z1a3b5c7", "d9e1f3g5h7i9j1k3", "l5m7n9o1p3q5r7s9", "t1u3v5w7x9y1z3a5", "b7c9d1e3f5g7h9i1"],
        ]],
        ["fantasy", "fantasy-guides", ["d86ddb52a5574194", "33364a90bc544c15"], [
          ["f0660beabf5a4d40"],
          ["8530fa75c4954f0c", "77d1df1600214ee5", "e6e27b7997ff4cf9", "faeeabac0cea400b", "5b2f7faeafc341bb", "f068b00daaa74692", "45613a71695943b4"],
        ]],
      ]) {
        const expected = createJournalDocuments(edition);
        expect(createJournalDocuments(edition)).toEqual(expected);
        expect(expected.map((journal) => journal._id)).toEqual(ids);
        expect(expected.map((journal) => journal.pages.map((page) => page._id))).toEqual(pageIds);
        await buildJournalCompendium(edition, root);
        const extracted = path.join(root, `${edition}-source`);
        await extractPack(path.join(root, pack), extracted);
        const docs = fs.readdirSync(extracted).map((file) => JSON.parse(fs.readFileSync(path.join(extracted, file), "utf8")));
        expect(docs).toHaveLength(2);
        for (const journal of expected) {
          expect(docs.find((candidate) => candidate._id === journal._id)).toMatchObject(journal);
        }
      }
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });

  it("renders Markdown headings, formatting, lists, and guide sections as journal pages", () => {
    const pages = markdownToJournalPages(
      "# Example Guide\n\n## First Section\n\n**Bold** text.\n\n- One\n- Two\n\n## Second Section\n\nA paragraph.",
      "Overview",
      true,
    );

    expect(pages.map((page) => page.name)).toEqual(["First Section", "Second Section"]);
    expect(pages[0].content).toContain("<strong>Bold</strong>");
    expect(pages[0].content).toContain("<ul>");
    expect(pages[1].content).toContain("<p>A paragraph.</p>");
  });

  it("rejects unknown journal editions", () => {
    expect(() => createJournalDocuments("unknown")).toThrow("Unknown edition");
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
