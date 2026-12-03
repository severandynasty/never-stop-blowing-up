import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { getStatLabel, getTokenLabel, getTrackRestartLabel } from "../scripts/themes/theme-manager.js";

const statLabels = [
  ["weapons", "Weapons", "Weapons"],
  ["brawl", "Brawl", "Brawl"],
  ["hot", "Hot", "Allure"],
  ["drive", "Drive", "Beast Taming"],
  ["stunts", "Stunts", "Antics"],
  ["wits", "Wits", "Wits"],
  ["tech", "Tech", "Magic"],
  ["tough", "Tough", "Tough"],
  ["sneak", "Sneak", "Sneak"],
];

describe("stat terminology", () => {
  it.each(statLabels)("maps %s in both themes", (key, modern, fantasy) => {
    expect(getStatLabel("modern", key)).toBe(modern);
    expect(getStatLabel("fantasy", key)).toBe(fantasy);
  });

  it.each(["unknown", "", "toString", "__proto__"])("rejects invalid stat key %s", (key) => {
    expect(() => getStatLabel("modern", key)).toThrow("Unknown stat key");
    expect(() => getStatLabel("fantasy", key)).toThrow("Unknown stat key");
  });

  it("rejects an invalid theme", () => {
    expect(() => getStatLabel("unknown", "weapons")).toThrow("Unknown theme");
  });
});

describe("Token terminology", () => {
  it("uses the Modern and Fantasy resource labels", () => {
    expect(getTokenLabel("modern")).toBe("Turbo Tokens");
    expect(getTokenLabel("fantasy")).toBe("Mana Tokens");
  });

  it("rejects an invalid theme", () => {
    expect(() => getTokenLabel("unknown")).toThrow("Unknown theme");
  });
});

describe("Track Restart terminology", () => {
  it("uses the Modern and Fantasy labels", () => {
    expect(getTrackRestartLabel("modern")).toBe("Track Restart");
    expect(getTrackRestartLabel("fantasy")).toBe("Reincarnation");
  });

  it("rejects an invalid theme", () => {
    expect(() => getTrackRestartLabel("unknown")).toThrow("Unknown theme");
  });
});

describe("Foundry sheet integration", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("registers the world setting and supplies both sheets with selected labels", async () => {
    const hooks = new Map();
    const settings = new Map();
    const helpers = new Map();
    let selectedTheme = "modern";
    vi.stubGlobal("Hooks", {
      once: (name, callback) => hooks.set(name, callback),
      on: () => {},
    });
    vi.stubGlobal("ActorSheet", class {});
    vi.stubGlobal("ItemSheet", class {});
    vi.stubGlobal("document", {});
    const selection = { off: () => selection, on: () => selection };
    vi.stubGlobal("$", () => selection);
    vi.stubGlobal("Handlebars", {
      registerHelper: (name, helper) => helpers.set(name, helper),
    });
    vi.stubGlobal("game", {
      settings: {
        register: (system, key, config) => settings.set(`${system}.${key}`, config),
        get: (system, key) => {
          expect([system, key]).toEqual(["never-stop-blowing-up", "theme"]);
          return selectedTheme;
        },
      },
      system: { id: "never-stop-blowing-up", title: "NSBU", packs: [] },
      packs: new Map(),
    });
    vi.spyOn(console, "log").mockImplementation(() => {});

    vi.resetModules();
    await import("../scripts/nsbu.js");
    hooks.get("init")();

    expect(settings.get("never-stop-blowing-up.theme")).toMatchObject({
      scope: "world",
      config: true,
      default: "modern",
      choices: { modern: "Modern", fantasy: "Fantasy" },
    });
    const label = helpers.get("themeStatLabel");
    const tokenLabel = helpers.get("themeTokenLabel");
    const trackRestartLabel = helpers.get("themeTrackRestartLabel");
    for (const template of ["actor-sheet.html", "npc-sheet.html"]) {
      const source = readFileSync(new URL(`../templates/${template}`, import.meta.url), "utf8");
      const keys = [...source.matchAll(/<label>\{\{themeStatLabel "([^"]+)"\}\}<\/label>/g)]
        .map((match) => match[1]);
      expect(keys).toEqual(statLabels.map(([key]) => key));
      expect(source.match(/\{\{themeTokenLabel\}\}/g)).toHaveLength(1);
      expect(source).toContain('name="system.turboTokens"');
      for (const [key, modern, fantasy] of statLabels) {
        selectedTheme = "modern";
        expect(label(key)).toBe(modern);
        selectedTheme = "fantasy";
        expect(label(key)).toBe(fantasy);
        expect(source).toContain(`class="stat-roll" data-stat="${key}"`);
      }
      selectedTheme = "modern";
      expect(tokenLabel()).toBe("Turbo Tokens");
      selectedTheme = "fantasy";
      expect(tokenLabel()).toBe("Mana Tokens");
    }

    const character = readFileSync(new URL("../templates/actor-sheet.html", import.meta.url), "utf8");
    const controls = [...character.matchAll(
      /<input type="checkbox" name="system\.trackRestart\.([^"]+)" \{\{#if system\.trackRestart\.\1\}\}checked\{\{\/if\}\}[^>]*class="track-restart-checkbox" data-stat="\1"\/>\s*<span[^>]*>🔄 \{\{themeTrackRestartLabel\}\}<\/span>/g,
    )];
    expect(controls.map((match) => match[1])).toEqual(statLabels.map(([key]) => key));
    for (const [theme, expected] of [["modern", "Track Restart"], ["fantasy", "Reincarnation"]]) {
      selectedTheme = theme;
      expect(trackRestartLabel()).toBe(expected);
    }
  });
});
