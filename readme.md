# Never Stop Blowing Up

A custom tabletop RPG system for Foundry Virtual Tabletop, inspired by Kids on Bikes and focused on explosive action and collaborative storytelling.

## Features

- Custom character sheets for PCs and NPCs, each with unique layouts and fields
- Modern and Fantasy individual-ability and group-ability compendiums
- Edition-specific rules and Foundry system-guide journals
- Dice macros for fast gameplay with exploding dice mechanics
- Die progression system (d4 → d6 → d8 → d10 → d12 → d20)
- Option to use either a d20 or d100 when a player blows up a d20 stat, configure in the Game Settings menu
- Edition-aware Token terminology and tracking
- Designed for Foundry VTT v12.343

## Compendiums

### Modern Edition

Modern packs contain 35 individual abilities and 27 team abilities.

### Fantasy Edition

Fantasy packs contain 37 individual abilities and 27 team abilities, with
Fantasy-specific names and descriptions.

Each edition has its own rules-reference and system-guide journal pack.
Generated pack labels identify the edition.

## Installation

1. In Foundry VTT: Go to "Game Systems" tab.
2. Click "Install System".
3. Paste this URL in the manifest field: https://raw.githubusercontent.com/severandynasty/never-stop-blowing-up/main/system.json
4. Click "Install" - Foundry will automatically download and install your system!

## Basic Usage
### See System Guide for complete details

- Create actors using the character or NPC sheet templates.  Click the Edit Mode button (Wrench) to unlock the sheet for editing.
- Drag and drop abilities from the appropriate compendium onto actor sheets.
- Click the appropriate dice button for any check.  They will blow up if:
    - A natural maximum value is rolled (e.g. 4 on a d4)
    - The player adds available Tokens to the roll using the +/- buttons in the roll dialog to increase the roll value to the max.
    - The player clicks the 💥 Auto Blow Up button.
- The player can add tokens to their sheet (for example, when another player gives them tokens) and then click the 🔄 Refresh button to update the available number.
- Once the player is satisfied with the roll they complete it by clicking the button at the bottom of the roll dialog.

## Credits

Core Game system designed by Dimension20.
Foundry game system created by Blake Keller.

## License

See [LICENSE](LICENSE) for details.