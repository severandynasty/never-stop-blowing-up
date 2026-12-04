import { getSelectedEdition } from "./edition-selection.js";

const pendingNotifications = new Map();
let notificationContainer;
let notificationObserver;

const diceArtwork = new Map([4, 6, 8, 10, 12, 20].map((sides) => [
  `systems/never-stop-blowing-up/assets/dice/d${sides}.png`,
  `systems/never-stop-blowing-up/assets/editions/fantasy/dice/d${sides}.png`,
]));

const journalPacks = [
  "never-stop-blowing-up.modern-guides",
  "never-stop-blowing-up.fantasy-guides",
  "never-stop-blowing-up.rules-reference",
  "never-stop-blowing-up.system-guide",
  "never-stop-blowing-up.fantasy-rules-reference",
  "never-stop-blowing-up.fantasy-system-guide",
];

function isSystemJournal(document) {
  const journal = document?.documentName === "JournalEntryPage" ? document.parent : document;
  if (journal?.documentName !== "JournalEntry") return false;
  if (journalPacks.includes(journal.pack)) return true;

  return [journal._stats?.compendiumSource, journal.flags?.core?.sourceId].some((source) =>
    typeof source === "string" && journalPacks.some((pack) => source.startsWith(`Compendium.${pack}.`)));
}

function applyFantasyDice(html) {
  html.find("img.dice-icon").each((_index, image) => {
    const original = image.getAttribute("src");
    const fantasy = diceArtwork.get(original);
    if (!fantasy) return;

    image.addEventListener("error", () => {
      console.warn(`Failed to load Fantasy die artwork ${fantasy}; using ${original}.`);
      image.setAttribute("src", original);
    }, { once: true });
    image.setAttribute("src", fantasy);
  });
}

function markNotifications(container) {
  for (const [id, edition] of pendingNotifications) {
    const notification = container.querySelector(`[data-id="${id}"]`);
    if (notification) {
      notification.setAttribute("data-nsbu-edition", edition);
      notification.classList.add("nsbu-notification");
      pendingNotifications.delete(id);
    } else if (ui.notifications.queue
      ? !ui.notifications.queue.some((entry) => entry.id === id)
      : !ui.notifications.has(id)) {
      pendingNotifications.delete(id);
    }
  }
}

function observeNotifications(container) {
  if (!container) return;
  if (container !== notificationContainer) {
    notificationObserver?.disconnect();
    notificationContainer = container;
    notificationObserver = new MutationObserver(() => markNotifications(container));
    notificationObserver.observe(container, { childList: true });
  }
  markNotifications(container);
}

function notify(level, message) {
  const edition = getSelectedEdition();
  const result = ui.notifications[level](message);
  const id = typeof result === "object" ? result.id : result;
  if (edition) {
    pendingNotifications.set(id, edition);
    observeNotifications(ui.notifications.element?.[0] ?? document.getElementById("notifications"));
  }
  return result;
}

export const nsbuNotifications = {
  info: (message) => notify("info", message),
  warn: (message) => notify("warn", message),
  error: (message) => notify("error", message),
};

function markEdition(html) {
  const edition = getSelectedEdition();
  if (edition) {
    html.attr("data-nsbu-edition", edition);
  } else {
    html.removeAttr("data-nsbu-edition");
  }
  return edition;
}

export function registerEditionStyling() {
  for (const sheet of ["NSBUActorSheet", "NSBUNPCSheet", "NSBUItemSheet", "NSBUGroupAbilitySheet"]) {
    Hooks.on(`render${sheet}`, (_application, html) => {
      const edition = markEdition(html);
      if (edition === "fantasy" && (sheet === "NSBUActorSheet" || sheet === "NSBUNPCSheet")) {
        applyFantasyDice(html);
      }
    });
  }

  for (const sheet of ["JournalSheet", "JournalPageSheet", "JournalEntrySheet", "JournalEntryPageSheet"]) {
    Hooks.on(`render${sheet}`, (application) => {
      const element = application.element;
      if (!isSystemJournal(application.document) || !element || (element.jquery && !element.length)) return;
      const html = element.jquery ? element : $(element);
      html.attr("data-nsbu-journal", "");
      markEdition(html);
    });
  }

  Hooks.on("renderChatMessage", (_message, html) => {
    const rollCards = html.find(".nsbu-roll-result");
    if (rollCards.length) markEdition(rollCards);
  });

  Hooks.on("renderDialog", (dialog, html) => {
    if (dialog.options.classes.includes("nsbu-dialog")) markEdition(html);
  });

  Hooks.on("renderNotifications", (_application, html) => observeNotifications(html[0]));
}
