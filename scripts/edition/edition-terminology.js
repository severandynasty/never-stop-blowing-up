import { modernEdition } from "./modern-edition.js";
import { fantasyEdition } from "./fantasy-edition.js";

const editions = { modern: modernEdition, fantasy: fantasyEdition };

export function getStatLabel(edition, statKey) {
  const selectedEdition = getEdition(edition);
  if (!Object.prototype.hasOwnProperty.call(selectedEdition.stats, statKey)) {
    throw new Error(`Unknown stat key: ${statKey}`);
  }
  return selectedEdition.stats[statKey];
}

export function getTokenLabel(edition) {
  return getEdition(edition).tokenLabel;
}

export function getTrackRestartLabel(edition) {
  return getEdition(edition).trackRestartLabel;
}

function getEdition(edition) {
  if (!Object.prototype.hasOwnProperty.call(editions, edition)) {
    throw new Error(`Unknown edition: ${edition}`);
  }
  return editions[edition];
}
