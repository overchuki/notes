# Task 00 — Foundations (decided)

## Purpose

Settle the route map, note/folder model, navigation state machine, platform scope, and task ownership **before** task 01 builds the navigation shell. This file is the source of truth for the decisions below; task 01 and the feature tasks must not re-litigate them without updating this file.

Project baseline: Expo SDK 58, expo-router, React Native 0.88, React 19.3. `react-native-keyboard-controller` 1.22.7 is installed for the floating bar and note editor.

## Route map

| Route | File | Screen / mode | Purpose | Owner |
|---|---|---|---|---|
| `/` | `app/index.tsx` | Files tab | list notes and folders | 01 / 07 |
| `/calendar` | `app/calendar.tsx` | Calendar tab | real calendar view + reminders for the selected day | 09 |
| `/settings` | `app/settings.tsx` | Settings tab | theme, defaults, about | 11 |
| `/note/[id]` | `app/note/[id].tsx` | Note screen (`view` or `edit`) | one screen for new and existing notes | 01 / 06 |
| `/folder/[id]` | `app/folder/[id].tsx` | Folder view | notes and subfolders inside a folder | 07 |
| `/static-notes` | `app/static-notes.tsx` | Static notes | read-only sample notes, opened from the Files action slot | 10 |

There is **no** `/note` create route, no `/notes/[id]` detail route, no `/note/[id]/edit` route, and no `/folders/[...path]` catch-all. The note screen is one route with two modes.

### New-note flow

- The add button generates a UUID (task 04/05 use `expo-crypto`'s `randomUUID`) and navigates to `/note/<uuid>?new=1`.
- When adding from a folder, append `&folderId=<folderId>`; the new note is created in that folder. If the folder is gone, fall back to the root.
- A new note starts in **edit mode**.
- An existing note (`/note/<id>` without `new=1`) starts in **view mode**.
- On the first successful save, clear the `new=1` parameter (replace or `router.setParams`) so re-entering the note defaults to view mode.
- If a new note is exited while both title and content are empty, no row is written and the ID is discarded.
- A missing note **without** `new=1` is never rendered: show a short message, replace the route with `/`, and refresh the full notes/folders snapshot (see [Existence and stale data](#existence-and-stale-data)). A missing note **with** `new=1` is a valid new draft.
- An existing note opened with `new=1` is loaded as an existing note; the draft flow must not create a second row for the same ID.
- Clearing both fields on an existing note saves an empty note (displayed as “Untitled”); it does not silently delete the note. Deletion is explicit via the 3-dot menu.

### Existence and stale data

A note is displayed or opened only after a successful load by ID. The same rule applies to list taps, folder taps, deep links, widget taps, and notification taps.

- The local SQLite store is the authoritative on-device source. The in-memory snapshot is a cache: lists render from the latest full snapshot of `notes` and `folders`, never from navigation params, stale list props, widget payloads, or notification payloads.
- `loadNote(id)` returns `null` when the row does not exist and throws only on a real read failure. It must never fabricate a note.
- If a note load returns `null` or fails:
    1. Do not render a placeholder note, editor, or stale cached note.
    2. Show a short message (“Note no longer exists” or “Couldn’t load note”).
    3. Replace the current route with `/`.
    4. Re-read the full `notes` + `folders` snapshot from the local cache and replace the in-memory snapshot atomically.
    5. Remove the invalid ID so it is no longer listed or selectable.
- If the snapshot refresh also fails, stay on Files with an error/retry state; never show unvalidated notes.
- A missing folder follows the same redirect-and-refresh rule for the folder tree and contained notes.
- Deleting a note or folder, or cascading a folder, must update the snapshot before or together with navigation so deleted rows cannot be tapped.
- If a note disappears while its editor is open (deleted elsewhere, or a save/update reports the row is gone), cancel pending auto-save, refresh the snapshot, and exit to `/`; do not recreate the note.
- `new=1` is the only exemption: a missing ID is a valid draft. If a row already exists for a `new=1` ID, load it as an existing note.

## Note model

```ts
export type Note = {
    id: string; // UUID
    title: string;
    content: string; // canonical term; do not call it "description"
    folderId: string | null; // null = root
    important: boolean; // star / important flag
    reminderAt: string | null; // ISO timestamp; non-null = reminder enabled
    reminderNotificationId: string | null; // for cancelling the OS notification
    metadata: {
        createdAt: string;
        updatedAt: string;
    };
};
```

- `content` is the canonical field name. “Description” is not used in code or docs.
- `important` belongs to the note model and is toggled by the bar’s star action.
- `reminderAt` plus `reminderNotificationId` are the reminder contract for task 09.
- No soft delete / trash. Delete is permanent after confirmation.
- UUIDs are URL-safe and stable for deep links, widgets, and notifications.
- `loadNote` is the existence check: it returns `Promise<Note | null>` (`null` = missing; thrown error = read failure) and never fabricates a note.

## Folder model

Folders are a **separate table**, not a path string on the note.

```ts
export type Folder = {
    id: string; // UUID
    name: string;
    parentId: string | null; // null = root-level folder
    metadata: {
        createdAt: string;
        updatedAt: string;
    };
};
```

- Nested folders and empty folders are allowed.
- A note points at a folder with `folderId`; `null` means the root.
- Folder URLs use the stable ID: `/folder/[id]`. Renaming a folder does not break links.
- Folder create/rename/move are UI modals, not routes. Moving a folder into itself or a descendant is rejected.
- Folder deletion:
    - Empty folder: normal confirmation, then delete.
    - Non-empty folder: **blocked by default** with a clear message.
    - Override (“Delete anyway”): cascade-delete all descendant folders and notes after a strong confirmation showing the counts. This is destructive and cannot be undone.
    - Cascade deletion must cancel reminders for every deleted note (task 09) and refresh the widget/lists (task 08/07).
- A folder that no longer exists redirects to `/` with a short message and refreshes the full notes/folders snapshot; deleted folder contents are not selectable.

## Navigation state machine

The bottom bar is the entire navigation/action surface. Native Stack headers are hidden. The bar reads the current route and a note-screen context, then renders one of these states:

| State | Contents |
|---|---|
| Tabs — Files (`/`) | Files / Calendar / Settings tabs, add button, Files action slot (static notes) |
| Tabs — Calendar (`/calendar`) | tabs, add button, calendar action slot (today) |
| Tabs — Settings (`/settings`) | tabs only; no add button, no action slot |
| Note — view (`/note/[id]`) | back, edit, reminder, star, 3-dot (delete) |
| Note — edit (`/note/[id]`, existing) | back (save + exit), done/check (save + switch to view), save status, reminder, star, 3-dot (delete) |
| Note — edit (new, before first save) | back, save status; after first save reveal done/reminder/star/3-dot with a transition |
| Folder (`/folder/[id]`) | back, new note in folder, new folder, rename folder, 3-dot (delete folder) |
| Static notes (`/static-notes`) | back, optional “copy to my notes” |

Rules:

- Tab taps use `router.replace` and the tab screens set `animation: "none"`; tabs do not grow the stack.
- The back control uses `router.canGoBack() ? router.back() : router.replace("/")`.
- A note or folder route must finish loading before note content or mutating actions are shown. On missing/error, replace with `/` and refresh the snapshot; the bar must not offer edit/star/reminder/delete for an unvalidated record.
- The note screen’s view/edit mode is local state, not a route change. The bar animates between states with Reanimated layout transitions and respects reduced-motion settings.
- Deleting a note while its editor is open must cancel pending auto-save and navigate back after the confirmed delete.
- Star/reminder toggles from the bar must not be overwritten by a stale editor snapshot; use partial updates or a shared note store.
- The bar is rendered outside the `Stack` in the root layout, inside a `View` with `flex: 1`; use `zIndex`/`elevation` on Android. Do not use `presentation: "modal"` for the note screen if the bar must stay visible.
- Screens need top safe-area handling (headers are hidden) and bottom content padding equal to the bar height. The editor also needs padding for the keyboard/compact bar.
- Compact keyboard mode hides the tab/add/action-slot controls. In note edit mode it keeps the back/done/save-status controls and moves secondary actions into the 3-dot menu if space is tight.

## Auto-save

- Debounced save while typing (recommended 500 ms), plus a flush on blur, back, unmount, and app background.
- Save status is shown in the bar: “Saving…”, “Saved HH:MM”, “Save failed — retry”.
- Because saves are debounced and flushed, iOS swipe-back and Android hardware back are safe; no full-screen navigation interception is required.
- A new note is only created after the first non-empty save. An existing note cleared to empty remains an empty note.
- Delete-while-editing suppresses pending saves.
- If a save/update reports that the row no longer exists, cancel pending saves, refresh the snapshot, and exit to `/`; never recreate a deleted note.
- Validation errors are shown without discarding the draft.

## Keyboard

Use `react-native-keyboard-controller`:

- Wrap the root layout in `KeyboardProvider`.
- Use `KeyboardStickyView` / the Reanimated keyboard hooks for the floating bar and compact mode.
- Use `KeyboardAwareScrollView` for the note editor.
- Do not add the keyboard height on top of an already-resized window or double-count the safe-area bottom inset.
- Web is best-effort; the native keyboard behavior is the priority.

## Codebase structure

- `app/` — one file per route; route files stay thin and delegate UI/data work to components/models.
- `components/` — shared UI; put the floating bar under `components/nav/` when it grows beyond one file.
- `constants/` — navigation config (`nav.ts`), theme tokens (`theme.ts`), and other static config.
- `models/` — shared types and data access (`note.ts`, `folder.ts`); screens never import SQLite directly.
- `hooks/` — shared hooks (keyboard/bar insets, save status, note-screen state).
- `__tests__/` — Jest unit/component/integration tests; never place tests in `app/`.
- `test/` — shared Jest setup.
- `.maestro/` — Maestro E2E flows (added with task 01).
- `agents/tasks/` — decision records and task scopes.
- `agents/testing.md` — cross-platform test strategy.
- `assets/` — images/fonts.
- Route files lowercase; components PascalCase; models/config camelCase. Keep route-specific logic in the screen only when it is not reusable.

## Tests first (TDD)

The cross-platform strategy lives in [../testing.md](../testing.md). The short version:

- Every task adds its tests **before** implementation and leaves `npm test`, `npm run typecheck`, and `npm run lint` green.
- Jest 30 + `jest-expo` + RNTL 14 run in two projects (`ios`, `android`); tests live in `__tests__/`.
- Unit/component tests cover shared logic, route/state transitions, accessibility, and style tokens. They do not prove native rendering.
- Existence/stale-data tests cover `null` and read-failure loads, redirect to `/`, an atomic full-snapshot refresh, removal of invalid IDs, the `new=1` exemption, and widget/notification deep links to deleted notes.
- The full cross-platform smoke/E2E suite, visual baselines, notification delivery, widget verification, and build matrix are **task 12**.
- Maestro is the primary E2E driver for real Android emulator and iOS simulator flows, deep links, permissions, notifications, and screenshot/view-shot comparisons.
- Widgets, notification delivery, keyboard insets, and physical-device behavior need native tests and a manual device pass. Expo Go is fine for fast UI work; use a development/EAS build for native config and extensions.
- Platform-native tests are required for widgets: XCUITest/WidgetKit snapshots on iOS and Robolectric/Paparazzi/AppWidgetHost tests on Android.

## Platform scope

- Android and iOS are the supported targets.
- Web should keep compiling, but web keyboard behavior, static export of dynamic routes, and SQLite-on-web are not blockers for this milestone.
- Dynamic routes (`/note/[id]`, `/folder/[id]`) may need `generateStaticParams` or a fallback if full web static export is added later.

## Icons

Use the existing `IconSymbol` wrapper and extend its SF Symbol → Material Icons mapping. Do not mix raw SF Symbol names with raw Material Icons names.

| Purpose | SF Symbol | Material Icons |
|---|---|---|
| Files tab | `house.fill` / `house` | `home` |
| Calendar tab | `calendar` | `calendar-month` |
| Settings tab | `gearshape.fill` / `gearshape` | `settings` |
| Add note | `plus` | `add` |
| Back | `chevron.left` | `chevron-left` |
| Edit | `pencil` | `edit` |
| Done | `checkmark` | `check` |
| Reminder | `bell` / `bell.fill` | `notifications` / `notifications-active` |
| Star | `star` / `star.fill` | `star-border` / `star` |
| More | `ellipsis` | `more-horiz` |
| Delete | `trash` | `delete` |
| Folder | `folder` | `folder` |
| New folder | `folder.badge.plus` | `create-new-folder` |
| New note | `square.and.pencil` | `edit-note` |
| Static notes | `doc.text` | `description` |

## Task ownership matrix

| Concern | Owner |
|---|---|
| Route map, models, nav state machine, platform scope | 00 (this file) |
| Root Stack, floating bar shell, route files, tab replacement | 01 |
| Visual system, bar transitions, theme/dark mode styling | 02 |
| Drag research (if adopted, coexist with the bar) | 03 |
| SQLite tables/migrations for `notes` and `folders`, full-snapshot reads, indexes, cascade transaction | 04 |
| Note + Folder CRUD, UUIDs, validation, nullable existence checks, cascade delete, reminder-cancel hook | 05 |
| Single `/note/[id]` screen, view/edit modes, auto-save, folder assignment, load-failure redirect/refresh | 06 |
| Files list, folder view, folder CRUD UI, note navigation from the latest snapshot, stale-ID pruning | 07 |
| Widget deep link to `/note/[id]`, stale-note fallback + snapshot refresh | 08 |
| Calendar tab, reminder picker, notifications, cancellation on delete, missing-note deep-link guard | 09 |
| `/static-notes` screen and Files action-slot entry | 10 |
| `/settings` tab, theme toggle, defaults, about | 11 |
| Test strategy, Jest/RNTL setup, E2E/native matrix | 00 setup + `agents/testing.md`; every task owns its tests |
| CI pipeline: tests + Android APK + iOS simulator build | 12 |
| Store deployment: signing, TestFlight/Play, rollout | 13 |

## Terminology

- **Files** — the root notes/folders tab (`/`).
- **Folder** — a row in the folder table; nested via `parentId`.
- **Note screen** — `/note/[id]`; has **view mode** and **edit mode**.
- **Static notes** — read-only sample notes at `/static-notes`.
- **Calendar** — `/calendar`; month grid plus selected-day reminders/notes.
- **Settings** — `/settings`.
- **Snapshot (cache)** — the latest full read of `notes` and `folders` used to render lists. SQLite is authoritative; the in-memory snapshot is replaced atomically after every refresh.
- **Existence guard** — the shared load-note/load-folder check that routes to `/` and refreshes the snapshot when a record is missing or unreadable.

## Acceptance criteria for task 00

- This decision record exists and is referenced by `agents/AGENT.md`.
- `constants/nav.ts` defines the routes, tabs, note modes, and action sets.
- `models/note.ts` and `models/folder.ts` define the shared types above.
- Empty route stubs exist for the new routes; task 01 replaces `(tabs)`/`add` and implements the bar.
- `react-native-keyboard-controller` is installed and `KeyboardProvider` is mounted in the root layout.
- `IconSymbol` mappings include the icons above.
- `jest.config.js`, `test/setup.ts`, and the foundation tests exist; `npm test` passes on both `ios` and `android` projects.
- `models/note.ts` and `models/folder.ts` expose nullable load contracts; no stub fabricates a note or folder.
- `agents/testing.md` documents the unit, E2E, visual, notification, and widget test strategy.
- Every implementation task file (00–12) contains a “Tests first” section; deployment task 13 is gated by task 12’s suite.
