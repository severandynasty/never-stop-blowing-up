import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { getStatLabel, getTokenLabel, getTrackRestartLabel } from "../scripts/edition/edition-terminology.js";
import { getSelectedEdition, registerEditionSetting } from "../scripts/edition/edition-selection.js";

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
  it.each(statLabels)("maps %s in both editions", (key, modern, fantasy) => {
    expect(getStatLabel("modern", key)).toBe(modern);
    expect(getStatLabel("fantasy", key)).toBe(fantasy);
  });

  it.each(["unknown", "", "toString", "__proto__"])("rejects invalid stat key %s", (key) => {
    expect(() => getStatLabel("modern", key)).toThrow("Unknown stat key");
    expect(() => getStatLabel("fantasy", key)).toThrow("Unknown stat key");
  });

  it("rejects an invalid edition", () => {
    expect(() => getStatLabel("unknown", "weapons")).toThrow("Unknown edition");
  });
});

describe("edition terminology", () => {
  it("uses the Modern and Fantasy resource labels", () => {
    expect(getTokenLabel("modern")).toBe("Turbo Tokens");
    expect(getTokenLabel("fantasy")).toBe("Mana Tokens");
  });

  it("uses the Modern and Fantasy Track Restart labels", () => {
    expect(getTrackRestartLabel("modern")).toBe("Track Restart");
    expect(getTrackRestartLabel("fantasy")).toBe("Reincarnation");
  });
});

describe("Foundry sheet integration", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("registers the edition setting and supplies both sheets with selected labels", async () => {
    const hooks = new Map();
    const settings = new Map();
    const helpers = new Map();
    let selectedEdition = "modern";
    const foundryGame = {
      settings: {
        register: (system, key, config) => settings.set(`${system}.${key}`, config),
        get: () => selectedEdition,
      },
      system: { id: "never-stop-blowing-up", title: "NSBU", packs: [] },
      packs: new Map(),
    };
    vi.stubGlobal("game", foundryGame);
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
    vi.stubGlobal("registerEditionSetting", registerEditionSetting);
    vi.stubGlobal("getSelectedEdition", getSelectedEdition);
    vi.stubGlobal("ensureEditionSelected", vi.fn().mockResolvedValue("modern"));
    vi.stubGlobal("installEditionReloadListener", vi.fn());
    vi.stubGlobal("getStatLabel", getStatLabel);
    vi.stubGlobal("getTokenLabel", getTokenLabel);
    vi.stubGlobal("getTrackRestartLabel", getTrackRestartLabel);
    vi.spyOn(console, "log").mockImplementation(() => {});

    vi.resetModules();
    await import("../scripts/nsbu.js");
    hooks.get("init")();

    expect(settings.get("never-stop-blowing-up.edition")).toMatchObject({
      scope: "world",
      config: false,
      default: "",
    });
    const statLabel = helpers.get("editionStatLabel");
    const tokenLabel = helpers.get("editionTokenLabel");
    const trackRestartLabel = helpers.get("editionTrackRestartLabel");
    for (const template of ["actor-sheet.html", "npc-sheet.html"]) {
      const source = readFileSync(new URL(`../templates/${template}`, import.meta.url), "utf8");
      const keys = [...source.matchAll(/<label>\{\{editionStatLabel "([^"]+)"\}\}<\/label>/g)]
        .map((match) => match[1]);
      expect(keys).toEqual(statLabels.map(([key]) => key));
      expect(source.match(/\{\{editionTokenLabel\}\}/g)).toHaveLength(1);
      expect(source).toContain('name="system.turboTokens"');
      for (const [key, modern, fantasy] of statLabels) {
        selectedEdition = "modern";
        expect(statLabel(key)).toBe(modern);
        selectedEdition = "fantasy";
        expect(statLabel(key)).toBe(fantasy);
        expect(source).toContain(`class="stat-roll" data-stat="${key}"`);
      }
      selectedEdition = "modern";
      expect(tokenLabel()).toBe("Turbo Tokens");
      selectedEdition = "fantasy";
      expect(tokenLabel()).toBe("Mana Tokens");
    }

    const character = readFileSync(new URL("../templates/actor-sheet.html", import.meta.url), "utf8");
    const controls = [...character.matchAll(
      /<input type="checkbox" name="system\.trackRestart\.([^"]+)" \{\{#if system\.trackRestart\.\1\}\}checked\{\{\/if\}\}[^>]*class="track-restart-checkbox" data-stat="\1"\/>\s*<span[^>]*>🔄 \{\{editionTrackRestartLabel\}\}<\/span>/g,
    )];
    expect(controls.map((match) => match[1])).toEqual(statLabels.map(([key]) => key));
    selectedEdition = "modern";
    expect(trackRestartLabel()).toBe("Track Restart");
    selectedEdition = "fantasy";
    expect(trackRestartLabel()).toBe("Reincarnation");
  });
});
