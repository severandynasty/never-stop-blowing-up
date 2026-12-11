# Never Stop Blowing Up - Fantasy Edition System Guide

## System Overview

This guide covers the Fantasy Edition presentation of the Never Stop Blowing
Up system for Foundry Virtual Tabletop. It describes the digital tools and
edition-specific labels; it does not add or change game mechanics.

The Fantasy labels are:

- Hot → Allure
- Drive → Beast Taming
- Stunts → Antics
- Tech → Magic
- Turbo Tokens → Mana Tokens
- Track Restart → Reincarnation

These are presentation names for shared stats, resources, and mechanics.
They do not change actor fields or the rules. See the **Game Rules**
journal in **Fantasy Guides** for the Fantasy ability and group-ability reference.

### Edition Selection

On first world launch, a GM chooses Modern or Fantasy in the edition dialog.
The choice is saved for the world and cannot be changed during normal play.
Players see a waiting message until a GM makes the selection. This guide's
Fantasy labels and content apply when Fantasy is selected.

### Quick Start

1. Create a Character actor in the Actor Directory.
2. Set up stats; skills start at d4.
3. Add abilities from **Fantasy Player Abilities**.
4. Roll using the skill dice and spend Mana Tokens as appropriate.

---

## Character Creation and Management

### Creating a Character

1. Open the **Actors Directory**.
2. Click **Create Actor**.
3. Choose **Character**.
4. Give the character a name.

### Character Sheet Features

#### Basic Information

- **Character Portrait:** Click the portrait area to upload or select an image.
- **Character Name:** The character's name.
- **Player Name:** The real-world player name.
- **Catchphrase:** The character's signature saying.

#### Edit Mode

The wrench icon in the top-right toggles Edit Mode:

- **Edit Mode ON:** Text fields, stats, and abilities can be edited.
- **Edit Mode OFF:** Fields are read-only by default.

Use Edit Mode to prevent accidental changes during play while allowing
intentional editing.

#### Character Portrait

- Click the portrait area to open Foundry's file picker.
- Upload or select an image for the character.
- Common image formats such as PNG, JPG, and WEBP are supported.
- The portrait path is saved to the character.

### Stats and Skills

The character has nine core skills, each represented by a die:

- **Weapons, Brawl, Allure** (top row)
- **Beast Taming, Antics, Wits** (middle row)
- **Magic, Tough, Sneak** (bottom row)

Skills start at d4 and can advance through:
**d4 → d6 → d8 → d10 → d12 → d20**.

Use the **+/-** buttons to adjust dice manually when needed. The Fantasy
labels do not change the underlying stats.

### Mana Tokens

- Use the **+/-** buttons to adjust the character's available Mana Token pool.
- Tokens can be spent to increase die results; the rules describe the rate and
  injury effects.
- The character sheet tracks tokens spent this episode.
- To give Tokens to another player using the documented manual workflow,
  coordinate with them and adjust the appropriate character pool. The rules
  for same-scene transfers and costs still apply.

#### Injuries

- **Injury Level:** A 0-3 scale that affects Token costs.
- **Levels 0-1:** Normal 1:1 costs.
- **Levels 2-3:** Increased 2:1 costs.

The detailed behavior, including implementation edge cases, is documented in
the repository's injury-adjusted Token cost specification.

---

## Interactive Dice Roller

The interactive roller appears in chat when a character makes a roll.

### Making a Roll

1. Click a die icon on the character sheet.
2. The system creates a roll message in chat.
3. The system rolls the character's current die size.
4. Use the roll controls to review the result and available actions.

### Roll Result Display

Roll messages can show:

- The current die result.
- The cumulative total when dice have blown up.
- Mana Token controls for adjusting the roll.

### Mana Token Controls

#### Token Input

- **Available Tokens:** The available pool shown for the roll.
- **Token Input Field:** Enter how many roll units to add.
- **+/- Buttons:** Adjust the input.
- **Refresh Button (🔄):** Reload the available pool from the character sheet
  and reset the roll input to zero. It does not reset the character's pool.
- **Auto-Blow Up Button (💥):** Set the roll input to the amount needed to
  reach the die maximum, when available.

#### Injury Warning

At injury level 2 or above, the roller displays a warning that Token costs
are 2:1. The combined roll control applies the injury-adjusted cost and can
reject a spend that the Auto-Blow Up button initially permits based on the
raw pool. Review the final cost before accepting the action.

### Roll Actions

- The accept control's appearance changes according to whether Tokens are
  spent and whether the result will blow up.
- The combined control applies the cost calculation and updates the actor's
  Token pool and episode spending.
- Auto-Blow Up identifies the amount needed to reach the die maximum. Because
  its initial availability check uses the raw pool, it may lead to a
  subsequent insufficient-Tokens warning when injured.

### Blow-Up Procedure

When a result reaches the die maximum, naturally or by spending Tokens:

1. The skill die advances to the next size.
2. The system immediately rolls the new die.
3. The new result is added to the total.
4. Continue if the new die also reaches its maximum.
5. The final result includes the rolls and any added Tokens.

#### Example

- Roll a d6 Weapons check and get 4.
- Add 2 Mana Tokens: 4 + 2 = 6, reaching the maximum.
- The skill advances to d8 and the system rolls it; the result is 7.
- The final result is 13 (6 + 7).

### Chat and Permissions

- Roll messages update as the player uses their controls.
- Final results remain in the chat log.
- Only a user who owns the character can use its roll controls.

---

## Abilities and Items

### Fantasy Compendiums

The system manifest currently registers:

- **Fantasy Player Abilities:** Individual character abilities.
- **Fantasy Group Abilities:** Team-based abilities.

The system also registers **Fantasy Guides**, containing the Game Rules and
System Guide journals.

### Adding Abilities

1. Open the **Compendium Directory**.
2. Open **Fantasy Player Abilities**.
3. Browse the available Fantasy abilities.
4. Drag an ability onto the character sheet.
5. The ability is added to the character's embedded items.

Journeyman replaces Apprentice, and Master replaces Journeyman. Update the
character's embedded abilities when selecting an upgrade; compendium changes
do not automatically update existing embedded items.

### Group Abilities

Fantasy group abilities unlock at the die requirements listed in the Fantasy
group-ability content. The existing rules describe group advancement as
requiring the party to reach the required die level.

To use them:

1. Confirm that the group meets the listed requirement.
2. Open **Fantasy Group Abilities**.
3. Drag the selected ability to the relevant character sheet or sheets.
4. Coordinate use with the group and follow its written limits.

Ability descriptions are content references; do not assume that every ability
effect is automatically enforced by the Foundry system. In particular, apply
Double Explosion's post-spend token doubling and Alluring Hands' consecutive
checks manually. The Reincarnation control is manual and does not enforce its
natural-20 trigger.

---

## GM Tools and Features

### Party Status HUD

The read-only Party Status HUD shows each assigned player character's name,
Mana Tokens, and injuries to the GM and all players. It uses the world
character, so no scene token is needed. Token and injury changes update
automatically. These values are public table information; players do not need
permission to view one another's character sheets.

The HUD includes assigned characters even when their players are offline, and
shows a shared character only once. Creating a character or placing a token
does not add it to the HUD: the character must be assigned to a player user.
Unset token and injury counts display as zero.

An active GM must be connected to publish updates. Without a connected GM, the
HUD may show the last published values, or no characters if no snapshot has
been published yet. Each user can turn the HUD on or off for themselves under
**Game Settings > Configure Settings > System Settings > Show Party Status HUD**.
Hiding it does not stop the GM from publishing updates.

#### Assigning a Character to a Player

1. Create a **Character** actor in the Actors Directory.
2. To let the player control their character, right-click the actor, choose
   **Configure Ownership**, and give that player **Owner** access.
3. In the player list at the bottom-left, right-click the player's name and
   open **User Configuration**. The player can also open their own configuration.
4. Choose the actor in **Select Character** and save the configuration.

The character should then appear in the HUD while a GM is connected. Foundry's
character selector requires the player to have permission to see the actor;
ownership lets them use its sheet. Other players do not need access to that
actor for its public HUD information to appear.

### NPC Management

#### Creating NPCs

1. Create an Actor and choose **NPC**.
2. Use the simplified NPC sheet for essential stats and abilities.
3. Set up the NPC's stats and portrait as needed.
4. NPCs use the same core dice mechanics.

The NPC sheet does not currently have the character-sheet Reincarnation
control. Do not assume it applies to NPCs through a sheet toggle.

### Managing Characters

- Use **+/-** buttons to change die sizes.
- Adjust Mana Token pools for rewards or costs.
- Set injury levels based on the story.
- Track episode spending on the character sheet.

### Optional d100 Blow-Ups

A setting allows the GM to change the continuation behavior at d20 to use a
d100. The setting is intended to alter how a d20 blow-up continues; it does not
change the Fantasy stat names or Mana Token label.

### Settings and Debugging

#### Debug Logging

In **Game Settings > System Settings**, the NSBU Debug Logging setting can be
toggled. When enabled, console output can help investigate dice rolls, Token
spending, and system operations.

#### System Information

Startup console output reports system initialization and available packs.

---

## Campaign Management

### Session Setup

1. Ensure players have their character sheets.
2. Review Mana Token pools.
3. Use **New Episode** when the group decides to reset episode spending and
   the Token pool according to the dialog.
4. Review ongoing injuries and status effects.

### Troubleshooting

- **Dice not rolling:** Check character ownership and permissions.
- **Tokens not working:** Check the available pool and injury-adjusted cost.
- **Portraits not loading:** Confirm that the selected image path is accessible.
- **Edit Mode stuck:** Toggle the wrench icon.

Debug logging can help inspect dice-roll calculations, Token spending, injury
calculations, sheet operations, and portrait handling.

---

## Tips and Best Practices

### Character Sheet and Dice

- Use Edit Mode when changing character details; turn it off during play.
- Add character portraits for easy identification.
- Use Auto-Blow Up as a convenience, but check the final injury-adjusted cost.
- Consider injury ratios when planning Token expenditure.

### Mana Token Management

- Save Tokens for important or dramatic moments.
- Coordinate group spending and transfers.
- Track episode spending and clarify when the table begins a new episode.

### Character Development

- Choose abilities that suit the character and work well together.
- Consider group composition when selecting abilities.
- Let skill dice advance through play or adjust them when an ability permits.
- Connect character growth to the story.

### Table Organization

- Keep the character sheet and chat visible while rolling.
- Narrate actions and coordinate Token decisions.
- Keep the relevant Fantasy compendiums accessible.

### GM Guidance

- Establish when characters gain Tokens and how transfers are handled.
- Make injury consequences meaningful while applying the written rules.
- Adjust difficulty to the situation without changing the shared dice procedure.
- Use debug logging to understand the digital interface when needed.

### Customization

- Use custom items for house-rule abilities.
- Keep campaign-specific journals and NPC collections organized.
- Document any house-rule changes separately from the Fantasy source content.
