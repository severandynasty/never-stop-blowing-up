# Edition Terminology

## Purpose and Scope

Define display terminology for Modern and Fantasy editions. These mappings
affect presentation only. They do not rename stats, resources, actor fields,
or gameplay rules.

The world’s selected edition determines the labels. This specification does
not define runtime edition switching.

## Stat Labels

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

## Resource Label

| Internal key | Modern | Fantasy |
| --- | --- | --- |
| `tokens` | Turbo Tokens | Mana Tokens |

## Gameplay Term Labels

| Internal Mechanic | Modern | Fantasy |
|------------------|---------|----------|
| trackRestart | Track Restart | Reincarnation |

For example, “Beast Taming” is a display label for `drive`; it does not restrict
the stat’s use to riding.

## Display Requirements

- Character and NPC sheets use the selected edition’s stat labels.
- Dice roller UI, roll dialogs, and roll cards use the selected edition’s stat
  labels wherever they display stat names.
- Character and NPC sheets, interactive roll controls, chat-card displays,
  New Episode confirmation dialogs, and token-related notifications use the
  selected edition’s resource label wherever they display that resource.
- The Party Status HUD uses the selected edition's resource label.
- The character sheet's Track Restart controls and their activation and
  deactivation notifications use the selected edition's gameplay term. The
  NPC sheet has no Track Restart controls.
- Modern labels match the existing names exactly as listed in the tables.
- Each label refers to the same stat, resource, and controls in both editions.
- Roll cards and dialogs preserve their existing uppercase presentation where
  applicable.
- Edition terminology must not change rule meaning or authored mechanics.
- Ability, group-ability, and journal prose that differs by edition belongs to
  the edition content sources and compendium build, not to these UI mappings.

## Data Invariants

- Stat keys remain unchanged.
- The resource field remains `system.turboTokens`.
- Track Restart state remains in `system.trackRestart` and continues to use
  the existing reset and roll mechanics.
- Actor data, item data, internal game data, and gameplay rules are not renamed
  or altered by a terminology lookup.
