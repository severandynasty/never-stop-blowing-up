# Never Stop Blowing Up

A custom Foundry Virtual Tabletop system inspired by *Never Stop Blowing Up*, featuring explosive dice progression, collaborative storytelling, and fully supported Modern and Fantasy editions.

## Features

### Dual Editions

The system supports two complete themed editions:

#### Modern Edition

High-octane action heroes, criminal conspiracies, tactical operators, stunt performers, and larger-than-life adventure.

#### Fantasy Edition

Adventuring guilds, powerful magic, legendary heroes, mythical creatures, and epic quests.

Players can choose their desired edition using the built-in edition selector when the first log into a new world. Each edition includes its own abilities, group abilities, rules references, visual styling, icons, dice artwork, and system guides.

---

### Dice Progression System

Characters improve through escalating die sizes:

```text
d4 → d6 → d8 → d10 → d12 → d20
```

All dice use NSBU-style exploding mechanics.

A die blows up when:

- Its maximum value is rolled naturally.
- Tokens increase a roll to the die's maximum value.
- The player uses the Auto Blow Up option.

When a d20 blows up, the system can continue using either:

- d100 progression
- d20 progression

This behavior is configurable in Game Settings.

---

### Custom Character and NPC Sheets

The system includes dedicated sheets for:

- Player Characters
- Non-Player Characters

Features include:

- Fast roll access
- Ability management
- Group ability management
- Token tracking
- Edition-aware terminology
- Visual theme support

---

### Compendium Content

#### Modern Edition

- 35 individual abilities
- 27 group abilities
- Modern Guides (Game Rules and System Guide)

#### Fantasy Edition

- 37 individual abilities
- 27 group abilities
- Fantasy Guides (Game Rules and System Guide)

Group abilities are organized by suite and include edition-specific artwork and presentation.

---

### Edition-Aware Presentation

Each edition includes:

- Unique icon sets
- Custom dice artwork
- Distinct visual themes
- Custom compendium banners
- Edition-specific terminology
- Independent rules references and guides

---

## Installation

### Install from Manifest

1. Open Foundry Virtual Tabletop.
2. Navigate to **Game Systems**.
3. Click **Install System**.
4. Paste the manifest URL:

```text
https://raw.githubusercontent.com/severandynasty/never-stop-blowing-up/main/system.json
```

5. Click **Install**.

Foundry will download and install the system automatically.

---

## Basic Usage

### Character Creation

1. Create a Character or NPC actor.
2. Open the sheet.
3. Click the Edit Mode button (🔧) when configuration changes are needed.
4. Assign stats and abilities.

### Adding Abilities

Open the compendiums for the desired edition and drag abilities onto the actor sheet.

### Rolling Dice

Click the die associated with the desired stat.

During a roll players may:

- Add Tokens
- Use Auto Blow Up
- Continue exploding results
- Finalize the roll when satisfied

### Tokens

Players can:

- Gain Tokens from abilities and gameplay
- Spend Tokens to improve roll results
- Refresh token counts directly from the sheet

### Party Status HUD

The read-only HUD shows assigned player characters' Tokens and injuries,
including players who are offline. Each user can turn it on or off under
**Game Settings > Configure Settings > System Settings**.

No actor permissions are required: the first active GM publishes character
names, token counts, and injuries as public table information. Without an active
GM the displayed values may be stale. The HUD uses world characters, not
separate values from unlinked scene tokens.

---

## Development

Content is authored from source data and generated into Foundry compendiums during development.

The repository includes:

- CSV-based ability definitions
- Edition-specific content sources
- Compendium build tooling
- Documentation and design specifications

End users install prebuilt compendium content through the system package and do not run the build tools during normal gameplay.

---

## Supported Version

Verified against:

```text
Foundry VTT v13.351
```

See [V13.351 release notes](docs/release-notes-v13.351.md) for validation
details and known limitations.

---

## Credits

### Original Game Design

*Never Stop Blowing Up* created by Dimension 20.

*Never Stop Fireballing* fantasy edition concept, rule modifications, and ability updates by GM Troy.

### Foundry System Development

Blake Keller

Note: This game system was developed using AI coding tools and includes AI-generated artwork.

---

## License

Released under Creative Commons Attribution-NonCommercial 4.0
(CC BY-NC 4.0)

This project is released for personal and community use.

Commercial use is prohibited.

Derivative works must retain attribution to the original project and author.