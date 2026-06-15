# Lists Frontend Product Plan

## Product Shape

Build a focused collaborative list app named `Lists`. The product language is lists, items, members, and collaborators. Do not expose workspace terminology in the UI.

The frontend sits on the existing API:

- Username and password auth with cookie-backed sessions.
- Lists with owner/member roles.
- Members added by exact username.
- Items can be created, assigned to current list members, and completed.
- Realtime updates arrive through all-lists and per-list websocket streams.

V1 should stay honest to that API. Do not add UI for renaming, deleting, reopening, clearing assignment, search, invites, presence, or list/item editing unless the API adds those capabilities.

## Routes

- `/` checks auth state and redirects.
- `/login` signs in with username and password.
- `/register` creates an account with username, password, and confirm password.
- `/lists` shows the parent list view.
- `/lists/new` creates a list.
- `/lists/:listId` shows list detail.

On initial load, show a neutral loading state while checking `/auth/session`. Do not flash login for users with valid sessions.

Unauthenticated users go to `/login`. There is no marketing or landing page in v1.

After registration, the API session is already established. Send the user to `/lists/new`.

After sign-in:

- Desktop opens the locally remembered list if it is still visible.
- Desktop falls back to the first list returned by the API.
- Mobile lands on the parent `/lists` page.
- Any authenticated zero-list state routes to the focused first-list creation flow.

After creating a list, navigate to `/lists/:listId`.

## Account Experience

Use username as both the login identifier and visible collaboration handle.

Frontend username validation:

- Lowercase letters, numbers, `_`, and `-`.
- No spaces.
- Guide users toward lowercase usernames everywhere.

Password validation:

- Registration requires at least 8 characters.
- Registration validates confirm password client-side.
- Login requires only non-empty username and password before submit, then relies on the server for credential validity.

Invalid login:

- Show `Invalid username or password.`
- Keep the username value.
- Clear the password value.
- Return focus to the password field.

Duplicate registration:

- Show a username-field error: `Username is already taken.`
- Preserve entered values until the user edits or resubmits.

Logout is available from a secondary account control that shows the signed-in username.

## Layout

Desktop uses a two-pane app:

- Left pane: app title `Lists`, list navigation, create-list action, account control.
- Right pane: selected list detail.

Mobile uses separate pages:

- Parent list page at `/lists`.
- Child list detail at `/lists/:listId`.
- Create-list action is only on the parent list page.
- Deep links to `/lists/:listId` open the child detail directly with a back control to the parent list page.

Deep links should recover gracefully. If a user lacks access or the list is unavailable, show a short not-found/access message and return them to their visible lists.

## Lists

Creating a list requires only a list name. Collaborators are added after the list exists.

List names are static in v1. No rename UI.

List deletion is not supported in v1.

List rows/cards show:

- List name.
- Open item count.
- Completed item count.
- Member count.

Do not show online presence. The API exposes members, not active users.

Persist only the last selected list ID locally. Validate that ID against visible lists before using it.

When a list receives off-screen updates, update its counts and apply a subtle temporary row highlight or unread indicator. Clear the indicator when the user views the list or after a short period. Do not show toasts.

## Members And Permissions

Only the list owner can add or remove collaborators. Members can view people, create items, assign items, and complete items.

Collaborators are added by exact username:

- Owner enters a username.
- Success adds the member.
- Failure shows clear inline errors for user not found, already added, or not allowed.

Member management:

- Desktop shows a compact member strip near the list title.
- Desktop owners get an inline add-collaborator form in that member area.
- Mobile uses a Members control and sheet.
- Mobile owners can add and remove members in the sheet.
- Removing a collaborator requires confirmation that names the user and list.

There is no self-remove or leave-list action in v1.

Show a subtle `Owner` label in member UI where it explains permissions.

When an owner removes a collaborator:

- The removed user promptly loses access.
- If the removed user is viewing the list, move them out of detail and show a short `You no longer have access to that list` message.
- The removed list disappears from their parent list page after resync.

Removing a collaborator does not trigger frontend reassignment. Existing assignments to former members should display gracefully when returned by the API. If a user is no longer displayable, show `Former member`.

## User Identity UI

Represent users with a small colored circle containing the first letter of the username.

Use the app color palette for circle variation, with accessible contrast. Reuse the identity marker consistently in:

- Member strip and member sheet.
- Assignee chips.
- Assignment picker.
- Completion metadata.
- Account control.

Scale or omit the circle in dense contexts where space is too tight.

## Items

Adding an item is quick capture:

- Inline composer in list detail.
- One text field and submit.
- Assignment happens after creation from the item row.

On mobile, the composer may use a non-obstructive sticky placement if it does not cover content or controls.

Item titles are static after creation. No edit UI.

Item deletion is not supported in v1.

All list members can:

- Add items.
- Assign any open item to a current member.
- Complete any open item.

Unassigned items show an explicit `Unassigned` state. `Unassigned` is display-only in v1. Once assigned, an item can only be reassigned to another current list member.

Completed items are final:

- No reopen action.
- Completion checkbox becomes disabled after confirmed completion.
- Assignment controls are disabled.

Completed items stay in the same list below open items. Open items render oldest first, with new open items appended to the bottom of the open section.

Do not add item filters in v1. Use the grouped default view: open items first, completed below.

Empty lists show the item composer and a quiet empty state such as `No items yet.`

## Item Rows

Each row includes:

- Leading checkbox for completion.
- Static item title.
- Assignee chip/button.
- Lightweight metadata.

Assignee is always visible. Completion metadata is visible for completed items, such as `Completed by username` and a timestamp when space allows.

Creator and assigner metadata are secondary. Do not clutter the default row with a full audit trail.

Completed items keep assignee context and show completion metadata. If assignee and completer are the same person, reduce repetition.

Items assigned to the current user get a subtle `You` treatment.

Rows must be keyboard-operable:

- Logical tab order.
- Visible focus states.
- Accessible names such as `Mark "Buy milk" complete` and `Assign "Buy milk"`.

## Assignment

Use an assignee chip/button on each open item. Selecting it opens a small member picker.

Picker behavior:

- Contains current list members only.
- No search in v1.
- Shows `Assign to me` first when the item is unassigned or assigned to someone else.
- Allows changing assignment from one member to another.
- Does not allow clearing assignment to `Unassigned`.
- Disabled for completed items.

Former members can appear in display metadata when already assigned or historically relevant, but they are not assignment options.

## Realtime Collaboration

Realtime updates are authoritative and applied immediately.

Use both websocket streams:

- All-lists stream for parent/sidebar list state, membership changes, and off-screen count updates.
- Per-list stream for active list detail synchronization.

Use websocket snapshots as the preferred reconnect source of truth. REST is fallback or route bootstrap when needed.

REST mutation responses update state immediately after confirmation. Websocket events also upsert into canonical state. Dedupe by domain IDs, not event IDs:

- List ID.
- Item ID.
- Member user ID.

Do not use optimistic mutations in v1. Wait for REST confirmation, with focused pending states on the relevant form, row, or control.

Remote changes:

- Update UI immediately.
- Use brief row/list highlights for remote-created or remote-updated entities.
- Do not show general activity toasts.
- Do not add default actor narration such as `Sam assigned this to you`.

User's own confirmed actions update normally without remote-change highlight.

When a collaborator is added to a list, that list appears in their parent list view in realtime.

Multiple browser tabs for the same user are passively supported. Each tab maintains its own REST/websocket state. Do not build cross-tab coordination in v1.

## Connection And Error States

Show connection status only when degraded. Normal realtime should be quiet.

If the websocket disconnects:

- Keep the UI usable for REST actions.
- Show a small reconnecting/disconnected indicator.
- Attempt automatic reconnect with backoff.
- After sustained failure, escalate to a clearer stale-state warning.
- Resync from websocket snapshot on reconnect.

Do not retry failed mutations automatically. Show the inline error and let the user retry deliberately.

Error placement:

- Action-specific failures are inline near the failed action.
- App-wide problems, disconnected realtime, and lost access use small global/status treatment.

## V1 Non-Goals

Do not build these in v1:

- Passkeys.
- Marketing or landing page.
- List rename.
- List deletion.
- Item edit.
- Item deletion.
- Reopen completed item.
- Clear assignee back to unassigned.
- Member search in assignment picker.
- User search or external invitations.
- Online presence.
- Persistent unread state.
- General realtime activity toasts.
- Cross-tab coordination.
- Automatic mutation retries.
