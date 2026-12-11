import { readFileSync } from "node:fs";
import { createContext, runInContext } from "node:vm";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { getInjuryAdjustedTokenInfo } from "../scripts/rules/injury-adjusted-token-cost.js";
import { getStatLabel, getTokenLabel, getTrackRestartLabel } from "../scripts/edition/edition-terminology.js";

// Load runtime handlers without executing Foundry lifecycle hooks.
function loadRuntime() {
  const hooks = new Map();
  const handlers = new Map();
  const document = {};
  const emptySelection = {
    each() {},
    off() { return this; },
    on(event, selector, handler) {
      handlers.set(`${event}:${selector}`, handler);
      return this;
    },
  };
  const context = createContext({
    Hooks: {
      once(name, handler) { hooks.set(name, handler); },
      on() {},
    },
    ActorSheet: class {
      activateListeners() {}
      getData() { return {}; }
    },
    ItemSheet: class {},
    document,
    $: () => emptySelection,
    MutationObserver: class { observe() {} },
    game: { actors: { contents: [] } },
    getInjuryAdjustedTokenInfo,
    getStatLabel,
    getTokenLabel,
    getTrackRestartLabel,
    getSelectedEdition: () => context.game.settings.get("never-stop-blowing-up", "edition"),
    nsbuNotifications: {
      info: (...args) => context.ui.notifications.info(...args),
      warn: (...args) => context.ui.notifications.warn(...args),
      error: (...args) => context.ui.notifications.error(...args),
    },
    ensureEditionSelected: async () => {},
    initializeGroupPackSorting: async () => {},
    installEditionReloadListener() {},
    startPartyStatusHud() {},
    console,
    setTimeout,
    clearTimeout,
  });
  const source = readFileSync(new URL("../scripts/nsbu.js", import.meta.url), "utf8");
  const runtimeSource = source.replace(
    /^import\s+\{[\s\S]*?\}\s+from\s+"[^"]+";\r?\n/gm,
    "",
  );
  runInContext(runtimeSource, context, { filename: "nsbu.js" });
  return {
    context,
    hooks,
    handlers,
  };
}

function loadActorSheet(sheetClass, edition) {
  const runtime = loadRuntime();
  const listeners = new Map();
  const selections = new Map();
  const selection = (selector) => {
    if (!selections.has(selector)) {
      selections.set(selector, {
        length: 0,
        on(event, handler) {
          listeners.set(`${selector}:${event}`, handler);
          return this;
        },
        addClass() { return this; },
        removeClass() { return this; },
        hasClass() { return false; },
        prop() { return this; },
      });
    }
    return selections.get(selector);
  };
  const html = {
    closest: (selector) => selection(selector),
    find: (selector) => selection(selector),
  };
  const actor = {
    id: "actor",
    name: "Hero",
    system: { turboTokens: 4, injuries: 2 },
    update: vi.fn().mockResolvedValue(undefined),
    items: { get: () => undefined },
  };

  runtime.context.game = {
    settings: { get: (namespace, key) => key === "edition" ? edition : false },
  };
  runtime.context.ui = { notifications: { info: vi.fn() } };
  runtime.context.Dialog = { confirm: vi.fn().mockResolvedValue(true) };

  const Sheet = runInContext(sheetClass, runtime.context);
  const sheet = new Sheet();
  sheet.actor = actor;
  sheet.render = vi.fn();
  sheet.activateListeners(html);

  return { runtime, actor, sheet, listeners };
}

describe("system setup", () => {
  it("registers sheets when compendiums expose their title without legacy metadata", async () => {
    const { context, hooks } = loadRuntime();
    const registerActorSheet = vi.fn();
    const registerItemSheet = vi.fn();
    const packs = new Map(
      ["abilities", "group-abilities", "modern-guides"].map((name) => [
        `never-stop-blowing-up.${name}`,
        { title: name, getDocuments: vi.fn().mockResolvedValue([]) },
      ]),
    );
    context.game = { packs, system: { packs: new Map() } };
    context.Actors = { registerSheet: registerActorSheet };
    context.Items = { registerSheet: registerItemSheet };

    await hooks.get("setup")();

    expect(registerActorSheet).toHaveBeenCalledTimes(2);
    expect(registerItemSheet).toHaveBeenCalledTimes(2);
  });
});

describe("roll button presentation", () => {
  it.each([
    [0, "Accept Roll (Total: 3)", "var(--nsbu-roll-accept)"],
    [1, "Add 1 Tokens (New Total: 4)", "var(--nsbu-roll-add)"],
    [5, "Add 5 Tokens → BLOW UP!", "var(--nsbu-roll-blow-up)"],
  ])("retains the roll action and uses an edition color for %i tokens", (tokens, label, background) => {
    const { context } = loadRuntime();
    const text = vi.fn();
    const css = vi.fn();
    const values = { "final-total": 3, "current-die": 8, "die-value": 3 };
    const button = {
      find: () => ({ text }),
      data: (key) => values[key],
      css,
    };
    context.updateCombinedButtonText({
      find: (selector) => selector === ".token-input" ? { val: () => tokens } : button,
    });
    expect(text).toHaveBeenCalledWith(label);
    expect(css).toHaveBeenCalledWith("background", background);
  });
});

describe("character injury status display", () => {
  it.each([
    [undefined, 0],
    [null, 0],
    [0, 0],
    [1, 1],
    [2, 2],
    [3, 3],
    ["0", 0],
    ["1", 1],
    ["2", 2],
    ["3", 3],
  ])("normalizes %s to display level %s without updating the actor", (injuries, expected) => {
    const { actor, sheet } = loadActorSheet("NSBUActorSheet", "fantasy");
    actor.system.injuries = injuries;
    const data = sheet.getData();

    expect(data.injuryStatusLevel).toBe(expected);
    expect(data.injuryStatusInvalid).toBe(false);
    expect(data.system.injuries).toBe(injuries);
    expect(actor.update).not.toHaveBeenCalled();
  });

  it.each(["", "severe", "4", -1, 4, 1.5, false])("flags and logs invalid injury value %s", (injuries) => {
    const { actor, sheet } = loadActorSheet("NSBUActorSheet", "modern");
    actor.system.injuries = injuries;
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      const data = sheet.getData();
      expect(data.injuryStatusLevel).toBeUndefined();
      expect(data.injuryStatusInvalid).toBe(true);
      expect(warn).toHaveBeenCalledWith("Invalid character injury value:", actor.id, injuries);
      expect(actor.update).not.toHaveBeenCalled();
    } finally {
      warn.mockRestore();
    }
  });
});

describe("injury-adjusted token cost", () => {
  it.each([
    [0, 5, 2, [0, 1, 2, 5, 5, true]],
    [1, 5, 2, [1, 1, 2, 5, 5, true]],
    [2, 5, 2, [2, 2, 4, 5, 2, true]],
    [3, 5, 3, [3, 2, 6, 5, 2, false]],
    [4, 4, 2, [4, 2, 4, 4, 2, true]],
    [-1, 2, 1, [-1, 1, 1, 2, 2, true]],
    ["2", "5", 2, ["2", 2, 4, 5, 2, true]],
    ["severe", 2, 1, ["severe", 1, 1, 2, 2, true]],
    [2, 1, 1, [2, 2, 2, 1, 0, false]],
    [2, 0, 0, [2, 2, 0, 0, 0, true]],
    [2, -1, 0, [2, 2, 0, -1, -1, false]],
    [2, 3.5, 1, [2, 2, 2, 3.5, 1, true]],
    [2, 5, -1, [2, 2, -2, 5, 2, true]],
    [2, 5, NaN, [2, 2, NaN, 5, 2, false]],
  ])("calculates injury %s, pool %s, request %s", (injuries, pool, requested, expected) => {
    const result = getInjuryAdjustedTokenInfo({ system: { injuries, turboTokens: pool } }, requested);

    expect({ ...result }).toStrictEqual({
      injuryLevel: expected[0],
      tokenRatio: expected[1],
      actualCost: expected[2],
      availableTokens: expected[3],
      maxAffordableTokens: expected[4],
      canAfford: expected[5],
    });
  });

  it("uses zero for a missing actor or nonnumeric pool", () => {
    expect({ ...getInjuryAdjustedTokenInfo(undefined, 1) }).toStrictEqual({
      injuryLevel: 0,
      tokenRatio: 1,
      actualCost: 1,
      availableTokens: 0,
      maxAffordableTokens: 0,
      canAfford: false,
    });
    expect({ ...getInjuryAdjustedTokenInfo({ system: { injuries: null, turboTokens: "not a number" } }, 0) })
      .toStrictEqual({
        injuryLevel: 0,
        tokenRatio: 1,
        actualCost: 0,
        availableTokens: 0,
        maxAffordableTokens: 0,
        canAfford: true,
      });
  });
});

describe("edition-aware actor sheet token messages", () => {
  it.each([
    ["NSBUActorSheet", "modern", "Turbo Tokens"],
    ["NSBUActorSheet", "fantasy", "Mana Tokens"],
    ["NSBUNPCSheet", "modern", "Turbo Tokens"],
    ["NSBUNPCSheet", "fantasy", "Mana Tokens"],
  ])("uses %s terminology in the %s edition", async (sheetClass, edition, tokenLabel) => {
    const { runtime, actor, listeners } = loadActorSheet(sheetClass, edition);
    const event = { preventDefault() {} };

    await listeners.get(".new-episode-btn:click")(event);

    expect(runtime.context.Dialog.confirm.mock.calls[0][0].content)
      .toContain(`<p>This will reset ${tokenLabel} and Tokens Spent to 0.</p>`);
    expect(actor.update).toHaveBeenCalledWith({
      "system.turboTokens": 0,
      "system.tokensSpentThisEpisode": 0,
    });
    expect(runtime.context.ui.notifications.info)
      .toHaveBeenCalledWith(`Hero started a new episode! ${tokenLabel} and episode spending reset.`);

    actor.update.mockClear();
    actor.system.injuries = 2;
    await listeners.get(".injury-increase:click")(event);

    expect(actor.update).toHaveBeenCalledWith({
      "system.injuries": 3,
      "system.turboTokens": 14,
    });
    expect(runtime.context.ui.notifications.info)
      .toHaveBeenLastCalledWith(`Adrenalized! Gained 10 ${tokenLabel}!`);
  });
});

describe("edition-aware Track Restart controls", () => {
  it.each([
    ["modern", "Track Restart"],
    ["fantasy", "Reincarnation"],
  ])("preserves state and uses %s terminology", async (edition, label) => {
    const { runtime, actor, sheet, listeners } = loadActorSheet("NSBUActorSheet", edition);
    const change = listeners.get(".track-restart-checkbox:change");

    await change({ currentTarget: { dataset: { stat: "drive" }, checked: true } });
    expect(actor.update).toHaveBeenLastCalledWith({
      "system.stats.drive": 4,
      "system.trackRestart.drive": true,
    });
    expect(runInContext('trackRestartStates.get("actor-drive")', runtime.context)).toBe(true);
    expect(runtime.context.ui.notifications.info).toHaveBeenLastCalledWith(
      `${label} activated for DRIVE! Stat reset to d4 and advantage enabled.`,
    );

    await change({ currentTarget: { dataset: { stat: "drive" }, checked: false } });
    expect(actor.update).toHaveBeenLastCalledWith({ "system.trackRestart.drive": false });
    expect(runInContext('trackRestartStates.has("actor-drive")', runtime.context)).toBe(false);
    expect(runtime.context.ui.notifications.info)
      .toHaveBeenLastCalledWith(`${label} disabled for DRIVE.`);
    expect(sheet.render).toHaveBeenCalledTimes(2);
  });
});

describe("combined roll token spending", () => {
  let runtime;
  let actor;
  let message;
  let warn;
  let input;
  let button;
  let details;
  let triggered;

  beforeEach(async () => {
    runtime = loadRuntime();
    actor = {
      id: "actor",
      isOwner: true,
      system: { injuries: 2, turboTokens: 5, tokensSpentThisEpisode: 3 },
      update: vi.fn().mockResolvedValue(undefined),
    };
    message = {
      content: "roll",
      user: { id: "original-user" },
      whisper: ["gm"],
      blind: true,
      update: vi.fn().mockResolvedValue(undefined),
    };
    warn = vi.fn();
    input = { value: "2" };
    button = {
      data: {
        "actor-id": "actor",
        "die-value": 2,
        "current-die": 6,
        "current-die-idx": 1,
        "cumulative-total": 2,
        "final-total": 2,
        stat: "weapons",
      },
      disabled: false,
      classes: new Set(),
    };
    details = [];
    triggered = undefined;

    class Selection {
      constructor(element = {}) { this.element = element; }
      each() {}
      off() { return this; }
      on(event, selector, handler) {
        runtime.handlers.set(`${event}:${selector}`, handler);
        return this;
      }
      data(key) { return this.element.data?.[key]; }
      prop(key, value) {
        if (value === undefined) return this.element[key];
        this.element[key] = value;
        return this;
      }
      hasClass(name) { return this.element.classes?.has(name) ?? false; }
      addClass(name) { this.element.classes?.add(name); return this; }
      removeClass(name) { this.element.classes?.delete(name); return this; }
      closest(selector) {
        if (selector === ".roll-controls") return new Selection({ kind: "controls" });
        if (selector === ".message") return new Selection({ data: { "message-id": "message" } });
        return new Selection();
      }
      find(selector) {
        if (selector === ".token-input") return new Selection(input);
        if (selector === ".combined-roll-btn") return new Selection(button);
        return new Selection({ selector });
      }
      val(value) {
        if (value === undefined) return this.element.value;
        this.element.value = value;
        return this;
      }
      html(value) {
        if (value === undefined) return "updated roll";
        if (this.element.selector === ".roll-details") details.push(value);
        return this;
      }
      append(value) { details.push(value); return this; }
      remove() { return this; }
      text() { return this; }
      css() { return this; }
      trigger() {
        const handler = runtime.handlers.get("click.nsbu-combined:.combined-roll-btn");
        triggered = handler.call(this.element, { preventDefault() {}, stopPropagation() {} });
        return this;
      }
    }

    runtime.context.$ = (element) => new Selection(element);
    runtime.context.game = {
      actors: { contents: [], get: () => actor },
      messages: { get: () => message },
      settings: { get: (scope, key) => key === "edition" ? "modern" : false },
    };
    runtime.context.ui = { notifications: { warn } };
    await runtime.hooks.get("ready")();
  });

  async function clickCombined() {
    const handler = runtime.handlers.get("click.nsbu-combined:.combined-roll-btn");
    await handler.call(button, { preventDefault() {}, stopPropagation() {} });
  }

  it("deducts the injury-adjusted cost and adds requested units to the roll", async () => {
    await clickCombined();

    expect(actor.update).toHaveBeenCalledOnce();
    expect(actor.update.mock.calls[0][0]).toMatchObject({
      "system.turboTokens": 1,
      "system.tokensSpentThisEpisode": 7,
    });
    expect(details).toContain("Rolling WEAPONS (d6): 2 + 2 tokens = 4");
    expect(message.update).toHaveBeenCalledOnce();
  });

  it.each([
    ["hot", "ALLURE"],
    ["tech", "MAGIC"],
  ])("uses the fantasy label for a %s roll card update", async (stat, label) => {
    runtime.context.game.settings.get = (scope, key) => key === "edition" ? "fantasy" : false;
    button.data.stat = stat;
    await clickCombined();

    expect(details).toContain(`Rolling ${label} (d6): 2 + 2 tokens = 4`);
    expect(actor.update).toHaveBeenCalledWith({
      "system.turboTokens": 1,
      "system.tokensSpentThisEpisode": 7,
    });
    expect(button.data.stat).toBe(stat);
  });

  it.each(["d20", "d100"])("uses fantasy labels when a token blow-up continues with %s", async (die) => {
    runtime.context.game.settings.get = (scope, key) => {
      if (key === "edition") return "fantasy";
      if (key === "d20BlowUpDie") return die;
      if (key === "rollMode") return "publicroll";
      return false;
    };
    runtime.context.game.user = { id: "user" };
    runtime.context.foundry = { utils: { randomID: () => "roll-id" } };
    runtime.context.CONFIG = { sounds: { dice: "dice" } };
    runtime.context.Roll = class {
      constructor() { this.total = 7; }
      async evaluate() { return this; }
    };
    runtime.context.ChatMessage = { getSpeaker: () => ({}), create: vi.fn() };
    button.data.stat = "hot";
    button.data["die-value"] = 19;
    button.data["current-die"] = 20;
    button.data["current-die-idx"] = 5;
    button.data["cumulative-total"] = 19;
    input.value = "1";

    await clickCombined();

    expect(details).toContain("Rolling ALLURE (d20): 19 + 1 tokens = 20");
    const card = runtime.context.ChatMessage.create.mock.calls[0][0];
    expect(card).toMatchObject({ user: "original-user", whisper: ["gm"], blind: true });
    expect(card.flavor).toBe(`ALLURE ${die.toUpperCase()} Continued Roll`);
    expect(card.content).toContain(`Rolling ALLURE (${die} continued): 7`);
    expect(card.content).toContain('<label>Mana Tokens (');
    expect(card.content).toContain('data-stat="hot"');
    expect(actor.update).toHaveBeenCalledOnce();
    expect(actor.update).toHaveBeenCalledWith({
      "system.turboTokens": 3,
      "system.tokensSpentThisEpisode": 5,
    });
  });

  it("preserves the original audience when a token blow-up advances to the next die", async () => {
    runtime.context.game.user = { id: "another-user" };
    runtime.context.foundry = { utils: { randomID: () => "roll-id" } };
    runtime.context.CONFIG = { sounds: { dice: "dice" } };
    runtime.context.Roll = class {
      constructor() { this.total = 3; }
      async evaluate() { return this; }
    };
    runtime.context.ChatMessage = { getSpeaker: () => ({}), create: vi.fn() };
    button.data["die-value"] = 5;
    input.value = "1";

    await clickCombined();

    expect(runtime.context.ChatMessage.create).toHaveBeenCalledOnce();
    expect(runtime.context.ChatMessage.create.mock.calls[0][0])
      .toMatchObject({ user: "original-user", whisper: ["gm"], blind: true });
  });

  it("does not spend tokens when a blow-up's source message is missing", async () => {
    const error = vi.fn();
    runtime.context.ui.notifications.error = error;
    runtime.context.game.messages.get = () => undefined;
    button.data["die-value"] = 5;
    input.value = "1";

    await clickCombined();

    expect(actor.update).not.toHaveBeenCalled();
    expect(button.disabled).toBe(false);
    expect(error).toHaveBeenCalledWith("Cannot continue this roll because its chat message was not found.");
  });

  it("rejects an unaffordable injured spend without changing actor or chat", async () => {
    actor.system.turboTokens = 3;
    await clickCombined();

    expect(actor.update).not.toHaveBeenCalled();
    expect(message.update).not.toHaveBeenCalled();
    expect(button.disabled).toBe(false);
    expect(button.classes.has("processing")).toBe(false);
    expect(warn).toHaveBeenCalledWith(
      "You don't have enough Turbo Tokens! Need 4, have 3 (2 tokens × 2 = 4 due to injury)",
    );
  });

  it("accepts zero tokens without changing the actor", async () => {
    input.value = "0";
    await clickCombined();

    expect(actor.update).not.toHaveBeenCalled();
    expect(message.update).toHaveBeenCalledOnce();
  });

  it("allows the raw auto-blow-up check but rejects the injury-adjusted cost", async () => {
    actor.system.turboTokens = 1;
    button.data["die-value"] = 5;
    const handler = runtime.handlers.get("click.nsbu-auto-blowup:.auto-blowup-btn");
    await handler.call(button, { preventDefault() {}, stopPropagation() {} });
    await triggered;

    expect(input.value).toBe(1);
    expect(actor.update).not.toHaveBeenCalled();
    expect(message.update).not.toHaveBeenCalled();
    expect(warn).toHaveBeenCalledWith(
      "You don't have enough Turbo Tokens! Need 2, have 1 (1 tokens × 2 = 2 due to injury)",
    );
  });

  it("uses the Fantasy resource label in unaffordable spend notifications", async () => {
    actor.system.turboTokens = 3;
    runtime.context.game.settings.get = (scope, key) => key === "edition" ? "fantasy" : false;
    await clickCombined();

    expect(actor.update).not.toHaveBeenCalled();
    expect(warn).toHaveBeenCalledWith(
      "You don't have enough Mana Tokens! Need 4, have 3 (2 tokens × 2 = 4 due to injury)",
    );
  });

  it("does not spend tokens when the user does not own the actor", async () => {
    actor.isOwner = false;
    await clickCombined();

    expect(actor.update).not.toHaveBeenCalled();
    expect(message.update).not.toHaveBeenCalled();
    expect(warn).toHaveBeenCalledWith("You don't have permission to control this character's rolls.");
  });
});

describe("edition-aware roll presentation", () => {
  function prepareRoll(edition, values = [2], continuation = "d100") {
    const runtime = loadRuntime();
    const messages = [];
    runtime.context.game = {
      user: { id: "user" },
      settings: {
        get: (scope, key) => {
          if (key === "edition") return edition;
          if (key === "d20BlowUpDie") return continuation;
          if (key === "rollMode") return "blindroll";
          return undefined;
        },
      },
    };
    runtime.context.foundry = { utils: { randomID: () => "roll-id" } };
    runtime.context.CONFIG = { sounds: { dice: "dice" } };
    runtime.context.Roll = class {
      constructor(formula) {
        this.formula = formula;
        this.total = values.shift();
      }
      async evaluate() { return this; }
    };
    runtime.context.ChatMessage = {
      getSpeaker: () => ({}),
      applyRollMode: vi.fn((data, mode) => {
        data.whisper = ["gm"];
        data.blind = mode === "blindroll";
      }),
      create: async (data) => { messages.push(data); },
    };
    const actor = {
      id: "actor",
      name: "Hero",
      system: { turboTokens: 2 },
      update: vi.fn(),
    };
    return { runtime, actor, messages };
  }

  it.each([
    ["modern", "hot", "HOT"],
    ["modern", "tech", "TECH"],
    ["fantasy", "hot", "ALLURE"],
    ["fantasy", "tech", "MAGIC"],
  ])("displays %s %s on a normal roll card", async (edition, stat, label) => {
    const { runtime, actor, messages } = prepareRoll(edition);
    await runtime.context.createInteractiveDiceRoll(actor, stat, 6, 0, "sequence");

    expect(messages).toHaveLength(1);
    expect(messages[0]).toMatchObject({ user: "user", whisper: ["gm"], blind: true });
    expect(messages[0].flavor).toBe(`${label} Roll`);
    expect(messages[0].content).toContain(`Rolling ${label} (d6): 2`);
    expect(messages[0].content).toContain(
      `<label>${edition === "modern" ? "Turbo Tokens" : "Mana Tokens"} (`,
    );
    expect(messages[0].content).toContain(`data-stat="${stat}"`);
    expect(actor.update).not.toHaveBeenCalled();
  });

  it.each([
    ["modern", 2, true],
    ["modern", 4, false],
    ["fantasy", 2, true],
    ["fantasy", 4, false],
  ])("keeps the %s auto-blow-up control state with %i tokens", async (edition, tokens, disabled) => {
    const { runtime, actor, messages } = prepareRoll(edition);
    actor.system.turboTokens = tokens;
    await runtime.context.createInteractiveDiceRoll(actor, "hot", 6, 0, "sequence");

    const autoButton = messages[0].content.match(/<button type="button" class="auto-blowup-btn"[\s\S]*?>/)[0];
    expect(/\sdisabled\s/.test(autoButton)).toBe(disabled);
    expect(autoButton).toContain(disabled
      ? "var(--nsbu-roll-inline-disabled-surface)"
      : "var(--nsbu-roll-control-surface)");
  });

  it.each(["d20", "d100"])("uses the fantasy label for natural blow-up and continued %s cards", async (die) => {
    const { runtime, actor, messages } = prepareRoll("fantasy", [20, 7], die);
    await runtime.context.createInteractiveDiceRoll(actor, "tech", 20, 0, "sequence");

    expect(messages).toHaveLength(2);
    expect(runtime.context.ChatMessage.applyRollMode).toHaveBeenCalledOnce();
    expect(messages).toEqual(messages.map((message) =>
      expect.objectContaining({ user: "user", whisper: ["gm"], blind: true })));
    expect(messages[0].flavor).toBe("MAGIC Natural Blow-up!");
    expect(messages[0].rolls).toHaveLength(1);
    expect(messages[0].rolls[0].total).toBe(20);
    expect(messages[0].content).toContain("Rolling MAGIC (d20): 20");
    expect(messages[0].content).toContain("MAGIC upgraded to d20!");
    expect(messages[1].flavor).toBe(`MAGIC ${die.toUpperCase()} Continued Roll`);
    expect(messages[1].content).toContain(`Rolling MAGIC (${die} continued): 7`);
    expect(messages[1].content).toContain('<label>Mana Tokens (');
    expect(messages[1].content).toContain('data-stat="tech"');
    expect(actor.update).not.toHaveBeenCalled();
  });

  it("keeps the original visibility across recursive natural blow-ups", async () => {
    const { runtime, actor, messages } = prepareRoll("modern", [6, 2]);
    const originalEvaluate = runtime.context.Roll.prototype.evaluate;
    const originalGet = runtime.context.game.settings.get;
    runtime.context.Roll.prototype.evaluate = async function() {
      runtime.context.game.settings.get = (scope, key) =>
        key === "rollMode" ? "publicroll" : originalGet(scope, key);
      return originalEvaluate.call(this);
    };

    await runtime.context.createInteractiveDiceRoll(actor, "weapons", 6, 0, "sequence");

    expect(messages).toHaveLength(2);
    for (const message of messages) {
      expect(message).toMatchObject({ user: "user", whisper: ["gm"], blind: true });
    }
  });

  it.each([
    ["modern", "hot", "HOT"],
    ["fantasy", "hot", "ALLURE"],
    ["fantasy", "tech", "MAGIC"],
  ])("uses %s %s in the previous-roll dialog", async (edition, stat, label) => {
    const { runtime, actor } = prepareRoll(edition);
    runtime.context.Dialog = { confirm: vi.fn().mockResolvedValue(false) };
    runtime.context.ui = { notifications: { warn: vi.fn() } };
    runInContext(`activeRollSequences.set("actor-${stat}", "previous")`, runtime.context);

    await runtime.context.createInteractiveDiceRoll(actor, stat, 6);

    expect(runtime.context.Dialog.confirm.mock.calls[0][0].content)
      .toContain(`<strong>${label}</strong>`);
    expect(runtime.context.ui.notifications.warn)
      .toHaveBeenCalledWith(`Previous ${stat.toUpperCase()} roll is still active. Please complete it before rolling again.`);
  });
});
