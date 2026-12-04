# Edition Styling

## Purpose and Scope

Define the visual styling contract for Modern and Fantasy worlds. Edition
styling changes presentation only; it does not change gameplay, content, data,
or how users operate the system.

The saved world edition is authoritative. See
[edition-architecture.md](./edition-architecture.md) for edition selection,
[edition-terminology.md](./edition-terminology.md) for display labels, and
[edition-content.md](./edition-content.md) for edition-specific content and
assets. Edition markers and semantic color variables provide styling
infrastructure for sheets, roll cards, system dialogs, and system
notifications. Full Foundry accessibility and visual verification remain
pending.

## Styling Boundaries

Edition styling may change colors, typography, textures, borders, and
decorative elements.

Edition styling must not change sheet layout, button placement, control
behavior, roll workflow, or information hierarchy. Typography and decoration
must preserve the existing prominence and relationship of information and
controls.

## Shared Structure and Behavior

Both editions use the same UI structure and interaction patterns. Styling must
preserve:

- The existing layout, spacing, sheet dimensions, ordering, and scrolling.
- Character, NPC, item, and group ability sheet functionality.
- Stat and dice controls, edit mode, token and injury controls, drag and drop,
  roll-card controls, and their existing visibility and enabled states.
- Field names, data bindings, actor and item schemas, document updates, and
  gameplay calculations.
- Existing die silhouettes, sizes, and the character sheet's overlapping dice
  indicator for Track Restart / Reincarnation.

Edition-specific terminology remains governed by the terminology specification;
styling must not substitute or invent labels. The NPC sheet does not acquire
character-only controls. Styling must not require changes to compendium content
or rebuilds.

## Edition-Scoped Architecture

- Derive the presentation edition from the canonical world edition service.
  Do not add an edition field to actors or items, introduce another setting,
  or add runtime edition switching.
- Scope edition variables and presentation to NSBU-owned UI surfaces. The
  conceptual roots `[data-nsbu-edition="modern"]` and
  `[data-nsbu-edition="fantasy"]` illustrate the intended boundary, not a
  required DOM structure or implementation selector.
- Ensure that each independently rendered surface can receive the appropriate
  edition presentation. In particular, chat cards are not descendants of actor
  sheets; do not assume they inherit sheet-scoped variables.
- Avoid changing unrelated Foundry applications, other systems, or modules.
  Prefer shared structural rules and edition-specific presentation values.
- Preserve the current Modern palette, layout, and interaction styling as the
  visual baseline. Edition-specific typography is an intentional exception.
- A missing or invalid edition must not silently select a visual edition.
  Edition setup and waiting behavior remain governed by the edition
  architecture specification.
- Styling must not rewrite persisted chat messages or other documents solely to
  apply a theme. Existing and newly rendered NSBU roll cards should receive the
  world's presentation without changing their content or behavior.

## Edition Assets

Visual identity may include edition-specific assets in addition to CSS styling.

Supported edition assets include:

- ability icons
- group ability icons
- compendium pack banners
- decorative imagery
- textures
- dice artwork
- UI embellishments

Edition assets must be sourced through edition-aware paths and selected using the canonical world edition.

Example structure:

```text
assets/
  editions/
    modern/
    fantasy/
```

Edition assets must not require:

- actor schema changes
- item schema changes
- gameplay data changes
- alternate rules implementations

Asset selection is a presentation concern and must remain independent from gameplay logic.

Where possible, shared assets should remain shared. Edition-specific assets should only be introduced when they contribute meaningfully to visual identity.

Missing assets must fail gracefully without preventing the UI from rendering.

## Required CSS Variables

The following semantic variables must be available within the edition scope
where NSBU styling uses them:

| Variable | Role |
| --- | --- |
| `--nsbu-surface` | Main background or surface color |
| `--nsbu-panel` | Inset panel and control surface color |
| `--nsbu-text` | Primary readable text |
| `--nsbu-text-muted` | Secondary readable text |
| `--nsbu-border` | Panel and control boundaries |
| `--nsbu-accent` | Edition identity and non-warning highlights |
| `--nsbu-focus` | Visible keyboard focus indicator |

Additional semantic values may be used for warnings, interactive states,
gradients, shadows, and fonts. `--nsbu-font-display` selects the edition's
heading font and `--nsbu-font-body` selects its readable body and control font.
Fonts are bundled locally with their SIL Open Font License notices in
`assets/fonts/`; system font fallbacks keep text readable if a font is unavailable.
Variables represent roles rather than
gameplay state; warning and disabled states must remain distinguishable.
Palette values below are visual reference points, not proof of contrast for
every combination or composite background.

Modern's existing gradients, control colors, and notification colors use
edition-scoped supporting variables. Shared legacy rules retain literal
fallbacks where unmarked elements previously used those colors; these
fallbacks do not select a world edition. Some inline injury and metadata
colors remain because existing selectors identify those values. Historical
chat cards may also contain literal colors and must remain renderable without
rewriting saved messages.

## Modern Edition

### Identity and palette

Modern evokes an action movie: neon, industrial materials, and high energy.
Preserve the current dark blue-black surfaces, cyan highlights, orange accents,
and light text as the baseline.

| Role | Reference color |
| --- | --- |
| Surface | `#1a1a2e` |
| Deep surface | `#0f0f23` |
| Primary text | `#ffffff` |
| Secondary text | `#e0e0e0` |
| Neon cyan | `#00ffff` |
| Action orange | `#ff8c00` |

Existing layered gradients, dark translucent panels, and restrained glow
contribute to this identity. Exact rendered colors depend on their backgrounds
and opacity; preserve the current appearance rather than replacing every
gradient with a flat reference color.

### Treatment

- Typography: use Oswald for practical action-movie headings and Source Sans 3
  for body copy and controls, preserving the existing hierarchy.
- Panels and borders: dark insets with cyan or orange edges and subtle glow.
- Buttons: high-contrast dark controls with neon interaction feedback; retain
  recognizable edit, disabled, warning, and destructive states.
- Dice and stats: use Modern dice artwork evoking escalating action-movie
  heroics and increasingly advanced tactical equipment. Preserve the existing
  silhouettes, image dimensions, transparency, grid, controls, and clear die
  values, including the overlapping Track Restart dice.
- Ability and group-ability artwork: retain recognizable existing pictograms
  and asset paths, with bright category colors on a consistent dark,
  cyan-edged action-movie frame.

## Fantasy Edition

### Identity and palette

Fantasy evokes a guild ledger and magical tome: dark leather and walnut,
parchment-colored ink, aged brass, and restrained arcane light. It should feel
heroic and practical rather than decorative at the expense of readability.

| Role | Reference color |
| --- | --- |
| Leather surface | `#211B1A` |
| Walnut panel | `#302723` |
| Parchment text | `#F2E6CE` |
| Muted text | `#CDBFA4` |
| Brass accent and border | `#D4B16A` |
| Arcane focus and Mana accent | `#8CCAD3` |
| Warning amber | `#F0BF72` |
| Critical warning rose | `#F29B96` |

### Treatment

- Typography: use Alegreya for guild-ledger and magical-tome headings and Source
  Sans 3 for body copy, form fields, and controls. Avoid ornate typefaces for
  small or interactive text.
- Panels: use quiet walnut or leather insets with readable parchment text.
  Use the bundled subtle leather surface, walnut stat and tracker panels, and
  parchment edging only on Fantasy sheets. Keep editable fields, text areas,
  ability descriptions, and item effects and descriptions on solid surfaces.
  Textures must not interfere with text or controls, and their solid-color
  fallbacks must remain usable when assets are unavailable.
- Borders: use thin, restrained brass edges and modest corner rounding. Avoid
  heavy ornamentation that competes with the content.
- Buttons: use dark faces, light labels, and brass edges; use a clear focus
  indicator and distinguish hover, active, disabled, and destructive states.
- Dice and stats: use the bundled brass and arcane-blue Fantasy dice on both
  actor sheets, including the Reincarnation overlay. Preserve the Modern
  silhouettes, image dimensions, controls, and grid. If an artwork file fails
  to load, log the failure and display the corresponding shared die instead.
  Keep die faces and stat labels clear.
- Trackers: use an arcane accent for Mana Tokens; keep injury severity and
  other status information understandable without relying on color alone.
- Ability and group-ability artwork: use recognizable Fantasy pictograms,
  parchment ink, brass framing, and arcane highlights. Keep icons readable at
  their displayed sizes without depending on embedded labels.

## Surface Requirements

### Compendium pack banners

Decorative banners support the identity of the Modern and Fantasy Player
Abilities, Group Abilities, and Guides packs. They are not
gameplay icons and do not replace suite, ability, or group-ability artwork.

The pack title remains the primary visual element, supplied by the interface
rather than embedded in the image. Banner artwork must contain no text and
must reserve a readable overlay area; critical details must not sit behind the
title or at crop edges. Preserve title contrast and existing pack controls and
interactions. A missing banner must not prevent the pack from rendering.

Use wide landscape compositions; a 3:1 canvas around 1200 by 400 pixels is
guidance rather than a fixed display requirement. Account for scaling and
cropping on the actual pack surface. Modern banners evoke action-movie
montages, equipment walls, tactical gear, and high-energy props with realistic
lighting. Fantasy banners evoke guild halls, spellbooks, adventuring
equipment, maps, and magical artifacts. Detailed artwork direction and the
pack names are defined in [iconography.md](./iconography.md).

### Character and NPC sheets

Apply the selected edition's surfaces, typography, borders, and interaction
states consistently to both sheets. Keep portrait, stats, trackers, ability
lists, notes, and episode controls in their existing positions. Test long
Fantasy labels, including Beast Taming and Reincarnation, at existing sheet
sizes without clipping or obscuring controls.

### Item and group ability sheets

Apply the edition presentation to both sheet types, including headers,
descriptions or effects, and metadata such as category, frequency, suite, and
die requirement. Preserve their current content, dimensions, and behavior.
Text and badges must remain legible on their actual backgrounds; do not rely
on existing inline colors to contrast with a new surface.

### Journals

Scope journal styling to entries from the system's two Guides packs and world
imports retaining their source references, including imports from the former
rules-reference and system-guide packs. Apply the world's selected edition to full journal sheets and
standalone page sheets. Do not identify journals by title; world copies without
source provenance and unrelated system or module journals retain Foundry's
default presentation.

Modern journals retain their existing Foundry presentation. Fantasy journals
use a readable parchment surface, dark ink, brass details, and the Fantasy
heading and body fonts. Preserve the journal's pages, Markdown-rendered
content, editing, navigation, focus visibility, and permissions.

### Roll cards

Style NSBU-owned roll cards and their controls consistently with the selected
edition while remaining readable within Foundry's chat interface. Modern
retains its high-energy character; Fantasy may use a parchment-like card with
dark ink and brass or arcane accents. Preserve roll details, totals, token
controls, warnings, results, observer views, and disabled states. Styling must
not change who can see or operate controls.

### Dialogs and notifications

Apply edition presentation only to dialogs and notifications created by the
system, not to unrelated Foundry or module UI. Preserve notification severity,
dialog choices, and existing behavior. Edition selection and waiting UI remain
in Foundry's default presentation because no edition has been selected yet.
Notifications must remain readable over varying Foundry backgrounds.

## Styling Priority Order

When visual design goals conflict, the following priorities apply:

1. Readability
2. Usability
3. Accessibility
4. Edition identity
5. Decorative presentation

This ordering is intentional.

Examples:

- Text readability takes precedence over decorative backgrounds.
- Button discoverability takes precedence over visual theme.
- Keyboard focus visibility takes precedence over styling preferences.
- Consistent interaction patterns take precedence over edition-specific experimentation.

Fantasy styling should evoke a guild ledger and magical tome, but users must never sacrifice clarity, information density, or interaction quality to achieve that aesthetic.

If a decorative treatment reduces readability, contrast, discoverability, or accessibility, the decorative treatment should be modified or removed.

## Accessibility

- Normal text must meet at least 4.5:1 contrast against its actual rendered
  background; large text must meet at least 3:1. Applicable control boundaries
  and state indicators must meet at least 3:1 against adjacent colors.
  Evaluate gradients, transparency, and images at their least-contrasting
  relevant points, not just the palette swatches.
- Keyboard focus must be clearly visible on every focusable NSBU control,
  including dice roll buttons. A focus indicator must not be removed without an
  equally visible replacement and must remain visible against adjacent colors.
- Do not convey injury severity, active edit mode, disabled controls, or other
  meaningful states by color alone. Retain the existing text, symbols, and
  functional cues.
- Preserve keyboard operation and existing control hit areas. Do not cover
  controls with decorative layers or make text difficult to select or read.
- Support reduced-motion preferences for decorative animations; essential
  status information must remain visible without animation.
- Maintain readable labels and content at Foundry's supported sheet sizes and
  typical UI scaling. Do not truncate meaningful labels or values.

## MVP Styling

1. Establish edition-scoped semantic variables and shared presentation rules
   without changing the existing structure or mechanics.
2. Preserve Modern's visual identity and apply the Fantasy palette and
   treatments to character and NPC sheets.
3. Apply matching presentation to item sheets, group ability sheets, and
   NSBU roll cards, including their interactive and disabled states.
4. Meet the accessibility and focus requirements above, including contrast
   checks against rendered surfaces.
5. Validate both editions in Foundry V12, including GM and player views,
   character and NPC sheets, item and group ability sheets, roll cards,
   keyboard focus, edit mode, warnings, scrolling, and long labels. Automated
   checks may supplement but do not replace runtime visual verification.

## Future Enhancements

- Additional decorative flourishes, subject to readability and preservation
  of gameplay indicators.
- Further visual polish or expanded accessibility improvements, without
  introducing a runtime edition switch or changing gameplay.
- Additional edition themes beyond Modern and Fantasy, provided they conform to the same edition architecture, terminology, content, and styling contracts.

## Acceptance Criteria

1. A selected Modern or Fantasy world consistently presents its NSBU sheets
   and roll cards in the corresponding visual identity.
2. Modern retains its existing visual baseline apart from the specified
   typography; Fantasy is recognizable as the guild-ledger and magical-tome
   presentation described above.
3. Required semantic variables are defined within the relevant edition
   scopes, and styling does not leak into unrelated UI.
4. Layout, spacing, interactions, data bindings, and gameplay are unchanged.
5. Text, controls, status cues, and keyboard focus meet the accessibility
   requirements on actual rendered backgrounds.
6. Both editions and all MVP surfaces are visually verified in Foundry V12;
   any unverified behavior is explicitly reported.
