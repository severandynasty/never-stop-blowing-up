# Iconography

## Purpose and Scope

Define the visual language for NSBU artwork assets.

This specification governs:

- ability icons
- group ability icons
- dice artwork
- decorative edition-specific imagery

This specification does not govern:

- gameplay mechanics
- compendium content
- terminology
- sheet layout
- CSS styling

See:

- edition-styling.md
- edition-content.md
- edition-terminology.md

---

## Design Priorities

When visual goals conflict, the following priorities apply:

1. Recognition
2. Readability
3. Consistency
4. Edition identity
5. Visual detail

An icon should be recognizable at small sizes before it is decorative.

A user should be able to identify an ability from its icon without reading additional text whenever practical.

---

## Shared Requirements

All icon sets must:

- Use a consistent visual style within an edition.
- Use a strong central subject.
- Remain recognizable at Foundry's common display sizes.
- Avoid excessive detail that becomes unreadable when scaled.
- Avoid text, numbers, or labels inside the artwork.
- Maintain visual distinction between abilities with similar mechanics.
- Use high-contrast silhouettes and forms.

Icons should communicate concept first and theme second.

---

## Edition Assets

Edition-specific assets may include:

- ability icons
- group ability icons
- dice artwork
- decorative imagery
- textures
- journal embellishments

Assets are edition-specific presentation and must not require:

- gameplay changes
- schema changes
- data migration
- alternate rules implementations

Example structure:

```text
assets/
  editions/
    modern/
      abilities/
      group-abilities/
      dice/

    fantasy/
      abilities/
      group-abilities/
      dice/
```

Asset paths may evolve, but edition ownership must remain clear.

---

## Modern Edition

### Identity

Modern represents:

- action movies
- heists
- special operations
- stunt performers
- high-energy adventure

Visual references include:

- action-film props
- tactical equipment
- explosives
- vehicles
- communications equipment
- surveillance gear
- gambling and luck imagery

Avoid:

- generic cyberpunk
- abstract symbols
- futuristic sci-fi
- fantasy motifs

### Palette

Primary:

- neon cyan
- action orange
- steel
- gunmetal
- dark charcoal

Secondary:

- warning red
- bright white highlights

### Composition

Modern icons should:

- feature a single dominant object
- use clear silhouettes
- emphasize energy and motion
- maintain a dark background with bright highlights

Examples:

| Ability | Preferred visual |
|----------|------------------|
| Smokin' | Aviator sunglasses |
| Hacker | Terminal intrusion |
| Hotwire | Car ignition |
| Burglar | Lockpick tools |
| Demolitions | Explosive charge |
| Lucky | Casino chip |
| Wealthy | Stack of cash |
| Wild Card | Joker playing card |

---

## Fantasy Edition

### Identity

Fantasy represents:

- adventuring guilds
- magical tomes
- heroic quests
- legendary figures
- mythical creatures

Visual references include:

- enchanted artifacts
- heraldry
- magical symbols
- medieval tools
- scrolls and books
- legendary weapons

Avoid:

- science-fiction motifs
- modern technology
- firearms as primary visual subjects

### Palette

Primary:

- brass
- gold
- parchment
- dark leather
- walnut

Secondary:

- arcane blue
- muted emerald
- aged silver

### Composition

Fantasy icons should:

- feel hand-crafted and legendary
- emphasize artifacts and symbols
- maintain a strong central silhouette
- use restrained magical effects

Examples:

| Ability | Preferred visual |
|----------|------------------|
| Fancy Hat | Feathered noble hat |
| Sage | Ancient tome |
| Pyromancer | Arcane flame |
| Beast Whisperer | Mystic beast symbol |
| Moneylender | Coin purse |
| The Fool | Jester emblem |

---

## Group Ability Icons

Group suites should represent the organization or group identity.

Individual group abilities should represent the specific power.

Examples:

```text
Court of Miracles
  suite icon:
    mask

Item:
  satchel

Pass Without Trace:
  ghostly footprint

Banter:
  speech symbol
```

Group icons must remain visually related to their parent suite.

---

## Dice Artwork

Dice artwork should:

- preserve current sizing
- preserve current silhouettes
- preserve gameplay readability

Artwork may change:

- textures
- edge treatments
- internal decoration
- color palettes

Artwork must not make die values harder to read.

---

## Accessibility

Icons must remain distinguishable under:

- common Foundry zoom levels
- reduced image scaling
- moderate visual compression

Important abilities should not be differentiated solely by color.

Silhouette and shape should carry meaning even when viewed in grayscale.

---

## Acceptance Criteria

1. Modern icons form a consistent action-adventure visual language.
2. Fantasy icons form a consistent heroic-fantasy visual language.
3. Icons remain recognizable at typical Foundry sizes.
4. Dice remain readable and mechanically unchanged.
5. Assets are organized by edition.
6. Artwork enhances theme without reducing usability.