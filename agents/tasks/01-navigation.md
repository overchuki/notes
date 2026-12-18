# Task 01 — Navigation shell (decided)

## Context

Current routing is the untouched Expo template: a root `Stack` in `app/_layout.tsx`, a `(tabs)` group holding the Home/Explore template tabs, and a standalone `app/add.tsx`. Nothing is persisted yet (`models/note.ts` has TODO stubs). This task builds the navigation shell and stub screens; feature behavior belongs to tasks 06/07/10/11.

The foundational decisions live in [00-foundations.md](./00-foundations.md). This file covers the navigation implementation.

## Stack vs tabs

- **Stack** (expo-router `Stack`): screens are pushed; back affordance and per-screen options; good for folder drill-down and the note screen.
- **Tabs** (expo-router `Tabs`): sibling screens; switching does not push/pop; each tab can own an inner stack.
- **A `(tabs)` group** is only a file-system route group; the `_layout.tsx` inside it decides the navigator.

## Decision

Use a **root Stack + a custom floating bottom bar**. The bar is rendered outside the `Stack`, stays visible over pushed screens, and changes state based on the current route and the note screen’s view/edit mode. It is a **fully rounded floating pill/capsule** with fully circular/rounded ends. The bar always renders **four equal-width slots**, regardless of route or action state, so its layout never shifts between screens.

Rejected: keeping the `(tabs)` group with the default `Tabs` navigator, because the floating bar, dynamic note states, overflow actions, and fixed four-slot layout cannot be expressed as native tabs.

Consequence: the `(tabs)` group is removed. `app/(tabs)/_layout.tsx`, `app/(tabs)/index.tsx`, and `app/(tabs)/explore.tsx` are deleted/replaced. `app/add.tsx` is also deleted; its functionality moves to the bar’s + button and `/note/[id]`. Static notes are removed from the plan and the navigation shell: there is no `/static-notes` route, screen, action slot, or bar state. There is no Add/create submenu and no folder-create action in the bar; root folder creation lives in the Files tab content (task 07).

## Route definitions

| Route | File | Screen / mode | Purpose | Stub task |
|---|---|---|---|---|
| `/` | `app/index.tsx` | Files tab | list notes and folders | 07 |
| `/calendar` | `app/calendar.tsx` | Calendar tab | real calendar + selected-day reminders/notes | 10 |
| `/settings` | `app/settings.tsx` | Settings tab | theme, defaults, about | 11 |
| `/note/[id]` | `app/note/[id].tsx` | Note screen | one route for new and existing notes; view/edit modes | 06 |
| `/folder/[id]` | `app/folder/[id].tsx` | Folder view | notes and subfolders | 07 |

There is **no** `/note` create route, no `/notes/[id]`, no `/note/[id]/edit`, no `/folders/[...path]`, and no `/static-notes` route.

### New notes

- The bar’s **+** button creates a new note immediately: it generates a UUID and navigates to `/note/<uuid>?new=1`. It is present as the fourth slot on Files, Calendar, and Settings, so creating a note works from every tab.
- Inside a folder, the folder bar’s explicit **New note in folder** action navigates to `/note/<uuid>?new=1&folderId=<id>`.
- New notes start in edit mode; existing notes start in view mode.
- On the first successful save, clear the `new=1` parameter so re-entry defaults to view mode.
- An empty new note exits without creating a row. An existing note cleared to empty is saved as an empty note; deletion is explicit.

### Folders

Folders use a separate table and stable IDs, so the route is `/folder/[id]`. Nested folders are pushed as another `/folder/[id]`. Folder create/rename/move are modals. Root folder creation is part of the Files tab content (task 07); a folder screen keeps its explicit New folder action for subfolders. Deleting a non-empty folder is blocked by default; the override cascades after a strong confirmation.

## Add (+) button

- The + button is the fourth slot on every tab bar state (Files, Calendar, Settings). It uses the same circular size as every other bar button, with a **filled circular** background around the `plus` icon and **no text label underneath**.
- Its accessible name is **New note**. Tapping it generates a UUID and pushes `/note/<uuid>?new=1` immediately — there is no submenu, no expansion, and no folder-creation option in the bar.
- **All buttons share one icon-only circular size** so nav and note bars have the same height. Action buttons (back, edit, done, reminder, more, new-note, new-folder) are filled circular buttons with a contrasting icon. Tab buttons are unfilled with a **faint filled circle behind the selected tab**; labels are accessibility-only (no text under buttons).
- Folder creation is handled by the Files tab content itself (root-level folders) and by the folder screen for subfolders (task 07).

## Bottom bar state machine

The bar is the entire control surface. It reads `usePathname()` and the note-screen state (`NoteBarState`: `noteId`, `mode`, `isNew`, `saveState`, `savedAt`) from `constants/nav.ts`. Native Stack headers are hidden.

| State | Four fixed slots |
|---|---|
| Tabs — Files (`/`) | Files / Calendar / Settings / + (new note) |
| Tabs — Calendar (`/calendar`) | Files / Calendar / Settings / + (new note) |
| Tabs — Settings (`/settings`) | Files / Calendar / Settings / + (new note) |
| Note — view (`/note/[id]`) | back, edit, reminder, 3-dot (star, delete) |
| Note — edit (`/note/[id]`, existing) | back (save + exit), done/check (save + switch to view), save status, 3-dot (reminder, star, delete) |
| Note — edit (new, before first save) | back, save status, two reserved empty slots; after first save reveal done + 3-dot (reminder, star, delete) |
| Folder (`/folder/[id]`) | back, new note in folder, new folder, 3-dot (rename folder, delete folder) |

Rules:

- The floating bar is a fully rounded capsule/pill (fully rounded ends, e.g. `borderRadius: 999`).
- The bar is narrower and taller: side margins are `NAV_BAR_HORIZONTAL_MARGIN = 40`. Uniform padding (`NAV_BAR_PADDING = 6`) plus a 52pt button makes the height 64pt. Nav and note modes use the same button size, so the bar height never changes between them.
- The bar sits a little farther from the bottom edge: its bottom margin is `getBarBottomMargin(insets.bottom) = Math.max(insets.bottom, 8) + NAV_BAR_BOTTOM_OFFSET` (`NAV_BAR_BOTTOM_OFFSET = 8`).
- When the keyboard opens, the bar keeps the same buttons/layout but animates smoothly to half height: `NAV_BAR_COMPACT_HEIGHT = 32`, with padding (`3`), buttons (`26`), and icons (`13`) all scaled by half. Its bottom offset becomes minimal (`NAV_BAR_KEYBOARD_BOTTOM_MARGIN = 4`). The size/offset styles interpolate directly from the keyboard controller's Reanimated `progress` shared value, so both shrinking and growing start immediately as the keyboard begins moving (no delay waiting for `isVisible` to flip).
- The outer buttons are inset from the rounded ends by exactly `NAV_BAR_PADDING`, giving each outer circle even padding around its edge; inner buttons are distributed with equal gaps. The bar has uniform padding (`top = right = bottom = left = 6`).
- The bar **always has four equal-width slots**: tabs, +, note/folder actions, save status, and reserved empty slots all share the same row and flex sizing. Extra actions live in the 3-dot overflow menu, so the number and widths of bar slots never change between pages.
- Every button has the same 52pt circular size, is centered in its position, and is distributed evenly across the bar with the outer buttons inset by the bar padding. No action button is displaced or smaller than a tab, and left/right edge padding matches.
- All bar action buttons (back, edit, done, reminder, more, folder actions) are filled circular buttons matching +. Tab buttons are icon-only and unfilled, with a faint tinted filled circle behind the selected tab. No bar button has text underneath.
- The scene slide is clipped to the bar's inner content area so buttons cannot render outside the floating capsule; the overflow menu sits outside that clip and still opens upward.
- Tab buttons live in the first three slots on every tab route (including Settings); the + button is always the fourth slot, even on Calendar and Settings. There is no calendar action slot in the bar; calendar's Today control belongs in the Calendar screen content (task 10).
- The bar stays mounted when switching screens/tabs — don't key-remount or fade every item, which caused flashing. `BottomNav` reads the scene (`tabs`/`note`/`folder`) and only changes its scene row with a horizontal slide animation: forward navigation (adding/opening a note) slides the outgoing bar content left and slides the incoming note bar (starting with the filled back button) in from the right; pressing back reverses it (outgoing note bar right, incoming tabs from the left). Scene-internal updates (tab switches, note view/edit, save status) update in place. Respect reduced motion.
- The view/edit switch is local state, not a route change.
- Tabs use `router.replace` and set `animation: "none"` on the tab screens; tab taps do not grow the stack.
- Back uses `router.canGoBack() ? router.back() : router.replace("/")`.
- Delete-while-editing cancels pending auto-save, then navigates back after confirmation.
- Star/reminder toggles must use partial updates so a stale editor snapshot cannot overwrite them.

## Keyboard behavior

Use `react-native-keyboard-controller` (installed, Expo Go SDK 58):

- Root layout: `<KeyboardProvider>` wraps the app.
- Bar: `KeyboardStickyView` plus `useReanimatedKeyboardAnimation().progress`; the bar keeps the same buttons/layout and interpolates directly with keyboard movement to half height (32pt), half-size padding/buttons/icons, and a minimal 4pt bottom offset, so closing starts expanding immediately.
- Editor: `KeyboardAwareScrollView`.
- Keeping the same buttons means the tab bar (including tabs and +) stays visible on tab routes; note edit keeps the four-slot layout with back/done/save status/3-dot; an unsaved new note keeps back/save status with reserved slots; folder routes keep their four slots. Nothing is hidden or swapped to a different action set.
- Do not double-count keyboard height + safe-area bottom. Do not stack a second `KeyboardAvoidingView` on top of the controller. Test Android edge-to-edge and iOS keyboard frame changes.
- Web keyboard behavior is best-effort.

## Layout requirements

- `app/_layout.tsx`: `KeyboardProvider` → `ThemeProvider` → `View style={{ flex: 1 }}` → `Stack` + `BottomNav`.
- Hide native headers (`headerShown: false`) and handle top safe-area insets in screens.
- Render the bar as a fully rounded floating pill with a fixed four-slot row; never grow/collapse the bar or change slot counts for route/action states. Keep the bar mounted across screen changes and avoid fade/remount flashes.
- Padding: one uniform value on all four sides (`NAV_BAR_PADDING = 6`); top equals right/bottom/left and the outer buttons keep even padding around their circles at the rounded ends.
- Button size: every tab/action/+ button uses `NAV_BAR_BUTTON_SIZE = 52` with `NAV_BAR_ICON_SIZE = 26`, giving a 64pt bar in both nav and note modes. Buttons are icon-only; tabs get a faint tinted circle when selected, actions and + are strongly filled.
- + button: same size as every other bar button, filled circular style around `plus`, no label underneath; tapping creates a new note immediately.
- Scene transitions are clipped inside the bar so the slide never leaks buttons outside the capsule, and use a consistent 140ms duration to avoid choppy motion.
- Bar row: every slot takes an equal share of the bar width and centers its button, with overflow menu items accessible from the 3-dot slot. Animate only scene changes with the forward/back slide transition.
- Give scrollable screens bottom padding equal to the bar height plus its bottom offset; the editor uses the smaller half-height bar and minimal keyboard offset when the keyboard is open.
- Use `zIndex`/`elevation` on Android; avoid `presentation: "modal"` for the note screen.
- Use `constants/nav.ts` for tabs, routes, note modes, action sets, slot count, and test IDs; omit static-notes and bar action-slot configuration.

## Icons

Use `IconSymbol` (SF Symbols on iOS, Material Icons on Android/web) and extend `components/ui/icon-symbol.tsx`:

- Tabs: `house.fill`/`house`, `calendar`, `gearshape.fill`/`gearshape`.
- + action: `plus`.
- Back: `chevron.left`; edit: `pencil`; done: `checkmark`.
- Reminder: `bell`/`bell.fill`; star: `star`/`star.fill`; more: `ellipsis`; delete: `trash`.
- Folder: `folder`; new folder: `folder.badge.plus`; new note in folder: `square.and.pencil`.

## Files to change

- `app/_layout.tsx`: root `Stack`; declare `index`, `calendar`, `settings`, `note/[id]`, `folder/[id]`; render `BottomNav` outside the `Stack`; mount `KeyboardProvider`.
- Delete `app/(tabs)/_layout.tsx`, `app/(tabs)/index.tsx`, `app/(tabs)/explore.tsx`, `app/add.tsx`, and any `app/static-notes.tsx` stub/route.
- Add `app/index.tsx`, `app/calendar.tsx`, `app/settings.tsx`, `app/note/[id].tsx`, `app/folder/[id].tsx` with task comments.
- Add `components/BottomNav.tsx` (or split into `components/nav/`) with the state machine above, including the fixed four-slot layout, overflow menu, rounded pill, equal-sized circular buttons, faint selected-tab fill, filled action/+ buttons, scene slide animations, and uniform padding.
- Add `constants/nav.ts` with routes, tabs, `NoteMode`, `NavMode`, action sets, slot count, and test IDs; omit static-notes routes/modes/actions and bar action slots.
- Extend `components/ui/icon-symbol.tsx` mappings (removing `doc.text` if present; no expanded caret needed).
- `app.json`: add `ios.bundleIdentifier` and `android.package` for development builds, Maestro, and native test targets.
- `.maestro/`: add the launch/navigation smoke flow.
- Move the existing dark-mode toggle from `app/(tabs)/index.tsx` to the Settings stub.
- Delete `components/HapticTab.tsx` if it is no longer used (or reuse it for bar haptics).
- Regenerate typed routes by running the Expo dev server after the route changes; `.expo/types/router.d.ts` is stale until then.

## Task mapping

- Files tab → task 07 (including root folder creation in the Files content).
- Calendar tab → task 10 (real calendar + reminders, including Today control in content).
- Settings tab → task 11.
- Note screen (`/note/[id]`) → task 06 (view/edit, auto-save, folder assignment).
- Folder view → task 07 / task 05 (folder CRUD, including New folder for subfolders).
- Reminder button → task 10.
- Star/delete → task 05 (model CRUD) and task 06/07 (UI).
- Widget deep links → task 09.

## Tests first (TDD)

Add these before building the shell:

- **Unit:** a pure `resolveBarState(pathname, noteBarState)` helper returns the tab, note-view, note-edit, new-note, and folder states (no static-notes state); all three tab states expose the + action; back helper returns `replace("/")` when `canGoBack()` is false; tab targets are the three `NAV_TABS` routes; fixed slot count is 4.
- **Component (RNTL):** `BottomNav` renders four evenly distributed buttons on every tab including Files, Calendar, and Settings; every tab/action/+ button has the same 52pt circular size; + is always the fourth position with a filled circular background and no text label, and pressing it pushes the UUID `/note/...?new=1` route immediately (on Files, Calendar, and Settings) with no submenu and no folder action. The selected tab has a faint filled circle; back and all bar action buttons have the strong filled circular style. Note view shows back/edit/reminder + overflow with star/delete; note edit shows back/done/save status + overflow with reminder/star/delete; unsaved new note shows back/save status with reserved slots; folder shows back/new-note/new-folder + overflow with rename/delete; every state keeps four slots and the same bar height; keyboard mode keeps the same buttons (tabs/+ stay visible, edit/folder slots unchanged) while halving bar height, padding, buttons, icons, and animating to a minimal bottom offset; every action has a stable `testID` and accessibility label. Assert the bar is fully rounded, padding matches on all sides, the bottom offset sits farther out than the safe-area inset, tab switches do not remount/flash the bar, forward navigation enters from the right with the old content exiting left, and back reverses that motion.
- **Router integration (`expo-router/testing-library`):** `/` resolves to Files only after `(tabs)/index.tsx` is removed; tab taps use `replace` and do not grow the stack; + creates a note from Files, Calendar, and Settings; back falls back safely from a deep link; `/note/[id]` and `/folder/[id]` render their stubs; `/static-notes` is not registered.
- **Smoke hand-off:** add stable `testID`s and app IDs now; full navigation/keyboard smoke flows are task 12.
- **Manual:** safe-area top/bottom insets, bottom offset slightly larger than the safe area, fully rounded bar, four equal slots with no layout shift, one equal button size and bar height in nav/note modes, faint selected-tab circle, symmetric rounded edge padding, filled back/action buttons, no flash when switching tabs/screens, forward slide-left / enter-from-right on + and reverse on back, sticky bar above the keyboard smoothly shrinking to half height with minimal offset, caret visibility, Android hardware back, iOS swipe-back during development.

Add `ios.bundleIdentifier` and `android.package` to `app.json` so Maestro and development builds can identify the app, and put the smoke flow in `.maestro/`.

## Acceptance criteria

- All routes above exist and open without type/runtime errors; `/static-notes` is not registered.
- The `(tabs)` group and `app/add.tsx` are gone; no duplicate `/` route.
- The bar switches correctly between tabs, note view, note edit, new-note edit, and folder states, and smoothly halves in height with the same buttons when the keyboard is open.
- The floating bar is fully rounded and always renders four equal-width centered slots, with no shift in item count or width between routes/states.
- Files, Calendar, and Settings tabs all show the fourth-slot + button; pressing it creates a new note immediately with a UUID `/note/...?new=1` route and shows no submenu.
- The + button uses the same 52pt circular size as every other icon-only bar button, with a filled background and `plus` icon and no label underneath; back and every other bar action button use the same filled circular style, and tab buttons get a faint filled circle when selected.
- The bar is narrower with reduced uniform padding, evenly distributed buttons, and the outer buttons inset so their circles keep even padding at both rounded ends; nav and note bars share the same height, and scene slides stay clipped inside the bar.
- Switching screens/tabs does not flash or remount the bar; scene transitions slide left/forward and reverse on back.
- Folder creation is not in the bar; root folder creation is owned by Files tab content (task 07).
- Tab taps replace without animation; back has a safe fallback.
- The bar stays above the keyboard and does not cover the editor caret or the last list item.
- The existing theme toggle is available in Settings.
- `npm run typecheck` passes after typed routes are regenerated.
- The task’s unit/component/router tests pass on both Jest projects, and the Maestro smoke flow passes on Android and iOS.
