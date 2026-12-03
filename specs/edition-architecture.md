# Edition Architecture

## Purpose

Define how Modern and Fantasy editions are selected and applied in a Foundry
world. An edition determines terminology and edition-specific content; it does
not change gameplay mechanics or actor data.

The edition is selected during world setup and is effectively fixed after
world creation. This specification supersedes runtime-switching assumptions in
the former theme specifications.

## Current State

The runtime currently registers a world-scoped `theme` setting with Modern
and Fantasy values, a Modern default, and a user-facing settings control.
Presentation code reads that value when rendering labels.

ThemeManager currently provides stat and Token terminology mappings. It does
not own ability data or build compendia.

The compendium builder reads edition-specific ability CSV and rules/system-guide
Markdown sources. It rewrites separate Modern and Fantasy item packs and
JournalEntry packs. Generated documents receive random UUID-derived IDs on
each build. The system manifest statically declares the Modern and Fantasy
packs. Items dragged onto
actors become embedded copies and do not automatically update when a source
compendium changes.

## Edition Selection

- A new world must choose Modern or Fantasy during setup, before normal play.
- Store the choice as one validated, world-level edition value: `modern` or
  `fantasy`.
- Treat the edition as fixed after setup. Changing it later requires an
  explicit administrative migration or reset, not an ordinary settings change.
- Existing worlds must preserve their saved `theme` choice when migrating:
  `modern` maps to Modern Edition and `fantasy` maps to Fantasy Edition.
- Missing or invalid legacy values require an explicit resolution; migration
  must not silently change a world’s edition.
- Verify the setup experience against the supported Foundry V12 lifecycle.
  A world setting alone is not a setup-selection flow.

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
gameplay results. Selecting or migrating an edition must not modify actor
gameplay data.

The [injury-adjusted Token cost specification](./injury-adjusted-token-cost.md)
continues to apply to both editions without mechanical changes.

## Recommended Architecture

### Edition access

Provide one small edition service as the canonical reader of the world’s saved
edition. It should validate the value and provide access to terminology and
edition-specific compendium identifiers. Callers should not independently read
a theme setting or select an edition.

Terminology lookup may remain an internal implementation detail of this
service. Do not put ability text, CSV parsing, or gameplay rules into the
terminology component.

Do not add edition fields to actors solely to select labels or content. The
world edition is authoritative.

### Edition-specific compendia

One Foundry system installation may serve worlds with different editions,
while the system manifest statically declares its packs. The world edition
must determine which edition-specific content the system surfaces or
recommends. Verify in Foundry V12 whether unselected packs can be hidden
through a supported API if hiding them is required.

Do not imply that changing a compendium updates actor-embedded copies.
Edition-specific content and build requirements are defined in
[edition-content.md](./edition-content.md).

### Stable pack identities

The minimum multi-edition builder temporarily generates new IDs on every build.
Stabilizing item identities remains future work; preserve current Modern IDs
where practical and document any necessary migration. Until then, rebuilding
either edition changes every generated item ID.

## Migration Path

1. Inventory and approve terminology, abilities, group abilities, and any
   edition-specific compendium content. Confirm mechanical equivalence as
   specified in [edition-content.md](./edition-content.md).
2. Preserve existing Modern content as the baseline and address random-per-build
   IDs in a future identity-stabilization step.
3. Add a canonical world-edition accessor and migrate presentation callers away
   from the runtime `theme` setting.
4. Migrate existing worlds by preserving their saved `theme` choice. Require
   explicit resolution for missing or invalid values.
5. Add and test the new-world setup choice. Prevent normal play until the
   edition is saved.
6. Generate edition-specific packs from their authoritative sources and
   implement edition-aware routing.
7. Decide separately whether actor-embedded items remain as-is or receive an
   explicit migration. Do not treat them as live compendium references.
8. Verify automated tests and Foundry V12 behavior before deprecating the
   legacy `theme` setting. Retain its stored value until migration is verified.

## Acceptance Criteria

1. New worlds select an edition during setup and persist it at world scope.
2. Existing worlds retain their prior Modern or Fantasy selection.
3. The selected edition governs terminology and applicable compendium content.
4. No ordinary runtime control switches a world’s edition after setup.
5. Equivalent game state and actions produce identical mechanical results
   under both editions.
6. Actor schema, gameplay fields, and internal stat keys remain unchanged.
7. Edition-specific packs and migration behavior are validated in Foundry V12.
