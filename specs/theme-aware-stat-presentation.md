# Theme-Aware Stat Presentation

Any visible stat name presented to the user must be derived
from ThemeManager. Phase 1B covers roll cards, dice roller UI, and roll
dialogs; notifications are deferred.

Internal stat keys remain unchanged.

Examples:

hot
  Modern -> Hot
  Fantasy -> Allure

tech
  Modern -> Tech
  Fantasy -> Magic

Acceptance Criteria:
Theme changes character sheet stat labels.

Theme changes roll card stat labels.

Theme changes roll dialogs containing stat names.

Gameplay behavior remains unchanged.

Phase 1B preserves the existing uppercase presentation of stat names in roll
cards and dialogs. New cards and subsequent card updates use the theme selected
at the time of rendering or updating. Existing chat messages are not migrated
when the theme changes.