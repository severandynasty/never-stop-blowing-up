import { afterEach, describe, expect, it, vi } from "vitest";

class Element {
  constructor(tag) {
    this.tag = tag;
    this.children = [];
    this.attributes = {};
    this.style = { setProperty: (key, value) => { this.style[key] = value; } };
  }

  set textContent(value) {
    this.text = String(value);
    this.children = [];
  }

  get textContent() {
    return (this.text ?? "") + this.children.map((child) => child.textContent).join("");
  }

  append(...children) {
    for (const child of children) {
      child.parent = this;
      this.children.push(child);
    }
  }

  replaceChildren(...children) {
    this.children = [];
    this.append(...children);
  }

  setAttribute(name, value) {
    this.attributes[name] = value;
  }

  getBoundingClientRect() {
    return { width: 320, height: 272 };
  }

  querySelector(selector) {
    const className = selector.slice(1);
    for (const child of this.children) {
      if (child.className?.split(" ").includes(className)) return child;
      const found = child.querySelector?.(selector);
      if (found) return found;
    }
    return null;
  }

  remove() {
    this.parent.children = this.parent.children.filter((child) => child !== this);
  }
}

async function setup({ edition = "modern", isGM = false } = {}) {
  vi.resetModules();
  const hooks = new Map();
  const sockets = new Map();
  const configs = new Map();
  const body = new Element("body");
  const actor = (id, name, tokens, injuries) => ({
    id, name, type: "character", system: { turboTokens: tokens, injuries, secret: "private" },
    testUserPermission: vi.fn(() => false),
    update: vi.fn(),
  });
  const first = actor("first", "<Hero>", 5, 2);
  const second = actor("second", "Second", 3, 0);
  const actors = new Map([[first.id, first], [second.id, second]]);
  const serverActors = new Map(actors);
  const users = [
    { id: "gm", isGM: true, character: first },
    { id: "one", name: "One", character: first },
    { id: "two", name: "Two", character: second, active: false },
  ];
  users.activeGM = users[0];
  const settings = {
    edition,
    showPartyStatusHud: true,
    partyStatusSnapshot: isGM ? [] : [
      { actorId: "first", displayName: "<Hero>", tokenCount: 5, injuryCount: 2 },
      { actorId: "second", displayName: "Second", tokenCount: 3, injuryCount: 0 },
    ],
  };
  let serverSnapshot = structuredClone(settings.partyStatusSnapshot);
  const controls = {
    sidebar: { getBoundingClientRect: () => ({ left: 1600, width: 320 }) },
    navigation: { getBoundingClientRect: () => ({ left: 0, right: 1500, bottom: 60, height: 40 }) },
  };
  vi.stubGlobal("document", {
    body,
    createElement: (tag) => new Element(tag),
    createTextNode: (text) => { const node = new Element("text"); node.textContent = text; return node; },
    getElementById: (id) => controls[id],
  });
  vi.stubGlobal("window", { innerWidth: 1920, innerHeight: 1080, addEventListener: vi.fn(), removeEventListener: vi.fn() });
  vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} });
  vi.stubGlobal("Hooks", { on: (name, fn) => hooks.set(name, fn) });
  vi.stubGlobal("ui", { notifications: { error: vi.fn() } });
  vi.stubGlobal("CONFIG", {
    User: { documentClass: { database: { get: vi.fn(async () => users) } } },
    Actor: { documentClass: { database: { get: vi.fn(async (_class, operation) => {
      const actor = serverActors.get(operation.query._id);
      return actor ? [actor] : [];
    }) } } },
    Setting: { documentClass: { database: { get: vi.fn(async () => [{ value: serverSnapshot }]) } } },
  });
  vi.stubGlobal("game", {
    user: isGM ? users[0] : users[1], users, actors: isGM ? actors : new Map(),
    settings: {
      get: (_system, key) => settings[key],
      register: (_system, key, config) => { configs.set(key, config); },
      set: vi.fn(async (_system, key, value) => {
        settings[key] = structuredClone(value);
        serverSnapshot = structuredClone(value);
        configs.get(key).onChange(settings[key]);
      }),
    },
    socket: { connected: true, on: (event, fn) => sockets.set(event, fn) },
  });
  const hud = await import("../scripts/party-status-hud.js");
  hud.registerPartyStatusHud();
  hud.startPartyStatusHud();
  if (isGM) await vi.waitFor(() => expect(settings.partyStatusSnapshot).toHaveLength(2));
  return {
    body, hooks, sockets, settings, configs, users, actors, serverActors, first, second, controls,
    panel: () => body.children[0],
    rows: () => body.children[0].querySelector(".nsbu-party-status__list").children,
    receiveSnapshot(snapshot) {
      serverSnapshot = snapshot;
      settings.partyStatusSnapshot = snapshot;
      configs.get("partyStatusSnapshot").onChange(snapshot);
    },
    setServerSnapshot(value) { serverSnapshot = value; },
  };
}

afterEach(async () => {
  await new Promise((resolve) => setTimeout(resolve, 0));
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("party status HUD", () => {
  it.each([
    ["modern", false, "Turbo", "Turbo Tokens"],
    ["fantasy", false, "Mana", "Mana Tokens"],
    ["modern", true, "Turbo", "Turbo Tokens"],
    ["fantasy", true, "Mana", "Mana Tokens"],
  ])("shows the shared snapshot for %s edition and GM=%s", async (edition, isGM, shortLabel, label) => {
    const state = await setup({ edition, isGM });
    expect(state.panel().attributes["data-nsbu-edition"]).toBe(edition);
    expect(state.panel().children[0].children[1].textContent).toBe(shortLabel);
    expect(state.panel().children[0].children[1].attributes["aria-label"]).toBe(label);
    expect(state.rows().map((row) => row.children.map((cell) => cell.textContent))).toEqual([
      ["<Hero>", "5", "2"], ["Second", "3", "0"],
    ]);
    expect(state.first.testUserPermission).not.toHaveBeenCalled();
    expect(state.first.update).not.toHaveBeenCalled();
    expect(state.configs.get("partyStatusSnapshot")).toMatchObject({ scope: "world", config: false });
  });

  it("publishes only public fields for assigned characters and updates counts and names", async () => {
    const state = await setup({ isGM: true });
    expect(state.settings.partyStatusSnapshot).toEqual([
      { actorId: "first", displayName: "<Hero>", tokenCount: 5, injuryCount: 2 },
      { actorId: "second", displayName: "Second", tokenCount: 3, injuryCount: 0 },
    ]);
    state.first.name = "Renamed";
    state.first.system.turboTokens = 15;
    state.first.system.injuries = 3;
    state.hooks.get("updateActor")(state.first);
    await vi.waitFor(() => expect(state.rows()[0].children.map((cell) => cell.textContent))
      .toEqual(["Renamed", "15", "3"]));
    state.first.system.turboTokens = 11;
    state.hooks.get("updateActor")(state.first);
    await vi.waitFor(() => expect(state.rows()[0].children[1].textContent).toBe("11"));
    state.first.system.turboTokens = { secret: "private" };
    state.hooks.get("updateActor")(state.first);
    await vi.waitFor(() => expect(state.settings.partyStatusSnapshot[0].tokenCount).toBeNull());
  });

  it("renders other clients' snapshot updates without access to their actors", async () => {
    const state = await setup();
    expect(game.actors.size).toBe(0);
    state.receiveSnapshot([{ actorId: "first", displayName: "Updated", tokenCount: 8, injuryCount: 4 }]);
    expect(state.rows()[0].children.map((cell) => cell.textContent)).toEqual(["Updated", "8", "4"]);
    expect(game.settings.set).not.toHaveBeenCalled();
  });

  it.each(["modern", "fantasy"])("shows unset character counts as zero in %s", async (edition) => {
    const state = await setup({ edition, isGM: true });
    state.first.system.turboTokens = null;
    delete state.first.system.injuries;
    state.hooks.get("updateActor")(state.first);
    await vi.waitFor(() => expect(state.rows()[0].children.map((cell) => cell.textContent))
      .toEqual(["<Hero>", "0", "0"]));
    expect(state.settings.partyStatusSnapshot[0]).toMatchObject({ tokenCount: 0, injuryCount: 0 });
    expect(state.first.system.turboTokens).toBeNull();
    expect(state.first.system.injuries).toBeUndefined();
  });

  it("keeps unavailable characters and invalid counts unavailable", async () => {
    const state = await setup({ isGM: true });
    state.serverActors.delete("second");
    state.first.system.injuries = "invalid";
    state.hooks.get("updateActor")(state.first);
    await vi.waitFor(() => expect(state.rows()[1].children.map((cell) => cell.textContent))
      .toEqual(["Character unavailable", "N/A", "N/A"]));
    expect(state.rows()[0].children[2].textContent).toBe("N/A");
  });

  it("publishes reassignments and deduplicates shared characters", async () => {
    const state = await setup({ isGM: true });
    state.users[1].character = state.second;
    state.hooks.get("updateUser")();
    await vi.waitFor(() => expect(state.settings.partyStatusSnapshot.map((entry) => entry.actorId))
      .toEqual(["second"]));
    state.users[2].character = null;
    state.hooks.get("updateUser")();
    expect(state.rows().at(-1).children[0].textContent).toBe("Two: no character assigned");
  });

  it("only lets the first active GM publish, even with their HUD hidden", async () => {
    const state = await setup({ isGM: true });
    state.settings.showPartyStatusHud = false;
    state.configs.get("showPartyStatusHud").onChange();
    state.first.system.turboTokens = 9;
    state.hooks.get("updateActor")(state.first);
    await vi.waitFor(() => expect(state.settings.partyStatusSnapshot[0].tokenCount).toBe(9));
    state.users.activeGM = { id: "another-gm", isGM: true };
    state.first.system.turboTokens = 10;
    state.hooks.get("updateActor")(state.first);
    await Promise.resolve();
    expect(state.settings.partyStatusSnapshot[0].tokenCount).toBe(9);
    state.users.activeGM = state.users[0];
    state.hooks.get("userConnected")();
    await vi.waitFor(() => expect(state.settings.partyStatusSnapshot[0].tokenCount).toBe(10));
  });

  it("republishes fresh server actors after a GM reconnect", async () => {
    const state = await setup({ isGM: true });
    game.socket.connected = false;
    state.serverActors.set("first", { ...state.first, system: { turboTokens: 7, injuries: 4 } });
    state.hooks.get("updateActor")(state.first);
    expect(state.settings.partyStatusSnapshot[0].injuryCount).toBe(2);
    game.socket.connected = true;
    state.sockets.get("connect")();
    await vi.waitFor(() => expect(state.rows()[0].children[2].textContent).toBe("4"));
    expect(state.first.system.injuries).toBe(2);
  });

  it("reads a missed setting update from the server on player reconnect", async () => {
    const state = await setup();
    state.setServerSnapshot([{ actorId: "first", displayName: "Fresh", tokenCount: 19, injuryCount: 4 }]);
    state.sockets.get("connect")();
    await vi.waitFor(() => expect(state.rows()[0].children.map((cell) => cell.textContent))
      .toEqual(["Fresh", "19", "4"]));
    expect(state.settings.partyStatusSnapshot[0].tokenCount).toBe(5);
  });

  it("reports reconnect read failures and retains the last snapshot", async () => {
    const state = await setup();
    vi.spyOn(console, "error").mockImplementation(() => {});
    CONFIG.Setting.documentClass.database.get.mockRejectedValueOnce(new Error("read failed"));
    state.sockets.get("connect")();
    await vi.waitFor(() => expect(ui.notifications.error).toHaveBeenCalledOnce());
    expect(state.rows()[0].children.map((cell) => cell.textContent)).toEqual(["<Hero>", "5", "2"]);
  });

  it("preserves the client visibility toggle and positions beside Foundry controls", async () => {
    const state = await setup();
    expect(state.configs.get("showPartyStatusHud")).toMatchObject({ scope: "client", default: true });
    expect(state.panel().style["--nsbu-party-right"]).toBe("328px");
    expect(state.panel().style["--nsbu-party-top"]).toBe("68px");
    delete state.controls.navigation;
    state.controls["scene-navigation"] = {
      getBoundingClientRect: () => ({ left: 104, right: 304, bottom: 1064, height: 1048 }),
    };
    state.controls["ui-right"] = { getBoundingClientRect: () => ({ left: 1556, width: 364 }) };
    state.hooks.get("canvasReady")();
    expect(state.panel().style["--nsbu-party-right"]).toBe("372px");
    expect(state.panel().style["--nsbu-party-top"]).toBe("8px");
    state.settings.showPartyStatusHud = false;
    state.configs.get("showPartyStatusHud").onChange();
    expect(state.body.children).toHaveLength(0);
    state.settings.showPartyStatusHud = true;
    state.configs.get("showPartyStatusHud").onChange();
    expect(state.rows()).toHaveLength(2);
  });

  it("reports failed snapshot writes", async () => {
    const state = await setup({ isGM: true });
    vi.spyOn(console, "error").mockImplementation(() => {});
    game.settings.set.mockRejectedValueOnce(new Error("write failed"));
    state.first.system.injuries = 5;
    state.hooks.get("updateActor")(state.first);
    await vi.waitFor(() => expect(ui.notifications.error).toHaveBeenCalledOnce());
    expect(state.settings.partyStatusSnapshot[0].injuryCount).toBe(2);
  });
});
