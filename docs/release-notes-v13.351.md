# Foundry V13.351 Release Notes

## Compatibility

The system was verified with Foundry VTT 13.351 in Modern and Fantasy test
worlds. The manifest retains its V12 minimum and V14 maximum; neither V12
regression testing nor V14 verification was part of this certification.

## Changes

- Adapted edition compendium filtering to V13's directory render element.
- Restored edition styling for system journal sheets and notifications.
- Applied Foundry roll visibility to interactive rolls and preserved the
  original audience and author across explosion continuations.
- Prevented token-funded continuations when the source chat message is missing.
- Kept existing sheets, dialogs, game mechanics, and compendium organization.

## Validation

Character, NPC, ability, and group ability sheets; Guides; compendium
filtering; journal and notification styling; token gain and spending; Auto
Blow Up; natural explosions; roll privacy; chat controls; and drag-and-drop
were checked in V13.351. Testing included GM and Player2 clients. Automated
regression tests run with `npm test`; these tests mock Foundry and do not
replace runtime verification.

## Known limitations

- A blind explosion can reveal that activity occurred through chat or an
  actor's advancing die, even when the roll value remains hidden.
- Edition selection is fixed per world; live edition switching is unsupported.
- Legacy AppV1 and global APIs produce deprecation warnings in V13.
- Actor and chat updates are not atomic across concurrent clients or failures.
- The manifest's download URL follows the mutable `main` branch rather than
  an immutable release tag; verify the intended package before distribution.
