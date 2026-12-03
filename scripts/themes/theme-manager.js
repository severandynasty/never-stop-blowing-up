import { modernTheme } from "./modern-theme.js";
import { fantasyTheme } from "./fantasy-theme.js";

const themes = { modern: modernTheme, fantasy: fantasyTheme };

export function getStatLabel(theme, statKey) {
  const selectedTheme = getTheme(theme);
  if (!Object.prototype.hasOwnProperty.call(selectedTheme.stats, statKey)) {
    throw new Error(`Unknown stat key: ${statKey}`);
  }
  return selectedTheme.stats[statKey];
}

export function getTokenLabel(theme) {
  return getTheme(theme).tokenLabel;
}

export function getTrackRestartLabel(theme) {
  return getTheme(theme).trackRestartLabel;
}

function getTheme(theme) {
  if (!Object.prototype.hasOwnProperty.call(themes, theme)) {
    throw new Error(`Unknown theme: ${theme}`);
  }
  return themes[theme];
}
