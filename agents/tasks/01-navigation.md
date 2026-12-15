# Task 01 — Navigation replan (decided)

## Context

Current routing is the untouched Expo template: root `Stack` in `app/_layout.tsx`, a `(tabs)` group holding the Home/Explore template tabs, and a standalone `app/add.tsx`. Nothing is persisted yet (`models/note.ts` has TODO stubs), so this task only defines the navigation structure: routes, the bottom-menu behavior, and stub pages.

## Stack vs "tabs group" — what the terms actually mean

- **Stack** (React Navigation / expo-router `Stack`): screens are *pushed* on a stack. Pushing gives a back affordance (back button / hardware back) and per-screen options (title, header visibility). Typical for flows: list → add note → edit note → detail.
- **Tabs** (expo-router `Tabs` / bottom-tabs navigator): screens are *siblings*; switching tabs does not push/pop. Each tab can have its own inner stack for drill-down.
- **A "(tabs)" group** is only a file-system route group (a URL namespace). It does not create a navigator by itself; the actual navigator is decided by the `_layout.tsx` inside the group.

## Decision

Use a **Stack root + a custom floating bottom menu**. Rationale:

- The bottom menu must stay visible on *pushed* screens (add/edit note, folder drill-down) and switch to an "informational" mode there (back button + save status / actions). A native Tabs navigator would not do that.
- The note tree is file-like: entering a folder / note detail must feel like stack navigation (back button), while the bar still offers the tab buttons.
- Tab switching is then done by the custom bar via router navigation (`router.navigate` / `Link`), not by the tab navigator.

Rejected: keeping the `(tabs)` group with the default `Tabs` navigator, because the floating menu, the add button, the action slot, and the informational mode for the add/edit screen cannot be expressed as native tabs.

Consequence: the `(tabs)` group is removed. `app/(tabs)/_layout.tsx` and the template tab screens (`Home`, `Explore`) are deleted/replaced.

## Route definitions

| Route | File | Screen | Purpose | Stub task |
|---|---|---|---|---|
| `/` | `app/index.tsx` | Files tab (default selected) | list of notes / folders | task 07 (view notes) |
| `/calendar` | `app/calendar.tsx` | Calendar tab | calendar view | task 09 (reminders / calendar) |
| `/settings` | `app/settings.tsx` | Settings tab | settings | settings page task |
| `/note` | `app/note.tsx` | Add/Edit screen, create mode | create a note | task 06 |
| `/note/[id]` | `app/note/[id].tsx` | Add/Edit screen, edit mode (same screen component) | edit an existing note | task 06 |
| `/folders/[...path]` | `app/folders/[...path].tsx` | Folder view (file-like drill-down, supports nested folders) | browse a folder's contents | task 07 / task 04 (storage) |
| `/notes/[id]` | `app/notes/[id].tsx` | Note detail | view a note | task 07 |

The folder route uses a catch-all (`[...path]`), so nested folders are supported (e.g. `/folders/A/B/C` matches with `path = "A/B/C"`).

The add/edit screen is **one and the same**: a single screen component is used for both create mode (`/note`) and edit mode (`/note/[id]`); the route only changes whether an existing note id is passed.

Add/edit behavior: a note is **only discarded if the screen is exited and both title and description are empty**; if a value is entered in either (title or description), the note is **saved automatically** (task 06 wires the actual save).

## Bottom menu (floating, custom)

New component, e.g. `components/BottomNav.tsx`, rendered in the root layout outside the `Stack` (absolutely positioned at the bottom). It reads the current route with `usePathname()`:

- If the current route is a tab route (`/`, `/calendar`, `/settings`): render the tab buttons (Files default selected, Calendar, Settings), the add button (`+`, route `/note`), and an "action" slot.
- Otherwise (any pushed route: `/note`, `/note/[id]`, `/folders/[...path]`, `/notes/[id]`) the menu is in **informational mode**: it shows a back button (`router.back()`) instead of the tab buttons, plus a set of actions:
  - a **reminder button** (toggles the note's reminder option; reminder scheduling itself is task 09), and
  - a **3-dot menu** that expands to "delete" and "star" (toggles the note's "important" flag; the star/important field belongs to the note model, task 05), and the menu definition is data-driven so new actions can be added easily (easily expanded).

The tab layout (tabs, add button, action slot, order) is defined in a config module, e.g. `constants/nav.ts`:

```ts
export const navConfig = {
  tabs: [
    { id: "files", label: "Files", route: "/" },
    { id: "calendar", label: "Calendar", route: "/calendar" },
    { id: "settings", label: "Settings", route: "/settings" },
  ],
  add: { label: "+", route: "/note" },
  actionSlot: { id: "action", label: "Action" }, // slot for custom actions
};
```

This config is the seam for user-preference customization later.

## Icons

Use `@expo/vector-icons` (already a dependency). Suggested icons:

- Tab buttons: Files → `house.fill`, Calendar → `calendar.fill`, Settings → `settings.fill` (unselected: outline variants).
- Add button: `plus`.
- Action slot: `ellipsis` (three dots) or a custom app action glyph.
- Informational mode:
  - Back button: `chevron.left`.
  - Reminder button: `notifications` (or `alarm`), with a distinct color when the note has a reminder enabled.
  - 3-dot menu: `more-vert`; expanded items: `delete` (red) and `star` (filled when the note is important).

In compact (keyboard-open) mode only the info-mode icons are shown; the tab buttons and the add button are hidden.

## Keyboard behavior

When the on-screen keyboard opens (e.g. while typing in the add/edit note title or description), options for the floating bottom menu:

1. **Keep the bar at the bottom**; the keyboard covers it (bad for this design, since the info actions would be unreachable).
2. **Move the bar above the keyboard**: compute the bar's `bottom` as `safe-area bottom + keyboard height` (via `Keyboard` events: `keyboardDidShow` / `keyboardDidHide`, or `react-native-keyboard-aware-scroll-view`, already a dependency).
3. **Minimize the bar to a sliver of just the "info" piece above the keyboard**: when a keyboard is open, the bar drops the tab buttons, the add button, and the action slot, leaving only the informational actions (back button, reminder button, 3-dot menu, plus the save status text where applicable on the edit route), and is positioned directly above the keyboard.

Recommended: option 3 — it matches the existing "informational mode" concept (the bar shows only the info actions on pushed screens anyway) and keeps the most relevant controls reachable while typing. Implementation: track keyboard height with a small hook (e.g. `useKeyboardHeight()` built on `Keyboard.addEventListener('keyboardDidShow'/'keyboardDidHide')`), and have `BottomNav` switch to a "compact" mode when the keyboard is open (hide tab buttons + add button + action slot).

## Files to change

- `app/_layout.tsx`: root `Stack`; declare screens for `index`, `calendar`, `settings`, `note`, `note/[id]`, `folders/[...path]`, `notes/[id]`; render the custom bottom menu outside the `Stack` so it floats over pushed screens.
- Delete `app/(tabs)/_layout.tsx`, `app/(tabs)/index.tsx`, `app/(tabs)/explore.tsx` (the `(tabs)` group is removed).
- `app/index.tsx` (Files stub), `app/calendar.tsx`, `app/settings.tsx`: new stub tab screens. Each stub page carries a task comment, e.g. `// TASK: create the Files page (task 07)`.
- `app/note.tsx` and `app/note/[id].tsx`: the shared add/edit screen (create/edit mode); task 06 implements the title/description state, validation, auto-save on exit, and the discard rule above.
- New stubs: `app/folders/[...path].tsx`, `app/notes/[id].tsx`. These routes also show the informational mode of the bottom menu (back button + reminder button + expandable 3-dot menu), not just the edit screen.
- The edit mode (`/note/[id]`) additionally shows the save status in the bottom menu: "saving..." while changes are being saved and "Changed saved at HH:MM" once saved (driven by a save-status in a context; task 06 wires the real save).

## Stub → task mapping

- Files tab stub → task 07 (view notes / folder browsing).
- Calendar tab stub → task 09 (reminders / calendar).
- Settings tab stub → settings page task (to be defined).
- Add/Edit note screen (`/note`, `/note/[id]`) → task 06 (one shared screen; auto-save rule and discard rule included here, real save flow in task 06).
- Folder view stub → task 07 / task 04.
- Note detail stub → task 07.
- Informational-mode actions (reminder button, 3-dot menu with delete/star) → task 09 (reminder) and the note model/important flag (task 05); delete requires task 05 CRUD.
