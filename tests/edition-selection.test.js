import { afterEach, describe, expect, it, vi } from "vitest";
import {
  ensureEditionSelected,
  getSelectedEdition,
  installEditionReloadListener,
  registerEditionSetting,
} from "../scripts/edition/edition-selection.js";

const SYSTEM_ID = "never-stop-blowing-up";
const EDITION_KEY = `${SYSTEM_ID}.edition`;

let values;
let dialogs;
let setting;
let socketHandlers;
let reload;

function setupFoundry({ isGM = true, edition = "" } = {}) {
  values = new Map([[EDITION_KEY, edition]]);
  dialogs = [];
  socketHandlers = new Map();
  setting = {
    register: vi.fn(),
    get: (system, key) => values.get(`${system}.${key}`),
    set: vi.fn(async (system, key, value) => values.set(`${system}.${key}`, value)),
  };
  reload = vi.fn();

  class MockDialog {
    constructor(config) {
      this.config = config;
      dialogs.push(this);
    }

    render() {
      return this;
    }
  }

  vi.stubGlobal("game", {
    user: { id: isGM ? "gm" : "player", isGM },
    users: { activeGM: { id: "gm" } },
    settings: setting,
    socket: {
      on: (channel, handler) => socketHandlers.set(channel, handler),
      emit: vi.fn(),
    },
  });
  vi.stubGlobal("Dialog", MockDialog);
  vi.stubGlobal("window", { location: { reload } });
  vi.stubGlobal("ui", { notifications: { error: vi.fn() } });
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("edition selection", () => {
  it("registers an unset, world-scoped edition setting that is not runtime-editable", () => {
    setupFoundry();

    registerEditionSetting();

    expect(setting.register).toHaveBeenCalledWith(SYSTEM_ID, "edition", {
      name: "Edition",
      hint: "This world's edition is selected at first launch and cannot be changed here.",
      scope: "world",
      config: false,
      type: String,
      default: "",
    });
    expect(getSelectedEdition()).toBeUndefined();
  });

  it("requires a choice after the first-launch dialog is closed", async () => {
    setupFoundry();
    const promise = ensureEditionSelected();
    let resolved = false;
    promise.then(() => { resolved = true; });

    expect(dialogs).toHaveLength(1);
    expect(dialogs[0].config.title).toBe("Choose an Edition");
    dialogs[0].config.close();
    await Promise.resolve();
    await Promise.resolve();

    expect(dialogs).toHaveLength(2);
    expect(resolved).toBe(false);
    expect(setting.set).not.toHaveBeenCalled();

    dialogs[1].config.buttons.modern.callback();
    await expect(promise).resolves.toBe("modern");
  });

  it.each([
    ["modern", "Modern"],
    ["fantasy", "Fantasy"],
  ])("persists the %s choice and reloads clients", async (edition, label) => {
    setupFoundry();
    const promise = ensureEditionSelected();

    expect(dialogs[0].config.buttons[edition].label).toBe(label);
    dialogs[0].config.buttons[edition].callback();

    await expect(promise).resolves.toBe(edition);
    expect(setting.set).toHaveBeenCalledWith(SYSTEM_ID, "edition", edition);
    expect(getSelectedEdition()).toBe(edition);
    expect(game.socket.emit).toHaveBeenCalledWith(`system.${SYSTEM_ID}`, {
      type: "edition-selected",
      edition,
      senderId: "gm",
    });
    expect(reload).toHaveBeenCalledOnce();
  });

  it("uses a persisted edition without prompting or writing it again", async () => {
    setupFoundry({ edition: "fantasy" });

    await expect(ensureEditionSelected()).resolves.toBe("fantasy");

    expect(dialogs).toHaveLength(0);
    expect(setting.set).not.toHaveBeenCalled();
    expect(reload).not.toHaveBeenCalled();
  });

  it("does not accept an invalid stored value as an edition", () => {
    setupFoundry({ edition: "legacy" });

    expect(getSelectedEdition()).toBeUndefined();
  });

  it("keeps non-GM clients waiting until a GM selects an edition", () => {
    setupFoundry({ isGM: false });

    void ensureEditionSelected();

    expect(dialogs).toHaveLength(1);
    expect(dialogs[0].config.title).toBe("Edition Setup Pending");
    expect(dialogs[0].config.content).toContain("Waiting for a GM");
    expect(dialogs[0].config.buttons).toEqual({});
    expect(setting.set).not.toHaveBeenCalled();
  });

  it("allows only the active GM to initiate the selection", () => {
    setupFoundry();
    game.user.id = "secondary-gm";

    void ensureEditionSelected();

    expect(dialogs).toHaveLength(1);
    expect(dialogs[0].config.title).toBe("Edition Setup Pending");
    expect(setting.set).not.toHaveBeenCalled();
  });

  it("reloads other clients when a GM announces a saved edition", () => {
    setupFoundry({ isGM: false });
    installEditionReloadListener();

    socketHandlers.get(`system.${SYSTEM_ID}`)({
      type: "edition-selected",
      edition: "fantasy",
      senderId: "gm",
    });

    expect(reload).toHaveBeenCalledOnce();
  });
});
