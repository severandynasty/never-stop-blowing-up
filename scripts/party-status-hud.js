import { getSelectedEdition } from "./edition/edition-selection.js";
import { getTokenLabel } from "./edition/edition-terminology.js";

const SYSTEM_ID = "never-stop-blowing-up";
const SETTING = "showPartyStatusHud";
const SNAPSHOT_SETTING = "partyStatusSnapshot";
let started = false;
let panel;
let resizeObserver;
let snapshot;
let publishQueue = Promise.resolve();

function element(tag, className, text) {
  const node = document.createElement(tag);
  node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function valueText(value) {
  if ((typeof value === "number" && Number.isFinite(value))
      || (typeof value === "string" && value.trim() !== "" && Number.isFinite(Number(value)))) {
    return String(value);
  }
  return "N/A";
}

function publicCount(value) {
  if (value === null || value === undefined) return 0;
  return valueText(value) === "N/A" ? null : value;
}

function assignedActorId(user) {
  if (user._source && Object.hasOwn(user._source, "character")) return user._source.character;
  return user.character?.id;
}

function playerUsers(users = game.users) {
  return Array.from(users).filter((user) => !user.isGM && !user.isBanned);
}

function isPublisher() {
  return started && game.socket.connected && game.user.isGM
    && game.users.activeGM?.id === game.user.id;
}

async function buildSnapshot() {
  const UserClass = CONFIG.User.documentClass;
  const ActorClass = CONFIG.Actor.documentClass;
  const users = await UserClass.database.get(UserClass, { query: {} });
  const seen = new Set();
  const ids = [];
  for (const user of playerUsers(users)) {
    const actorId = assignedActorId(user);
    if (!actorId || seen.has(actorId)) continue;
    seen.add(actorId);
    ids.push(actorId);
  }
  return Promise.all(ids.map(async (actorId) => {
    const [actor] = await ActorClass.database.get(ActorClass, { query: { _id: actorId } });
    const character = actor?.type === "character" ? actor : null;
    return {
      actorId,
      displayName: typeof character?.name === "string" ? character.name : null,
      tokenCount: character ? publicCount(character.system?.turboTokens) : null,
      injuryCount: character ? publicCount(character.system?.injuries) : null,
    };
  }));
}

function publishSnapshot() {
  if (!isPublisher()) return;
  publishQueue = publishQueue.then(async () => {
    if (!isPublisher()) return;
    const latest = await buildSnapshot();
    if (!isPublisher()) return;
    if (JSON.stringify(latest) !== JSON.stringify(snapshot)) {
      await game.settings.set(SYSTEM_ID, SNAPSHOT_SETTING, latest);
    }
  }).catch((error) => {
    console.error("Failed to publish the Party Status HUD snapshot.", error);
    ui.notifications.error("Unable to update the Party Status HUD.");
  });
}

async function refreshSnapshot() {
  try {
    const SettingClass = CONFIG.Setting.documentClass;
    const [setting] = await SettingClass.database.get(SettingClass, {
      query: { key: `${SYSTEM_ID}.${SNAPSHOT_SETTING}` },
    });
    const latest = setting ? setting.value : [];
    if (!Array.isArray(latest)) throw new Error("Invalid Party Status HUD snapshot.");
    snapshot = latest;
    renderRoster();
    publishSnapshot();
  } catch (error) {
    console.error("Failed to refresh the Party Status HUD snapshot.", error);
    ui.notifications.error("Unable to refresh the Party Status HUD.");
  }
}

function makeRow(entry) {
  const row = element("div", "nsbu-party-status__row");
  const name = element("span", "nsbu-party-status__name");
  const tokens = element("span", "nsbu-party-status__value");
  const injuries = element("span", "nsbu-party-status__value");
  row.append(name, tokens, injuries);
  const displayName = entry.user ? `${entry.user.name}: no character assigned`
    : entry.displayName ?? "Character unavailable";
  name.textContent = displayName;
  name.title = displayName;
  tokens.textContent = valueText(entry.tokenCount);
  injuries.textContent = valueText(entry.injuryCount);
  tokens.title = tokens.textContent === "N/A" ? "Unavailable" : getTokenLabel(getSelectedEdition());
  injuries.title = injuries.textContent === "N/A" ? "Unavailable" : "Injuries";
  tokens.setAttribute("aria-label", `${getTokenLabel(getSelectedEdition())}: ${tokens.title === "Unavailable" ? "unavailable" : tokens.textContent}`);
  injuries.setAttribute("aria-label", `Injuries: ${injuries.title === "Unavailable" ? "unavailable" : injuries.textContent}`);
  return row;
}

function positionPanel() {
  if (!panel) return;
  const sidebar = document.getElementById("ui-right") ?? document.getElementById("sidebar");
  const navigation = document.getElementById("navigation") ?? document.getElementById("scene-navigation");
  const sidebarRect = sidebar?.getBoundingClientRect();
  const navigationRect = navigation?.getBoundingClientRect();
  let right = sidebarRect && sidebarRect.width > 0
    ? Math.max(8, window.innerWidth - sidebarRect.left + 8)
    : 8;
  const panelRect = panel.getBoundingClientRect();
  let top = 8;
  const rightEdge = window.innerWidth - right;
  if (navigationRect && navigationRect.height > 0
      && navigationRect.left < rightEdge && navigationRect.right > rightEdge - panelRect.width) {
    if (navigationRect.bottom + panelRect.height + 8 <= window.innerHeight) {
      top = Math.max(8, navigationRect.bottom + 8);
    } else if (navigationRect.left >= panelRect.width + 16) {
      right = window.innerWidth - navigationRect.left + 8;
    } else if (navigationRect.right + panelRect.width + 8 <= rightEdge) {
      right = window.innerWidth - navigationRect.right - panelRect.width - 8;
    }
  }
  panel.style.setProperty("--nsbu-party-right", `${right}px`);
  panel.style.setProperty("--nsbu-party-top", `${top}px`);
}

function renderRoster() {
  if (!panel) return;
  const roster = [
    ...snapshot,
    ...playerUsers().filter((user) => !assignedActorId(user)).map((user) => ({ user })),
  ];
  const list = panel.querySelector(".nsbu-party-status__list");
  list.replaceChildren();
  for (const entry of roster) {
    list.append(makeRow(entry));
  }
  if (!roster.length) {
    list.append(element("div", "nsbu-party-status__empty", "No player characters assigned."));
  }
}

function createPanel() {
  const edition = getSelectedEdition();
  if (!edition) return;
  panel = element("section", "nsbu-party-status");
  panel.setAttribute("data-nsbu-edition", edition);
  panel.setAttribute("aria-label", "Party Status");
  const header = element("div", "nsbu-party-status__header");
  const title = element("span", "nsbu-party-status__title", "Party Status");
  const tokens = element("span", "nsbu-party-status__column");
  const tokenIcon = element("i", "fas fa-coins");
  tokenIcon.setAttribute("aria-hidden", "true");
  tokens.append(tokenIcon, document.createTextNode(edition === "fantasy" ? "Mana" : "Turbo"));
  tokens.title = getTokenLabel(edition);
  tokens.setAttribute("aria-label", getTokenLabel(edition));
  const injuries = element("span", "nsbu-party-status__column");
  const injuryIcon = element("i", "fas fa-heartbeat");
  injuryIcon.setAttribute("aria-hidden", "true");
  injuries.append(injuryIcon, document.createTextNode("Injuries"));
  header.append(title, tokens, injuries);
  panel.append(header, element("div", "nsbu-party-status__list"));
  document.body.append(panel);
  renderRoster();
  positionPanel();

  resizeObserver = new ResizeObserver(positionPanel);
  for (const id of ["ui-right", "sidebar", "navigation", "scene-navigation"]) {
    const control = document.getElementById(id);
    if (control) resizeObserver.observe(control);
  }
  window.addEventListener("resize", positionPanel);
}

function syncVisibility() {
  if (!started) return;
  if (game.settings.get(SYSTEM_ID, SETTING)) {
    if (!panel) createPanel();
  } else if (panel) {
    resizeObserver.disconnect();
    window.removeEventListener("resize", positionPanel);
    panel.remove();
    panel = undefined;
  }
}

export function registerPartyStatusHud() {
  game.settings.register(SYSTEM_ID, SETTING, {
    name: "Show Party Status HUD",
    hint: "Show assigned player characters' Tokens and injuries.",
    scope: "client",
    config: true,
    type: Boolean,
    default: true,
    onChange: syncVisibility,
  });
  game.settings.register(SYSTEM_ID, SNAPSHOT_SETTING, {
    scope: "world",
    config: false,
    type: Array,
    default: [],
    onChange: (value) => {
      snapshot = value;
      renderRoster();
    },
  });
  Hooks.on("updateActor", (actor) => {
    if (actor.type === "character") publishSnapshot();
  });
  for (const hook of ["createActor", "deleteActor", "createUser", "updateUser", "deleteUser", "userConnected"]) {
    Hooks.on(hook, () => {
      renderRoster();
      publishSnapshot();
    });
  }
  Hooks.on("renderActorDirectory", renderRoster);
  Hooks.on("canvasReady", () => {
    renderRoster();
    positionPanel();
  });
}

export function startPartyStatusHud() {
  started = true;
  snapshot = game.settings.get(SYSTEM_ID, SNAPSHOT_SETTING);
  syncVisibility();
  publishSnapshot();
  game.socket.on("connect", () => {
    void refreshSnapshot();
  });
}
