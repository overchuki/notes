# Task 06 — Note screen (view/edit)

Implement the single note screen at `/note/[id]`. `app/add.tsx` is removed; its inputs move into this screen. The screen is used for both new and existing notes:

- New note: the bar’s **+** button generates a UUID and navigates to `/note/<uuid>?new=1` (plus `&folderId=<id>` when adding from a folder). It starts in **edit mode**.
- Existing note: `/note/<id>` starts in **view mode**. The floating bar’s edit icon switches to edit mode in place; the done/check icon saves and returns to view mode.
- The bottom bar is the only control surface. Publish `NoteBarState` (from `constants/nav.ts`) so the bar can render back, edit/done, save status, reminder, star, and the 3-dot menu.

Behavior:

- Debounced auto-save (~500 ms) while typing, with a flush on blur, back, unmount, and app background.
- Save status in the bar: “Saving…”, “Saved HH:MM”, “Save failed — retry”. Do not discard the draft on failure.
- A new note is created only after the first non-empty save; clear `new=1` after the first successful save so re-entry defaults to view mode.
- An empty new note exits without creating a row. An existing note cleared to empty is saved as an empty note (“Untitled”); deletion is explicit via the 3-dot menu.
- Delete while editing confirms, cancels pending saves, cancels the reminder (task 10), and navigates back.
- Folder assignment: the editor can show/change the note’s folder; new notes inherit the folder from `folderId`.
- Use `KeyboardAwareScrollView` from `react-native-keyboard-controller` and the shared keyboard-visible bar measurements. Do not stack a second `KeyboardAvoidingView`.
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

## Task 01 shell handoff notes

- **Save-state contract (resolver latch):** the bar's `resolveBarState` reveals the full edit actions for a new note once `savedAt != null` (or `saveState === "saved"`), and keeps them revealed through later `saving`/`error` auto-save cycles. This task must therefore stamp `savedAt` on every successful save and clear `new=1` on the first successful save (not only when Done is pressed). `?new=1` itself remains necessary: it is the only signal distinguishing a not-yet-persisted draft from a deleted/stale note in the existence guard.
- **Validation gating:** the task 01 stub publishes `NoteBarState` immediately on mount, so the bar treats any published state as validated. This task must delay publishing (or extend the contract with a loading flag) until the note has loaded, per the existence rules above.
- **Registered stubs to implement:** `retry` (save-status button in the error state), `reminder`, `star`, and `delete` (currently a no-op after confirmation — implement cancel-pending-save → model delete → reminder cancel → snapshot refresh → navigate back). Filled star/bell icons additionally need `important`/reminder flags added to `NoteBarState` (see task 05 note).
- The screen is wrapped so the content remounts when the note ID changes (`key={id}` in `app/note/[id].tsx`); preserve that guarantee (or an equivalent reset) when adding the load-by-ID effect. Editor bottom padding no longer double-counts the keyboard-open bar — `KeyboardAwareScrollView`'s `bottomOffset` handles the keyboard/bar offset while the bar smoothly shrinks to half height with a minimal offset; verify caret visibility on device.

## Open scoping questions

1. Editor layout: single-line title + multiline content? Any extra fields in the editor?
2. Folder assignment UI: how does the user set/change a note's folder (picker, modal)?
3. Definition of "non-empty" for a new note's first save (title only, content only, or both)?
4. Validation error display: inline in the screen, alert, or banner?
5. Which gestures belong to the note screen (swipe to edit/save, swipe back?) given swipe-back safety?
6. Save status display: in the bar (per task 00) — exact strings and whether the bar shows a status slot on view mode?
