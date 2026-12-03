import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";

function selection(elements) {
  return {
    length: elements.length,
    attr(name, value) {
      elements.forEach((element) => { element[name] = value; });
      return this;
    },
    removeAttr(name) {
      elements.forEach((element) => { delete element[name]; });
      return this;
    },
  };
}

async function initializeRuntime(edition) {
  const hooks = new Map();
  const once = new Map();
  const setting = { edition };
  vi.stubGlobal("Hooks", {
    once: (name, callback) => once.set(name, callback),
    on(name, callback) {
      if (!hooks.has(name)) hooks.set(name, []);
      hooks.get(name).push(callback);
    },
  });
  vi.stubGlobal("game", {
    settings: {
      register: vi.fn(),
      get: (_system, key) => key === "edition" ? setting.edition : undefined,
    },
    system: { id: "never-stop-blowing-up", title: "NSBU", packs: [] },
    packs: new Map(),
  });
  vi.stubGlobal("ActorSheet", class {});
  vi.stubGlobal("ItemSheet", class {});
  vi.stubGlobal("Handlebars", { registerHelper: vi.fn() });
  vi.stubGlobal("document", {});
  const documentSelection = { off: () => documentSelection, on: () => documentSelection };
  vi.stubGlobal("$", () => documentSelection);
  vi.spyOn(console, "log").mockImplementation(() => {});

  vi.resetModules();
  await import("../scripts/nsbu.js");
  once.get("init")();
  return { hooks, setting };
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("edition styling infrastructure", () => {
  it.each(["modern", "fantasy"])("marks each NSBU sheet with the saved %s edition", async (edition) => {
    const { hooks } = await initializeRuntime(edition);
    for (const name of ["NSBUActorSheet", "NSBUNPCSheet", "NSBUItemSheet", "NSBUGroupAbilitySheet"]) {
      const sheet = {};
      expect(hooks.get(`render${name}`)).toHaveLength(1);
      hooks.get(`render${name}`)[0]({}, selection([sheet]));
      expect(sheet["data-nsbu-edition"]).toBe(edition);
    }
    expect(hooks.has("renderActorSheet")).toBe(false);
    expect(hooks.has("renderItemSheet")).toBe(false);
  });

  it.each(["modern", "fantasy"])("marks rendered roll cards in %s without changing chat content", async (edition) => {
    const { hooks, setting } = await initializeRuntime(edition);
    const stylingHook = hooks.get("renderChatMessage").at(-1);
    const cards = [{}, {}];
    const message = { update: vi.fn() };
    const html = {
      find: vi.fn((selector) => {
        expect(selector).toBe(".nsbu-roll-result");
        return selection(cards);
      }),
    };

    stylingHook(message, html);
    expect(cards.map((card) => card["data-nsbu-edition"])).toEqual([edition, edition]);
    expect(message.update).not.toHaveBeenCalled();

    const unrelatedMessage = { update: vi.fn() };
    stylingHook(unrelatedMessage, { find: () => selection([]) });
    expect(unrelatedMessage.update).not.toHaveBeenCalled();

    setting.edition = "";
    stylingHook(message, html);
    expect(cards).toEqual([{}, {}]);
    setting.edition = "unknown";
    const sheet = { "data-nsbu-edition": "modern" };
    hooks.get("renderNSBUActorSheet")[0]({}, selection([sheet]));
    expect(sheet).toEqual({});
  });

  it.each(["modern", "fantasy"])("marks only NSBU dialogs in %s", async (edition) => {
    const { hooks } = await initializeRuntime(edition);
    const renderDialog = hooks.get("renderDialog")[0];
    const owned = {};
    const unrelated = {};
    renderDialog({ options: { classes: ["dialog", "nsbu-dialog"] } }, selection([owned]));
    renderDialog({ options: { classes: ["dialog"] } }, selection([unrelated]));
    expect(owned["data-nsbu-edition"]).toBe(edition);
    expect(unrelated).toEqual({});
  });

  it.each(["modern", "fantasy"])("marks immediate and queued NSBU notifications in %s", async (edition) => {
    const { hooks } = await initializeRuntime(edition);
    let onMutation;
    vi.stubGlobal("MutationObserver", class {
      constructor(callback) { onMutation = callback; }
      observe() {}
      disconnect() {}
    });
    const elements = new Map();
    const container = { querySelector: (selector) => elements.get(selector) };
    const notification = () => ({
      attributes: {},
      setAttribute(name, value) { this.attributes[name] = value; },
      classList: { add: vi.fn() },
    });
    const immediate = notification();
    const queued = notification();
    const unrelated = notification();
    elements.set('[data-id="1"]', immediate);
    elements.set('[data-id="3"]', unrelated);
    const notifications = {
      element: [container],
      queue: [{ id: 2 }],
      info: vi.fn(() => 1),
      warn: vi.fn(() => 2),
    };
    vi.stubGlobal("ui", { notifications });
    const { nsbuNotifications } = await import("../scripts/edition/edition-styling.js");
    hooks.get("renderNotifications")[0]({}, [container]);

    expect(nsbuNotifications.info("Ready")).toBe(1);
    expect(nsbuNotifications.warn("Warning")).toBe(2);
    expect(notifications.info).toHaveBeenCalledWith("Ready");
    expect(notifications.warn).toHaveBeenCalledWith("Warning");
    expect(immediate.attributes["data-nsbu-edition"]).toBe(edition);
    expect(immediate.classList.add).toHaveBeenCalledWith("nsbu-notification");
    expect(queued.attributes).toEqual({});
    notifications.queue = [];
    elements.set('[data-id="2"]', queued);
    onMutation();
    expect(queued.attributes["data-nsbu-edition"]).toBe(edition);
    expect(unrelated.attributes).toEqual({});
    expect(unrelated.classList.add).not.toHaveBeenCalled();
  });

  it("leaves notifications unmarked when no edition is selected", async () => {
    await initializeRuntime("");
    const element = { setAttribute: vi.fn(), classList: { add: vi.fn() } };
    const notifications = {
      element: [{ querySelector: () => element }],
      queue: [],
      error: vi.fn(() => 1),
    };
    vi.stubGlobal("ui", { notifications });
    const { nsbuNotifications } = await import("../scripts/edition/edition-styling.js");
    expect(nsbuNotifications.error("Failure")).toBe(1);
    expect(notifications.error).toHaveBeenCalledWith("Failure");
    expect(element.setAttribute).not.toHaveBeenCalled();
  });

  it("defines the required variables for each edition", () => {
    const css = readFileSync(new URL("../styles/styles.css", import.meta.url), "utf8");
    const variables = [
      "--nsbu-surface",
      "--nsbu-panel",
      "--nsbu-text",
      "--nsbu-text-muted",
      "--nsbu-border",
      "--nsbu-accent",
      "--nsbu-focus",
    ];
    for (const edition of ["modern", "fantasy"]) {
      const block = css.match(new RegExp(`\\[data-nsbu-edition="${edition}"\\]\\s*\\{([^}]*)\\}`));
      expect(block).not.toBeNull();
      const declarations = [...block[1].matchAll(/^\s*([^:\s]+)\s*:\s*[^;]+;/gm)]
        .map((match) => match[1]);
      expect(declarations).toEqual(expect.arrayContaining(variables));
    }
  });

  it("bundles the fonts referenced by both edition typography roles", () => {
    const css = readFileSync(new URL("../styles/styles.css", import.meta.url), "utf8");
    const fonts = [
      ["NSBU Oswald", "Oswald"],
      ["NSBU Alegreya", "Alegreya"],
      ["NSBU Source Sans", "SourceSans3"],
    ];
    for (const [family, file] of fonts) {
      expect(css).toContain(`font-family: "${family}"`);
      expect(css).toContain(`url("../assets/fonts/${file}.ttf")`);
      const font = readFileSync(new URL(`../assets/fonts/${file}.ttf`, import.meta.url));
      expect(font.readUInt32BE(0)).toBe(0x00010000);
      expect(readFileSync(new URL(`../assets/fonts/OFL-${file}.txt`, import.meta.url), "utf8"))
        .toContain("SIL OPEN FONT LICENSE");
    }

    for (const [edition, display] of [["modern", "NSBU Oswald"], ["fantasy", "NSBU Alegreya"]]) {
      const block = css.match(new RegExp(`\\[data-nsbu-edition="${edition}"\\]\\s*\\{([^}]*)\\}`))[1];
      expect(block).toContain(`--nsbu-font-display: "${display}"`);
      expect(block).toContain('--nsbu-font-body: "NSBU Source Sans"');
    }
  });

  it("renders the group ability form as the first template node", () => {
    const template = readFileSync(new URL("../templates/group-ability-sheet.html", import.meta.url), "utf8");
    expect(template.trimStart()).toMatch(/^<form\b/);
  });

  it("bundles textures only in Fantasy sheet rules", () => {
    const css = readFileSync(new URL("../styles/styles.css", import.meta.url), "utf8");
    const rules = [...css.matchAll(/([^{}]+)\{([^{}]*url\("\.\.\/assets\/editions\/fantasy\/textures\/[^"]+"[^{}]*)\}/g)];
    expect(rules).toHaveLength(3);
    for (const [, selector, declarations] of rules) {
      expect(selector).toContain('[data-nsbu-edition="fantasy"]');
      expect(selector).toMatch(/\.sheet\b|\.actor-sheet\b|\.item-sheet\b/);
      const path = declarations.match(/url\("(\.\.\/assets\/editions\/fantasy\/textures\/[^"]+)"\)/)[1];
      expect(readFileSync(new URL(path, new URL("../styles/styles.css", import.meta.url)), "utf8")).toContain("<svg");
    }
  });
});
