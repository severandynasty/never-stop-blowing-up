import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { afterEach, describe, expect, it, vi } from "vitest";

const require = createRequire(import.meta.url);
const {
  buildAbilitiesCompendium,
  buildGroupAbilitiesCompendium,
  buildJournalCompendium,
  markdownToJournalPages,
  main,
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

    main();

    expect(read.mock.calls.map(([file]) => file)).toEqual([
      path.resolve("game_data", "editions", "modern", "abilities.csv"),
      path.resolve("game_data", "editions", "modern", "group_abilities.csv"),
      path.resolve("game_data", "editions", "modern", "game_rules.md"),
      path.resolve("game_data", "editions", "modern", "system_guide.md"),
      path.resolve("game_data", "editions", "fantasy", "abilities.csv"),
      path.resolve("game_data", "editions", "fantasy", "group_abilities.csv"),
      path.resolve("game_data", "editions", "fantasy", "game_rules.md"),
      path.resolve("game_data", "editions", "fantasy", "system_guide.md"),
    ]);
    expect(write.mock.calls.map(([file]) => file)).toEqual([
      path.resolve("packs", "abilities.db"),
      path.resolve("packs", "group-abilities.db"),
      path.resolve("packs", "rules-reference.db"),
      path.resolve("packs", "system-guide.db"),
      path.resolve("packs", "fantasy-abilities.db"),
      path.resolve("packs", "fantasy-group-abilities.db"),
      path.resolve("packs", "fantasy-rules-reference.db"),
      path.resolve("packs", "fantasy-system-guide.db"),
    ]);

    const itemPacks = new Map(write.mock.calls
      .filter(([file]) => /abilities\.db$/.test(file) && !/rules-reference|system-guide/.test(file))
      .map(([file, content]) => [
        path.basename(file),
        content.split("\n").map(JSON.parse),
      ]));
    const modernAbilities = itemPacks.get("abilities.db");
    const modernGroups = itemPacks.get("group-abilities.db");
    const fantasyAbilities = itemPacks.get("fantasy-abilities.db");
    const fantasyGroups = itemPacks.get("fantasy-group-abilities.db");
    expect(modernAbilities.find((item) => item.name === "Smokin'").system.description)
      .toBe("Lower the DC of a Hot Check by 3 when making a first impression.");
    expect(modernGroups.find((item) => item.name === "1 La Familia: Tough").system.description)
      .toBe("(Once Per Episode) Roll Tough on someone else's behalf.");
    expect(fantasyAbilities.find((item) => item.name === "Apprentice").system.description)
      .toBe("-1 to DCs for a Stat of your choice.");
    expect(fantasyGroups.find((item) => item.name === "1 The Fellowship: Tokens").system.description)
      .toBe("Spend Mana Tokens for other people at a 1:1 exchange rate.");
    const journalEntries = new Map(write.mock.calls
      .filter(([file]) => /rules-reference|system-guide/.test(path.basename(file)))
      .map(([file, content]) => [
        path.basename(file),
        JSON.parse(content),
      ]));
    expect(journalEntries.get("rules-reference.db")).toMatchObject({
      type: "JournalEntry",
      name: "Never Stop Blowing Up - Modern Game Rules",
    });
    expect(journalEntries.get("system-guide.db").pages.length).toBeGreaterThan(1);
    expect(journalEntries.get("fantasy-rules-reference.db").pages[0].text.content)
      .toContain("Allure");
    expect(journalEntries.get("fantasy-system-guide.db").pages[0].text.content)
      .toContain("Mana Tokens");
    for (const journal of journalEntries.values()) {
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

  describe("compendium manifest", () => {
    it("registers distinct Modern and Fantasy packs with existing files", () => {
      const manifest = JSON.parse(fs.readFileSync("system.json", "utf8"));
      const packs = manifest.packs;
      expect(new Set(packs.map((pack) => pack.name)).size).toBe(packs.length);
      expect(new Set(packs.map((pack) => pack.label)).size).toBe(packs.length);

      for (const [name, label, file] of [
        ["abilities", "Modern Player Abilities", "abilities.db"],
        ["group-abilities", "Modern Group Abilities", "group-abilities.db"],
        ["fantasy-abilities", "Fantasy Player Abilities", "fantasy-abilities.db"],
        ["fantasy-group-abilities", "Fantasy Group Abilities", "fantasy-group-abilities.db"],
        ["rules-reference", "Modern Game Rules", "rules-reference.db"],
        ["system-guide", "Modern System Guide", "system-guide.db"],
        ["fantasy-rules-reference", "Fantasy Game Rules", "fantasy-rules-reference.db"],
        ["fantasy-system-guide", "Fantasy System Guide", "fantasy-system-guide.db"],
      ]) {
        const pack = packs.find((entry) => entry.name === name);
        expect(pack).toMatchObject({
          label,
          path: `packs/${file}`,
          type: name.includes("rules") || name.includes("guide") ? "JournalEntry" : "Item",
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

  it("rejects unknown journal types before writing", () => {
    const write = vi.spyOn(fs, "writeFileSync").mockImplementation(() => {});

    expect(() => buildJournalCompendium("fantasy", "unknown")).toThrow("Unknown journal type");
    expect(write).not.toHaveBeenCalled();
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
