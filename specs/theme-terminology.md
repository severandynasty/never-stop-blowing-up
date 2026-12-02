# Theme terminology

## Purpose and scope

Phase 1 makes the nine stat labels and Token resource label theme-aware on character and NPC sheets. Phase 1B also applies stat terminology to roll dialogs and cards. Phase 1C applies the resource label to interactive roll controls in chat cards, New Episode confirmation dialogs, and token-related notifications.

Other sheet labels and notification wording remain unchanged. Injury status names, compendium content, and rules text are outside its scope.

## Stat labels

| Internal stat key | Modern | Fantasy |
| --- | --- | --- |
| `weapons` | Weapons | Weapons |
| `brawl` | Brawl | Brawl |
| `hot` | Hot | Allure |
| `drive` | Drive | Beast Taming |
| `stunts` | Stunts | Antics |
| `wits` | Wits | Wits |
| `tech` | Tech | Magic |
| `tough` | Tough | Tough |
| `sneak` | Sneak | Sneak |

## Resource label

| Internal Key | Modern | Fantasy |
|-------------|----------|----------|
| `tokens` | Turbo Tokens | Mana Tokens |

These are display names only; they do not rename or change underlying gameplay data. For example, Beast Taming does not restrict Drive to riding.

## Requirements

- Both character and NPC sheets display the nine labels for the selected theme.
- Character and NPC sheets, interactive roll controls in chat cards, New Episode confirmation dialogs, and token-related notifications display the selected theme's Token resource label.
- Modern uses "Turbo Tokens"; Fantasy uses "Mana Tokens".
- Changing the resource label does not change `system.turboTokens`, token controls, or token calculations.
- Modern displays the existing names exactly as listed above.
- Each displayed label refers to the same stat and controls in both themes.
- Switching themes does not change stat keys, actor data, internal game data, or gameplay rules.
- The theme is selected through a world setting and defaults to Modern in existing and new worlds.
- A sheet uses the selected theme when it renders; reopen a sheet to see a changed setting.
- The broader [theme system requirements](./theme-system.md) include presentation beyond phase 1.
