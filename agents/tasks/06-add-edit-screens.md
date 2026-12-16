# Task 06 — Note screen (view/edit)

Implement the single note screen at `/note/[id]`. `app/add.tsx` is removed; its inputs move into this screen. The screen is used for both new and existing notes:

- New note: the add button generates a UUID and navigates to `/note/<uuid>?new=1` (plus `&folderId=<id>` when adding inside a folder). It starts in **edit mode**.
- Existing note: `/note/<id>` starts in **view mode**. The floating bar’s edit icon switches to edit mode in place; the done/check icon saves and returns to view mode.
- The bottom bar is the only control surface. Publish `NoteBarState` (from `constants/nav.ts`) so the bar can render back, edit/done, save status, reminder, star, and the 3-dot menu.

Behavior:

- Debounced auto-save (~500 ms) while typing, with a flush on blur, back, unmount, and app background.
- Save status in the bar: “Saving…”, “Saved HH:MM”, “Save failed — retry”. Do not discard the draft on failure.
- A new note is created only after the first non-empty save; clear `new=1` after the first successful save so re-entry defaults to view mode.
- An empty new note exits without creating a row. An existing note cleared to empty is saved as an empty note (“Untitled”); deletion is explicit via the 3-dot menu.
- Delete while editing confirms, cancels pending saves, cancels the reminder (task 09), and navigates back.
- Folder assignment: the editor can show/change the note’s folder; new notes inherit the folder from `folderId`.
- Use `KeyboardAwareScrollView` from `react-native-keyboard-controller` and the shared compact-bar behavior. Do not stack a second `KeyboardAvoidingView`.
- Animate the view/edit transition and bar state with Reanimated; respect reduced motion.
- Load existing notes by ID before rendering. While loading, show a loading state and do not enable note actions.
- A missing note without `new=1` is never rendered: show a short message, `router.replace("/")`, and re-read the full notes/folders snapshot so the invalid ID is removed from the lists. A read failure follows the same path with a “Couldn’t load note” message.
- A missing note with `new=1` is a valid draft. If a row already exists for that ID, load it as an existing note instead of overwriting it.
- If a save/update reports that the row is gone, cancel pending autosave, refresh the snapshot, and exit to `/`; do not recreate the note.

## Tests first (TDD)

- **Unit (fake timers):** debounce saves after the delay; flush on blur/back/unmount/background; save-status transitions (`saving` → `saved` with time, `error` with retry); empty-new-note discard; first non-empty save creates the row and clears `new=1`; delete cancels pending saves; partial star/reminder updates are preserved.
- **Component (RNTL):** new note starts in edit; existing note starts in view; edit/done switches modes; typing shows save status; failed save retains the draft; delete confirmation; folder assignment; missing/read-failed note redirects to Files and calls the snapshot refresh without rendering stale content.
- **Router integration:** `/note/[id]` deep link in view mode, `?new=1` in edit mode, `?folderId=` inheritance, clearing `new=1` after save, and a deleted-note deep link landing on `/` with refreshed lists.
- **Existence tests:** `new=1` missing ID starts a draft; `new=1` existing ID loads the existing note; a late autosave after deletion does not recreate the note.
- **Smoke hand-off:** create/edit/delete, relaunch persistence, keyboard, and screenshots are task 12.
- **Manual/native during development:** keyboard avoidance, caret visibility, iOS swipe-back, Android hardware back.
