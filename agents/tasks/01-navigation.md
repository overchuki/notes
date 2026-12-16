# Task 01 — Navigation shell (decided)

## Context

Current routing is the untouched Expo template: a root `Stack` in `app/_layout.tsx`, a `(tabs)` group holding the Home/Explore template tabs, and a standalone `app/add.tsx`. Nothing is persisted yet (`models/note.ts` has TODO stubs). This task builds the navigation shell and stub screens; feature behavior belongs to tasks 06/07/09/10/11.

The foundational decisions live in [00-foundations.md](./00-foundations.md). This file covers the navigation implementation.

## Stack vs tabs

- **Stack** (expo-router `Stack`): screens are pushed; back affordance and per-screen options; good for folder drill-down and the note screen.
- **Tabs** (expo-router `Tabs`): sibling screens; switching does not push/pop; each tab can own an inner stack.
- **A `(tabs)` group** is only a file-system route group; the `_layout.tsx` inside it decides the navigator.

## Decision

Use a **root Stack + a custom floating bottom bar**. The bar is rendered outside the `Stack`, stays visible over pushed screens, and changes state based on the current route and the note screen’s view/edit mode.

Rejected: keeping the `(tabs)` group with the default `Tabs` navigator, because the floating bar, add button, action slot, and dynamic note states cannot be expressed as native tabs.

Consequence: the `(tabs)` group is removed. `app/(tabs)/_layout.tsx`, `app/(tabs)/index.tsx`, and `app/(tabs)/explore.tsx` are deleted/replaced. `app/add.tsx` is also deleted; its functionality moves to `/note/[id]`.

## Route definitions

| Route | File | Screen / mode | Purpose | Stub task |
|---|---|---|---|---|
| `/` | `app/index.tsx` | Files tab | list notes and folders | 07 |
| `/calendar` | `app/calendar.tsx` | Calendar tab | real calendar + selected-day reminders/notes | 09 |
| `/settings` | `app/settings.tsx` | Settings tab | theme, defaults, about | 11 |
| `/note/[id]` | `app/note/[id].tsx` | Note screen | one route for new and existing notes; view/edit modes | 06 |
| `/folder/[id]` | `app/folder/[id].tsx` | Folder view | notes and subfolders | 07 |
| `/static-notes` | `app/static-notes.tsx` | Static notes | read-only samples from the Files action slot | 10 |

There is **no** `/note` create route, no `/notes/[id]`, no `/note/[id]/edit`, and no `/folders/[...path]`.

### New notes

- The add button generates a UUID and navigates to `/note/<uuid>?new=1` (plus `&folderId=<id>` when adding inside a folder).
- New notes start in edit mode; existing notes start in view mode.
- On the first successful save, clear the `new=1` parameter so re-entry defaults to view mode.
- An empty new note exits without creating a row. An existing note cleared to empty is saved as an empty note; deletion is explicit.

### Folders

Folders use a separate table and stable IDs, so the route is `/folder/[id]`. Nested folders are pushed as another `/folder/[id]`. Folder create/rename/move are modals. Deleting a non-empty folder is blocked by default; the override cascades after a strong confirmation.

## Bottom bar state machine

The bar is the entire control surface. It reads `usePathname()` and the note-screen state (`NoteBarState`: `noteId`, `mode`, `isNew`, `saveState`, `savedAt`) from `constants/nav.ts`. Native Stack headers are hidden.

| State | Contents |
|---|---|
| Files tab | Files / Calendar / Settings tabs, add button, Files action slot (static notes) |
| Calendar tab | tabs, add button, calendar action slot (today) |
| Settings tab | tabs only |
| Note — view | back, edit, reminder, star, 3-dot (delete) |
| Note — edit (existing) | back (save + exit), done/check (save + switch to view), save status, reminder, star, 3-dot (delete) |
| Note — edit (new, unsaved) | back, save status; after first save reveal done/reminder/star/3-dot |
| Folder | back, new note in folder, new folder, rename folder, 3-dot (delete folder) |
| Static notes | back, optional copy to my notes |

- The view/edit switch is local state, not a route change. Animate bar items with Reanimated layout transitions (`LinearTransition`, `FadeIn`/`FadeOut`) and respect reduced motion.
- Tabs use `router.replace` and set `animation: "none"` on the tab screens; tab taps do not grow the stack.
- Back uses `router.canGoBack() ? router.back() : router.replace("/")`.
- Delete-while-editing cancels pending auto-save, then navigates back after confirmation.
- Star/reminder toggles must use partial updates so a stale editor snapshot cannot overwrite them.

## Keyboard behavior

Use `react-native-keyboard-controller` (installed, Expo Go SDK 58):

- Root layout: `<KeyboardProvider>` wraps the app.
- Bar: `KeyboardStickyView` or the Reanimated keyboard hooks; switch to compact mode when the keyboard opens.
- Editor: `KeyboardAwareScrollView`.
- Compact mode hides tabs/add/action slot; in note edit it keeps back/done/save status and moves secondary actions into the 3-dot menu if needed.
- Do not double-count keyboard height + safe-area bottom. Do not stack a second `KeyboardAvoidingView` on top of the controller. Test Android edge-to-edge and iOS keyboard frame changes.
- Web keyboard behavior is best-effort.

## Layout requirements

- `app/_layout.tsx`: `KeyboardProvider` → `ThemeProvider` → `View style={{ flex: 1 }}` → `Stack` + `BottomNav`.
- Hide native headers (`headerShown: false`) and handle top safe-area insets in screens.
- Give scrollable screens bottom padding equal to the bar height; the editor needs extra padding for the keyboard/compact bar.
- Use `zIndex`/`elevation` on Android; avoid `presentation: "modal"` for the note screen.
- Use `constants/nav.ts` for tabs, routes, note modes, and action sets.

## Icons

Use `IconSymbol` (SF Symbols on iOS, Material Icons on Android/web) and extend `components/ui/icon-symbol.tsx`:

- Tabs: `house.fill`/`house`, `calendar`, `gearshape.fill`/`gearshape`.
- Add: `plus`.
- Back: `chevron.left`; edit: `pencil`; done: `checkmark`.
- Reminder: `bell`/`bell.fill`; star: `star`/`star.fill`; more: `ellipsis`; delete: `trash`.
- Folder: `folder`; new folder: `folder.badge.plus`; new note: `square.and.pencil`; static notes: `doc.text`.

## Files to change

- `app/_layout.tsx`: root `Stack`; declare `index`, `calendar`, `settings`, `note/[id]`, `folder/[id]`, `static-notes`; render `BottomNav` outside the `Stack`; mount `KeyboardProvider`.
- Delete `app/(tabs)/_layout.tsx`, `app/(tabs)/index.tsx`, `app/(tabs)/explore.tsx`, and `app/add.tsx`.
- Add `app/index.tsx`, `app/calendar.tsx`, `app/settings.tsx`, `app/note/[id].tsx`, `app/folder/[id].tsx`, `app/static-notes.tsx` with task comments.
- Add `components/BottomNav.tsx` (or split into `components/nav/`) with the state machine above.
- Add `constants/nav.ts` with routes, tabs, `NoteMode`, `NavMode`, and action sets.
- Extend `components/ui/icon-symbol.tsx` mappings.
- `app.json`: add `ios.bundleIdentifier` and `android.package` for development builds, Maestro, and native test targets.
- `.maestro/`: add the launch/navigation smoke flow.
- Move the existing dark-mode toggle from `app/(tabs)/index.tsx` to the Settings stub.
- Delete `components/HapticTab.tsx` if it is no longer used (or reuse it for bar haptics).
- Regenerate typed routes by running the Expo dev server after the route changes; `.expo/types/router.d.ts` is stale until then.

## Task mapping

- Files tab → task 07.
- Calendar tab → task 09 (real calendar + reminders).
- Settings tab → task 11.
- Note screen (`/note/[id]`) → task 06 (view/edit, auto-save, folder assignment).
- Folder view → task 07 / task 05 (folder CRUD).
- Static notes → task 10.
- Reminder button → task 09.
- Star/delete → task 05 (model CRUD) and task 06/07 (UI).
- Widget deep links → task 08.

## Tests first (TDD)

Add these before building the shell:

- **Unit:** a pure `resolveBarState(pathname, noteBarState)` helper returns the tab, note-view, note-edit, new-note, folder, and static-notes states; the back helper returns `replace("/")` when `canGoBack()` is false; tab targets are the three `NAV_TABS` routes.
- **Component (RNTL):** `BottomNav` renders tabs/add/Files slot on Files, the calendar slot on Calendar, and no add/slot on Settings; note view shows edit, note edit shows done, unsaved new note shows only back; folder and static-note states match `constants/nav.ts`; compact mode hides tabs/add/slot; every action has a stable `testID` and accessibility label.
- **Router integration (`expo-router/testing-library`):** `/` resolves to Files only after `(tabs)/index.tsx` is removed; tab taps use `replace` and do not grow the stack; back falls back safely from a deep link; `/note/[id]`, `/folder/[id]`, and `/static-notes` render their stubs.
- **Smoke hand-off:** add stable `testID`s and app IDs now; full navigation/keyboard smoke flows are task 12.
- **Manual:** safe-area top/bottom insets, sticky bar above the keyboard, caret visibility, Android hardware back, iOS swipe-back during development.

Add `ios.bundleIdentifier` and `android.package` to `app.json` so Maestro and development builds can identify the app, and put the smoke flow in `.maestro/`.

## Acceptance criteria

- All routes above exist and open without type/runtime errors.
- The `(tabs)` group and `app/add.tsx` are gone; no duplicate `/` route.
- The bar switches correctly between tabs, note view, note edit, new-note edit, folder, static-notes, and compact keyboard states.
- Tab taps replace without animation; back has a safe fallback.
- The bar stays above the keyboard and does not cover the editor caret or the last list item.
- The existing theme toggle is available in Settings.
- `npm run typecheck` passes after typed routes are regenerated.
- The task’s unit/component/router tests pass on both Jest projects, and the Maestro smoke flow passes on Android and iOS.
