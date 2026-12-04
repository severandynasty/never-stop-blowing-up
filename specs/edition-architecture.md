# Edition Architecture

## Purpose

Define how Modern and Fantasy editions are selected and applied in a Foundry
world. An edition determines terminology and edition-specific content; it does
not change gameplay mechanics or actor data.

The edition is selected on first world launch and is fixed after selection.
This specification supersedes runtime-switching assumptions in earlier
presentation code.

## Current State

The runtime registers a world-scoped `edition` setting. A GM must choose
Modern or Fantasy on first launch; until a valid value is saved, initialization
waits. Other users see a waiting message. The selected value is not exposed as
a normal settings control.

The edition service provides terminology mappings. It does not own ability
data or build compendia.

The compendium builder reads edition-specific ability CSV and rules/system-guide
Markdown sources. It rewrites separate Modern and Fantasy item packs and
JournalEntry packs. Group-ability Item IDs are mapped in edition-specific
source files and suite folder IDs are deterministic. Other generated documents
receive random UUID-derived IDs on each build. The system manifest statically declares the Modern and Fantasy
packs. Items dragged onto
actors become embedded copies and do not automatically update when a source
compendium changes.

## Edition Selection

- A world without a valid edition must choose Modern or Fantasy before normal
  system initialization continues.
- Store the choice as one validated, world-level edition value: `modern` or
  `fantasy`.
- Treat the edition as fixed after selection. Runtime switching is unsupported.
- Do not read, map, or migrate any former setting. There are no supported
  legacy worlds.
- A missing or invalid value requires an explicit GM selection; never default
  silently to an edition.
- Closing the selection dialog must not resume initialization. Clients without
  a selected edition remain blocked until a GM saves one.
- Reload connected clients after the edition is saved.

## Edition Differences

Editions may vary in:

- Display terminology.
- Individual abilities.
- Group abilities.
- Other edition-specific compendium content.

See [edition-terminology.md](./edition-terminology.md) for display mappings
and covered UI surfaces. See [edition-content.md](./edition-content.md) for
edition-specific content sources, equivalence requirements, and build rules.

## Shared Behavior and Data

The following remain shared across editions:

- Gameplay rules and calculations.
- Dice mechanics and progression.
- Injury behavior and Token costs.
- The rules engine.
- Actor types, schema, field paths, and stat keys.

Fantasy labels do not rename stored keys. For example, `hot`, `drive`,
`stunts`, and `tech` remain the stored stat keys even when displayed as Allure,
Beast Taming, Antics, and Magic. `system.turboTokens` remains the resource field
even when Fantasy displays Mana Tokens.

For equivalent inputs and game state, both editions must produce identical
gameplay results. Selecting an edition must not modify actor gameplay data.

The [injury-adjusted Token cost specification](./injury-adjusted-token-cost.md)
continues to apply to both editions without mechanical changes.

## Recommended Architecture

### Edition access

Provide one small edition service as the canonical reader of the world’s saved
edition. It should validate the value and provide access to terminology and
edition-specific compendium identifiers. Callers should not independently read
the world setting or select an edition.

Terminology lookup may remain an internal implementation detail of this
service. Do not put ability text, CSV parsing, or gameplay rules into the
terminology component.

Do not add edition fields to actors solely to select labels or content. The
world edition is authoritative.

### Edition-specific compendia

One Foundry system installation may serve worlds with different editions.
The system manifest statically declares all six edition-specific packs, but
the selected world edition determines which packs are available through normal
Foundry and system interfaces.

After selection, expose only the matching edition's three packs:

| Edition | Ability packs | Journal packs |
| --- | --- | --- |
| Modern | `abilities`, `group-abilities` | `modern-guides` |
| Fantasy | `fantasy-abilities`, `fantasy-group-abilities` | `fantasy-guides` |

Within each Compendium Directory folder, display the selected edition's system
packs in this fixed order: Player Abilities, Group Abilities, Guides. Keep
other packs and folders in their Foundry-determined positions. Foundry's
alphabetical and manual sorting controls continue to affect other entries, but
do not override this system-pack order. Do not move packs between folders or
write sorting settings to enforce it.

Unselected packs must not appear in the Compendium Directory or in any
system-provided browse, search, open, drag, or import workflow. All
system-provided pack choices must use an edition-specific allow-list derived
from the canonical edition service. Applying this UI availability rule must
not rewrite pack contents or change their source data.

This is a user-interface behavior, not an authorization or security boundary.
Foundry V12 continues to register all packs from the static system manifest,
and direct access through developer tools is out of scope. Use a supported V12
pack-visibility or directory-filtering mechanism and verify it works across
normal Foundry UI surfaces and user roles. Do not rely on brittle styling if a
supported filtering or visibility mechanism is available.

Do not imply that changing a compendium updates actor-embedded copies.
Edition-specific content and build requirements are defined in
[edition-content.md](./edition-content.md).

### Stable pack identities

Group-ability Item IDs are preserved through the per-edition ID mappings.
Stabilizing other generated Item and journal identities remains future work;
rebuilding those packs still changes their IDs.

## Future Work

1. Inventory and approve terminology, abilities, group abilities, and any
   edition-specific compendium content. Confirm mechanical equivalence as
   specified in [edition-content.md](./edition-content.md).
2. Preserve existing Modern content as the baseline and address random-per-build
   IDs in a future identity-stabilization step.
3. Generate edition-specific packs from their authoritative sources and
   implement edition-aware routing.
4. Decide separately whether actor-embedded items remain as-is or receive an
   explicit migration. Do not treat them as live compendium references.
5. Verify the setup flow and compendium UI availability in Foundry V12.

## Acceptance Criteria

1. A world without an edition requires an explicit Modern or Fantasy selection
   and persists it at world scope.
2. No ordinary runtime control switches a world’s edition after selection.
3. The selected edition governs terminology and applicable compendium content.
4. Equivalent game state and actions produce identical mechanical results
   under both editions.
5. Actor schema, gameplay fields, and internal stat keys remain unchanged.
6. Edition-specific packs and setup behavior are validated in Foundry V12.
