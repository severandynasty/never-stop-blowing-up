# Edition Content

## Purpose

Define which game content varies by edition, where that content is authored, and the rules that govern edition-specific content.

This specification does not define gameplay mechanics. It defines content ownership, content organization, and content invariants.

Edition-specific content must remain mechanically equivalent unless a gameplay specification explicitly states otherwise.

See:

- edition-architecture.md
- edition-terminology.md
- edition-ability-rulings.md
- injury-adjusted-token-cost.md

## Editions

The system supports:

- Modern Edition
- Fantasy Edition

Each edition may present different names, descriptions, examples, and flavor text while preserving the same underlying mechanics.

## Edition-Specific Content

### Abilities

Ability names and descriptions may differ between editions.

Examples:

- Modern abilities may reference contemporary concepts.
- Fantasy abilities may reference magical or medieval concepts.

The authoritative source for ability content is the edition-specific ability source file.

### Group Abilities

Group ability names, suite names, and descriptive text may differ between editions.

Unlock progression and mechanical structure remain equivalent unless an approved gameplay specification states otherwise.

Each edition's group-ability Item compendium contains one native folder per
suite. Every generated group-ability Item belongs to its suite's folder.
Folder order follows the Group Suites section of the edition's `game_rules.md`;
folder names include `Unlocks at D<die>`, using the CSV unlock requirement.
The CSV remains authoritative for unlock requirements and ability content, and
the builder rejects unlock values that disagree with the rules. Modern Tactical
Command unlocks at d12 and The Continentals at d8.
Generated Item names use `Suite: Ability` without a numeric sort prefix.
Default these two compendiums to manual sorting for clients that have not
chosen a sort mode, while respecting explicit client preferences. This
organization does not change actor-embedded Items, gameplay, or artwork.

On character and NPC sheets, group-ability entries show the ability name and
description without an additional suite-name label. This presentation does not
change the stored name, suite, or description.

### Compendium Content

Edition-specific compendium content may include:

- abilities
- group abilities
- journals
- reference material

All edition-specific content must have a documented source and repeatable build path.

## Shared Content

The following are shared across editions:

- mechanics
- dice progression
- injury rules
- stat keys
- actor schema
- item schema
- rules engine behavior

Edition-specific content must not silently alter these systems.

## Content Sources

Authoritative content should be organized by edition.

Example structure:

```text
game_data/
  editions/
    modern/
      abilities.csv
      group_abilities.csv
      game_rules.md
      system_guide.md

    fantasy/
      abilities.csv
      group_abilities.csv
      game_rules.md
      system_guide.md
```

The exact directory structure may evolve, but each source file must have a single owning edition.

Edition-specific rules and system-guide Markdown files are authoritative
journal sources. `scripts/build-compendiums.js` generates one Guides
JournalEntry pack per edition containing Game Rules followed by System Guide.
Rules occupy one page; guide sections retain their source order as pages.
Preserve the existing journal and page IDs when names match, and generate
stable IDs for new pages. Do not edit generated packs as the source of truth.
Moving entries into the Guides packs changes their compendium UUIDs.

Generated compendium packs are build artifacts and are not the source of truth.
Group-ability Item IDs are maintained in each edition's
`group_ability_ids.json`; suite folder IDs are derived from edition and suite
name. Preserve existing IDs when renaming an ability by updating its mapping.
New abilities require a new unique 16-character Foundry ID in that mapping.
The builder rejects missing, duplicate, or stale mappings.

## Edition Asset Organization

Ability artwork is edition-specific. Modern uses the shared dice icons, and
Fantasy uses matching edition-specific dice artwork. The asset organization is:

```text
assets/
  dice/                                    Modern and fallback dice icons
  editions/
    modern/
      abilities/                           Modern ability icons
      individual-group-abilities/          Modern group ability icons
      group-abilities/                     Modern suite artwork, if needed
    fantasy/
      abilities/                           Fantasy ability icons
      individual-group-abilities/          Fantasy group ability icons
      group-abilities/                     Fantasy suite artwork, if needed
      dice/                                Fantasy dice icons
```

Modern and Fantasy icons live in their respective directories above. The
builder uses the ability and individual group-ability directories for each
edition; suite artwork is separate from individual group-ability icons.
Fantasy suite artwork is optional.

For generated ability entries, use the selected edition's ability icon.
For generated group-ability entries, use its individual group-ability icon.
Using the current builder's slug convention, filenames are `<ability-slug>.svg`
and `<suite-slug>-<ability-slug>.svg`, respectively. Resolve each icon to a
valid system asset path and report missing files or filename collisions rather
than silently producing broken references. Any explicit placeholder must exist
at the referenced path.

Existing compendium entries and actor-embedded items may still reference the
former Modern asset paths, which no longer resolve after the move. Updating a
pack does not update embedded items. Migration of those references is not part
of this asset reorganization. Do not rebuild packs solely to move artwork;
the other Item and journal builders still generate new random IDs on rebuild.

## Content Equivalence

Edition-specific content should represent the same gameplay intent.

Examples:

- A Modern ability and a Fantasy ability may have different names.
- They may have different descriptive text.
- They should provide equivalent gameplay value and progression.

Mechanical changes require a separate gameplay specification.

## Embedded Item Behavior

Items copied from compendiums onto actors become embedded actor documents.

Updating a compendium does not automatically update existing actor-embedded copies.

Edition changes must not assume live synchronization between compendium entries and actor items.

## Validation Requirements

Changes to edition content should verify:

- source files parse correctly
- generated packs contain the expected content
- all source entries are represented in generated output
- each generated image path resolves to the intended edition's existing asset,
  with no ambiguous slug collisions
- mechanical intent remains consistent across editions
- no gameplay specifications are violated

## Acceptance Criteria

1. Modern and Fantasy content have clearly identified authoritative sources.
2. Generated compendiums are derived from edition-specific source content.
3. Gameplay mechanics remain unchanged unless governed by a gameplay specification.
4. Group-ability IDs remain stable across builds; other generated content
   still uses random IDs until its identity stabilization is implemented.
5. Worlds use content appropriate to their selected edition.
6. Embedded actor items are treated as independent copies after import.
7. Edition-specific generated entries use valid artwork for their edition.