# Theme system requirements

## Purpose

Provide selectable **Modern** and **Fantasy** themes for the Foundry VTT system. Themes change presentation, not gameplay.

## Selection and presentation

- Users must be able to select Modern or Fantasy and identify the selected theme.
- Phase 1 uses a world setting with Modern as the default. Stat labels update when a sheet renders; reopen an already-open sheet to see the selected theme.
- Each theme must define its terminology, interface labels, and CSS styling.
- Applying a theme must display its terminology and labels consistently wherever the feature applies, including shared character and NPC sheet behavior.
- Theme styling must be scoped to the system and must not unintentionally alter Foundry or other systems and modules.
- Labels and styling must continue to communicate the meaning and state of controls.

## Gameplay and compatibility invariants

- Selecting or changing a theme must not alter gameplay rules, dice mechanics, progression, injuries, or Token calculations.
- Equivalent actions with identical inputs and state must produce the same gameplay results under both themes.
- Switching themes must not modify existing actor or item gameplay data, embedded items, or compendium document IDs.
- Existing worlds and the Foundry compatibility range must remain supported.
- Theme-specific terminology must not change the meaning of a rule. The existing [injury-adjusted Token cost specification](./injury-adjusted-token-cost.md) applies under both themes.

## Acceptance criteria

1. Modern and Fantasy can each be selected and the selected theme is identifiable.
2. The selected theme's terminology, labels, and styling appear on the applicable system interfaces.
3. Switching between themes changes presentation without changing existing gameplay data.
4. For the same actor state and requested Token adjustment, injury-adjusted cost and affordability are identical in both themes.
5. For the same gameplay inputs, dice mechanics, progression, and injury outcomes are identical in both themes.
6. Theme styles do not unintentionally affect non-system interfaces.
7. Character and NPC sheets remain usable with either theme in the supported Foundry version.

## Decisions not yet specified

- Terminology beyond the phase 1 stat and Token resource labels, other labels, and visual design.
- The full set of applicable interfaces, including treatment of existing chat messages and compendium content.
- When a theme change takes effect on already-open interfaces and other clients.
