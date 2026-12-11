# Party Status HUD

The read-only HUD displays the assigned world characters of non-GM players,
including offline players, without requiring a scene token. A shared character
appears once; an unassigned player is identified as such. Unlinked token actors
can have different values and are not represented.

The HUD shows each character's name, `system.turboTokens`, and
`system.injuries`. Modern labels the resource Turbo Tokens and Fantasy labels
it Mana Tokens. These values are public table information. The first active GM
publishes a world-setting snapshot containing only actor ID, display name,
token count, and injury count. Players read the snapshot and do not need actor
permissions. Publishing does not change gameplay, actor permissions, sheets,
rolls, or compendiums.

Each user can enable or disable the HUD in system Settings. It defaults to on.
An unset or null token or injury count on a character is displayed as zero.
An invalid value or unavailable character is displayed as unavailable.
The public snapshot remains accessible even when the HUD is hidden.

The floating panel remains visible across scene changes. It refreshes when
actors or player assignments change, and after reconnecting. The first active GM
publishes even when their own HUD is hidden. Without an active GM the last
published snapshot may be stale. Reconnecting clients reread the snapshot from
the server, and the GM builds snapshots from server documents because Foundry's
local caches can miss updates while disconnected. Existing actor permissions
are not modified.
It accommodates eight rows at common desktop resolutions with compact,
edition-themed presentation. Long names may be truncated with their full
value available on hover; counts are not truncated.
