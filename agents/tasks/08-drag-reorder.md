# Task 08 — Drag and reorder (notes and folders)

Scope note: this task replaces the former drag research task and is moved after task 07 (the home files view). It runs after task 07; it depends on task 04 storage (persisted order index) and on the task 07 list views (Files tab and folder views).

Ordering is required: both notes and folders get a persisted ordering that can be dragged to reorder.

## Library decision

Chosen: `react-native-gesture-handler` (~3.3.0, already installed) + `react-native-reanimated` (4.7.1, already installed) + `react-native-worklets` (0.13.3, already installed). No new packages; no community draggable package. Press-and-hold is built from gesture-handler gestures (long-press activation, pan for movement) with Reanimated for the drag preview animation; haptics come from `expo-haptics` (~58.0.8, already installed) on drag start, every move, and release. Version constraints: use the installed versions; do not add new dependencies (the additive order-index schema change belongs to task 04).

## Ordering model (persisted)

- Add a persisted order index to `notes` and `folders` (additive schema change; task 04 owns storage, but the field must exist before this task can run). Initial index = creation order; drag rewrites indices contiguously (0..n-1) within each list.
- Lists render by ascending order index.
- Same-list reordering is always allowed.
- Cross-list moves are allowed through drop targets (see below).

## Drag semantics (press-and-hold)

- Press-and-hold: a long press (about 500 ms) on a row arms the drag.
- While armed, moving the row reorders live (the dragged row's preview follows the hovered position; the order is not persisted until release).
- Release:
  - over or between rows: the dragged row is inserted at that position (snaps before the row below / after the row above);
  - over a folder row: the row is placed into that folder (cross-list move);
  - over the top-level entry (only in nested folder lists): the row is placed at the root (top level);
  - over a note: not a valid drop (the row snaps to its neighbors).
- A short tap without movement cancels the drag; the row's tap action (open note / open folder) works normally.
- Cancel (release outside any drop target, or a scroll gesture taking over) leaves the order unchanged; no persistence write.
- Haptics: `expo-haptics` on drag start, every move, and release.

## Drop targets and cross-list moves

- Same-list reorder: drag a row to a new position between rows.
- Drop over a folder row: the dragged note or folder is placed into that folder (note: `folderId` = folder id; folder: `parentId` = folder id). Folder moves still reject moving a folder into itself or a descendant (task 05 rules).
- Top-level entry: in the list of a nested folder (a folder whose `parentId` is not null), a synthetic top-level entry ("Top level") is shown; dropping a row there moves it to the root list (`folderId` = null for notes, `parentId` = null for folders).
- A row can never be dropped onto another note.

## Screen and gesture interactions

- Drag is enabled only on list screens: the Files tab (`/`) and folder views (`/folder/[id]`).
- The note detail screen (`/note/[id]`) keeps the native swipe-back gesture and has no drag; the note editor's text-selection gestures are unaffected because drag only arms on list rows.
- The floating bottom bar is never a drop target. List content bottom padding accounts for the bar's bottom inset (use `useBarInsets().screenBottomPadding`).
- Dragging near the top/bottom edge of the list scrolls the list (so more rows can be reached).

## Tests first (TDD)

- **Pure reorder/validation tests (new):** order index assignment and contiguous renumbering after a drag; stable ordering; no lost items; cross-list drop rules (note→folder, folder→folder with self/descendant rejection, top-level entry to root); note cannot be dropped onto a note.
- **Component (RNTL):** drag start (long press arms; short tap does not), move (live reorder preview while dragging), drop (between rows, over a folder, over the top-level entry), cancel (short tap, release outside, scroll cancel), haptics calls.
- Drag E2E (Detox preferred for precise gestures) and visual checks belong to task 12.

## Resolved scoping questions

1. Ordering model: persisted order index per note and per folder (additive schema change in task 04); drag rewrites indices contiguously.
2. Constraints: same-list reordering always allowed; cross-list moves only via drop targets (over a folder → into that folder; top-level entry in nested folder lists → to root); a row can never be dropped onto a note.
3. Library: react-native-gesture-handler + reanimated (installed), no new packages; version constraints = installed versions.
4. Drag start: press-and-hold (long press arms); release between rows snaps the row there; release over a folder places the row in that folder; release over the top-level entry places the row at root; release over a note is not a drop.
5. Haptics: expo-haptics on drag start, every move, and release.
6. Screens: drag only on list screens (Files tab and folder views); the note detail screen keeps swipe-back; the bar is never a drop target; list bottom padding accounts for the bar inset; dragging near list edges scrolls.
