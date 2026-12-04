const SYSTEM_ID = "never-stop-blowing-up";
const EDITION_SETTING = "edition";
const EDITION_SOCKET = `system.${SYSTEM_ID}`;

export function isEdition(value) {
  return value === "modern" || value === "fantasy";
}

export function getSelectedEdition() {
  const edition = game.settings.get(SYSTEM_ID, EDITION_SETTING);
  return isEdition(edition) ? edition : undefined;
}

export function registerEditionSetting() {
  game.settings.register(SYSTEM_ID, EDITION_SETTING, {
    name: "Edition",
    hint: "This world's edition is selected at first launch and cannot be changed here.",
    scope: "world",
    config: false,
    type: String,
    default: "",
  });
}

export function installEditionReloadListener() {
  game.socket.on(EDITION_SOCKET, (message) => {
    if (
      message?.type === "edition-selected"
      && isEdition(message.edition)
      && message.senderId !== game.user.id
    ) {
      window.location.reload();
    }
  });
}

export async function ensureEditionSelected() {
  const selectedEdition = getSelectedEdition();
  if (selectedEdition) return selectedEdition;

  if (!game.user.isGM || game.users.activeGM?.id !== game.user.id) {
    showEditionWaitingDialog();
    return new Promise(() => {});
  }

  while (true) {
    const edition = await promptForEdition();
    const editionSelectedByAnotherGM = getSelectedEdition();
    if (editionSelectedByAnotherGM) {
      window.location.reload();
      return editionSelectedByAnotherGM;
    }

    try {
      await game.settings.set(SYSTEM_ID, EDITION_SETTING, edition);
    } catch (error) {
      console.error("Failed to save the world edition.", error);
      ui.notifications.error("The edition could not be saved. Please choose again.");
      continue;
    }

    const savedEdition = getSelectedEdition();
    if (savedEdition !== edition) {
      console.error("The saved world edition did not match the selected edition.", {
        selected: edition,
        saved: savedEdition,
      });
      ui.notifications.error("The edition was not saved correctly. Please choose again.");
      continue;
    }

    game.socket.emit(EDITION_SOCKET, {
      type: "edition-selected",
      edition,
      senderId: game.user.id,
    });
    window.location.reload();
    return savedEdition;
  }
}

async function promptForEdition() {
  while (true) {
    const edition = await new Promise((resolve) => {
      new Dialog({
        title: "Choose an Edition",
        content: "<p>Choose the edition for this world. This choice cannot be changed during normal play.</p>",
        buttons: {
          modern: {
            label: "Modern",
            callback: () => resolve("modern"),
          },
          fantasy: {
            label: "Fantasy",
            callback: () => resolve("fantasy"),
          },
        },
        close: () => resolve(undefined),
      }).render(true);
    });

    if (isEdition(edition)) return edition;
  }
}

function showEditionWaitingDialog() {
  new Dialog({
    title: "Edition Setup Pending",
    content: "<p>Waiting for a GM to choose this world's edition.</p>",
    buttons: {},
    close: () => setTimeout(showEditionWaitingDialog, 0),
  }).render(true);
}
