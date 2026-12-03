import { getSelectedEdition } from "./edition-selection.js";

const pendingNotifications = new Map();
let notificationContainer;
let notificationObserver;

function markNotifications(container) {
  for (const [id, edition] of pendingNotifications) {
    const notification = container.querySelector(`[data-id="${id}"]`);
    if (notification) {
      notification.setAttribute("data-nsbu-edition", edition);
      notification.classList.add("nsbu-notification");
      pendingNotifications.delete(id);
    } else if (!ui.notifications.queue.some((entry) => entry.id === id)) {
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
  const id = ui.notifications[level](message);
  if (edition) {
    pendingNotifications.set(id, edition);
    observeNotifications(ui.notifications.element?.[0]);
  }
  return id;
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
}

export function registerEditionStyling() {
  for (const sheet of ["NSBUActorSheet", "NSBUNPCSheet", "NSBUItemSheet", "NSBUGroupAbilitySheet"]) {
    Hooks.on(`render${sheet}`, (_application, html) => markEdition(html));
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
