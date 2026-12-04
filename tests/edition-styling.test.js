import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";

function selection(elements) {
  return {
    length: elements.length,
    jquery: "test",
    attr(name, value) {
      elements.forEach((element) => { element[name] = value; });
      return this;
    },
    removeAttr(name) {
      elements.forEach((element) => { delete element[name]; });
      return this;
    },
    find(selector) {
      expect(selector).toBe("img.dice-icon");
      return selection(elements.flatMap((element) => element.diceImages ?? []));
    },
    each(callback) {
      elements.forEach((element, index) => callback(index, element));
      return this;
    },
  };
}

function diceImage(src) {
  const attributes = { src, alt: "die" };
  let onError;
  return {
    attributes,
    getAttribute: (name) => attributes[name],
    setAttribute: (name, value) => { attributes[name] = value; },
    addEventListener: (event, callback) => { if (event === "error") onError = callback; },
    fail: () => onError(),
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

  it.each(["NSBUActorSheet", "NSBUNPCSheet"])("uses Fantasy dice on %s and falls back on load failure", async (sheetName) => {
    const { hooks } = await initializeRuntime("fantasy");
    const images = [4, 6, 8, 10, 12, 20, 4].map((sides) =>
      diceImage(`systems/never-stop-blowing-up/assets/dice/d${sides}.png`));
    const unrelated = diceImage("other-image.png");
    hooks.get(`render${sheetName}`)[0]({}, selection([{ diceImages: [...images, unrelated] }]));

    for (const [index, sides] of [4, 6, 8, 10, 12, 20, 4].entries()) {
      expect(images[index].attributes).toEqual({
        src: `systems/never-stop-blowing-up/assets/editions/fantasy/dice/d${sides}.png`,
        alt: "die",
      });
    }
    expect(unrelated.attributes.src).toBe("other-image.png");
    const warning = vi.spyOn(console, "warn").mockImplementation(() => {});
    images[0].fail();
    expect(images[0].attributes.src).toBe("systems/never-stop-blowing-up/assets/dice/d4.png");
    expect(warning).toHaveBeenCalledOnce();
  });

  it("keeps Modern dice and Fantasy dice dimensions unchanged", async () => {
    const { hooks } = await initializeRuntime("modern");
    const image = diceImage("systems/never-stop-blowing-up/assets/dice/d4.png");
    hooks.get("renderNSBUActorSheet")[0]({}, selection([{ diceImages: [image] }]));
    expect(image.attributes.src).toBe("systems/never-stop-blowing-up/assets/dice/d4.png");

    for (const sides of [4, 6, 8, 10, 12, 20]) {
      const original = readFileSync(new URL(`../assets/dice/d${sides}.png`, import.meta.url));
      const fantasy = readFileSync(new URL(`../assets/editions/fantasy/dice/d${sides}.png`, import.meta.url));
      expect(fantasy.subarray(0, 8)).toEqual(original.subarray(0, 8));
      expect(fantasy.subarray(16, 24)).toEqual(original.subarray(16, 24));
    }
  });

  it.each(["modern", "fantasy"])("marks only system journal entries and pages in %s", async (edition) => {
    const { hooks, setting } = await initializeRuntime(edition);
    const renderJournal = hooks.get("renderJournalSheet")[0];
    const renderPage = hooks.get("renderJournalPageSheet")[0];
    for (const pack of [
      "modern-guides",
      "fantasy-guides",
      "rules-reference",
      "system-guide",
      "fantasy-rules-reference",
      "fantasy-system-guide",
    ]) {
      const journal = {
        documentName: "JournalEntry",
        pack: `never-stop-blowing-up.${pack}`,
        update: vi.fn(),
      };
      for (const [hook, document] of [
        [renderJournal, journal],
        [renderPage, { documentName: "JournalEntryPage", parent: journal }],
      ]) {
        const element = {};
        const inner = {};
        hook({ document, element: selection([element]) }, selection([inner]));
        expect(element).toEqual({ "data-nsbu-journal": "", "data-nsbu-edition": edition });
        expect(inner).toEqual({});
      }
      expect(journal.update).not.toHaveBeenCalled();
    }

    for (const journal of [
      { documentName: "JournalEntry", _stats: { compendiumSource: "Compendium.never-stop-blowing-up.fantasy-guides.JournalEntry.abc" } },
      { documentName: "JournalEntry", _stats: { compendiumSource: "Compendium.never-stop-blowing-up.fantasy-system-guide.JournalEntry.abc" } },
      { documentName: "JournalEntry", flags: { core: { sourceId: "Compendium.never-stop-blowing-up.rules-reference.abc" } } },
    ]) {
      const element = {};
      renderPage({ document: { documentName: "JournalEntryPage", parent: journal }, element: selection([element]) });
      expect(element["data-nsbu-edition"]).toBe(edition);
    }

    for (const document of [
      { documentName: "JournalEntry", name: "Never Stop Blowing Up - Fantasy System Guide" },
      { documentName: "JournalEntry", pack: "other-module.fantasy-system-guide" },
      { documentName: "JournalEntry", _stats: { compendiumSource: "Compendium.other-system.fantasy-system-guide.JournalEntry.abc" } },
      { documentName: "JournalEntry", pack: "never-stop-blowing-up.fantasy-system-guide-extra" },
      { documentName: "Item", pack: "never-stop-blowing-up.fantasy-system-guide" },
      { documentName: "JournalEntryPage", parent: null },
    ]) {
      const element = {};
      renderJournal({ document, element: selection([element]) });
      expect(element).toEqual({});
    }

    setting.edition = "";
    const unselected = {};
    renderJournal({ document: { documentName: "JournalEntry", pack: "never-stop-blowing-up.system-guide" }, element: selection([unselected]) });
    expect(unselected).toEqual({ "data-nsbu-journal": "" });
  });

  it.each(["JournalEntrySheet", "JournalEntryPageSheet"])("marks V13 %s elements only for system journals", async (sheet) => {
    const { hooks } = await initializeRuntime("fantasy");
    const render = hooks.get(`render${sheet}`)[0];
    const journal = { documentName: "JournalEntry", pack: "never-stop-blowing-up.fantasy-guides" };
    const document = sheet === "JournalEntrySheet"
      ? journal
      : { documentName: "JournalEntryPage", parent: journal };
    const element = {};
    const unrelated = {};
    vi.stubGlobal("$", (value) => selection([value]));

    render({ document, element });
    render({ document: { documentName: "JournalEntry", pack: "other.journal" }, element: unrelated });

    expect(element).toEqual({ "data-nsbu-journal": "", "data-nsbu-edition": "fantasy" });
    expect(unrelated).toEqual({});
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

  it("marks immediate and queued V13 notifications without styling unrelated notifications", async () => {
    await initializeRuntime("fantasy");
    let onMutation;
    vi.stubGlobal("MutationObserver", class {
      constructor(callback) { onMutation = callback; }
      observe() {}
      disconnect() {}
    });
    const elements = new Map();
    const container = { querySelector: (selector) => elements.get(selector) };
    vi.stubGlobal("document", { getElementById: () => container });
    const makeElement = () => ({
      attributes: {},
      setAttribute(name, value) { this.attributes[name] = value; },
      classList: { add: vi.fn() },
    });
    const immediate = makeElement();
    const queued = makeElement();
    const unrelated = makeElement();
    elements.set('[data-id="1"]', immediate);
    elements.set('[data-id="3"]', unrelated);
    const queuedResult = { id: 2 };
    vi.stubGlobal("ui", { notifications: {
      info: vi.fn(() => ({ id: 1 })),
      warn: vi.fn(() => queuedResult),
      has: vi.fn((id) => id === 2),
    } });
    const { nsbuNotifications } = await import("../scripts/edition/edition-styling.js");
    nsbuNotifications.info("Ready");
    expect(nsbuNotifications.warn("Warning")).toBe(queuedResult);
    expect(immediate.attributes["data-nsbu-edition"]).toBe("fantasy");
    expect(queued.attributes).toEqual({});
    elements.set('[data-id="2"]', queued);
    onMutation();
    expect(queued.attributes["data-nsbu-edition"]).toBe("fantasy");
    expect(unrelated.attributes).toEqual({});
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

  it.each(["actor", "npc"])("does not repeat the suite in %s sheet group entries", (sheet) => {
    const template = readFileSync(new URL(`../templates/${sheet}-sheet.html`, import.meta.url), "utf8");
    const entry = template.match(/<div class="group-ability-entry"[\s\S]*?<button type="button" class="remove-ability"/)?.[0];
    expect(entry).toBeDefined();
    expect(entry).not.toContain("{{item.system.groupSuite}}");
    expect(entry).toContain("{{item.system.description}}");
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
