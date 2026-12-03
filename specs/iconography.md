# Iconography

## Purpose and Scope

Define the visual language for NSBU artwork assets.

This specification governs:

- ability icons
- group ability icons
- dice artwork
- compendium pack banner artwork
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

## Compendium Pack Banner Artwork

Pack banners are decorative identity artwork, not gameplay icons. Each banner
supports the identity of its pack and edition while remaining distinct from
suite icons, ability icons, group ability icons, and dice artwork.

Provide a distinct banner concept for each of these packs:

- Modern Player Abilities
- Modern Group Abilities
- Modern Guides
- Fantasy Player Abilities
- Fantasy Group Abilities
- Fantasy Guides

Use the pack's subject to guide the imagery: individual abilities, group
cooperation, or combined rules reference and system guidance. A family resemblance
should unify the three banners within each edition without making them identical.
The existing System Guide artwork serves as each Guides pack's banner.

### Hierarchy and composition

- The pack title is the primary identifier when displayed; artwork is
  secondary and must not compete with it.
- Compose in a wide landscape format. A 3:1 canvas around 1200 by 400 pixels
  is a starting point, not a required Foundry display size. Retain sufficient
  resolution for the eventual display and typical UI scaling.
- Allow for responsive cropping and leave a quiet, readable title overlay area.
  Keep critical subjects and details outside the overlay area and crop edges.
  Adapt the safe areas to the actual placement and crop of the UI.
- Do not embed text, numbers, labels, or logos in the artwork. Any pack title
  is supplied separately by the interface; books, maps, screens, and props
  must not introduce readable writing.
- Maintain clear large shapes and restrained detail at the displayed size.
  Avoid visual noise that undermines the title or obscures pack identification.

### Modern banners

Use realistic lighting and action-movie montage imagery, such as an equipment
wall, tactical gear, and high-energy props. Draw on the Modern action-adventure
palette and retain a quiet area for the title overlay.

### Fantasy banners

Use a heroic guild-hall atmosphere with spellbooks, adventuring equipment,
maps, and magical artifacts. Draw on the Fantasy palette and retain a quiet
area for the title overlay.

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

### Modern dice

Modern dice represent escalating action-movie heroics and increasingly
advanced tactical equipment. Use realistic premium industrial materials:
brushed gunmetal, dark charcoal, carbon-fiber accents, neon cyan highlights,
and restrained action orange. Avoid fantasy, magic, runes, medieval materials,
spacecraft styling, logos, and words. The die's numeric value is required and
is an exception to the general no-text/number guidance.

Preserve each existing die silhouette, canvas dimensions, transparency, and
the legibility of its value on character and NPC sheets. Progress visually
from d4 to d20:

- d4: basic clean machined steel with minimal lighting.
- d6: reinforced steel and plating with more cyan highlights.
- d8: tactical hardware, carbon fiber, and more aggressive geometry.
- d10: specialist layered precision-machined panels and stronger cyan.
- d12: elite premium materials and bright, prestigious accents.
- d20: the apex, with dramatic lighting, intense cyan, and vivid orange.

Validate values and silhouettes at normal and reduced display sizes and in
grayscale. Advancement must remain distinguishable without relying solely on
color; do not sacrifice readability for visual detail or glow.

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