# Task 05 — Note and Folder CRUD

Implement the model CRUD over the storage layer: turn the TODO stubs in `models/note.ts` / `models/folder.ts` into working load / save / update / delete operations for `Note` and `Folder` (or a shared model module).

Note requirements:

- UUID IDs via `expo-crypto` (`randomUUID`), `metadata.createdAt` / `metadata.updatedAt`.
- Fields: `title`, `content`, `folderId`, `important`, `reminderAt`, `reminderNotificationId`.
- Create, load, list (optionally by folder), partial update (title/content/folder/star/reminder), and permanent delete.
- `loadNote(id)` returns `null` for a missing row and throws only on read failure. Never fabricate a note. Lists return only existing rows.
- Partial update/delete of a missing note reports not-found; it must not upsert or resurrect a deleted note after a late autosave.
- Validation hooks for title/content length and characters; allow empty existing notes (lists show “Untitled”).
- Deleting a note returns its reminder notification ID so task 10 can cancel it.
- Star and reminder toggles use partial updates so an editor’s stale snapshot cannot overwrite them.

Folder requirements:

- Create, rename, move (change `parentId`), list children, and delete.
- `loadFolder(id)` returns `null` for a missing row; child queries return only existing folders/notes.
- Reject moving a folder into itself or a descendant.
- Empty folders are allowed.
- Delete an empty folder normally. Delete a non-empty folder only with an explicit override; cascade-delete descendant folders and notes in a transaction and return the deleted note IDs for notification cancellation.

Deletion UI (confirmation, cascade warning, “Delete anyway”) belongs to tasks 06/07; the model exposes the safe operations.

## Tests first (TDD)

- **Note unit tests:** create/load/list-by-folder/update/delete; default fields; UUID format and uniqueness; timestamp updates; partial star/reminder/folder updates do not overwrite unrelated fields; empty existing note remains valid; missing loads return `null`; late updates/deletes after deletion are no-ops; validation accepts/rejects the documented title/content cases.
- **Existence tests:** missing note/folder IDs return `null`; list queries exclude deleted IDs; the existence guard can distinguish missing from read failure.
- **Folder unit tests:** create/rename/move/list children; empty folders allowed; moving into itself or a descendant is rejected; move preserves descendant links; delete returns the correct deleted note IDs.
- **Cascade tests:** non-empty delete is blocked without override; override removes the full subtree; reminder notification IDs are returned for cancellation.
- **Integration:** run the same CRUD contract against the fake DB and real SQLite.
- **Smoke hand-off:** folder create/rename/move/delete and relaunch persistence are covered in task 12.
- Use injected clock/UUID in tests instead of relying on wall-clock time.

## Task 01 shell handoff notes

- The note screen's delete confirmation and the folder screen's delete-folder confirmation are registered no-ops after the Alert in the task 01 shell. Connect them to this task's model operations: cancel pending auto-save first (note screen, task 06), delete/cascade in the model, return deleted note IDs for reminder cancellation (task 10), refresh the snapshot, and only then navigate back.
- The bar has no `important`/reminder fields in `NoteBarState` yet, so the star/bell icons always render in their outline form. If filled-state icons are wanted, extend `NoteBarState` (tasks 06/10 own the toggles) and publish the flags on every partial update; keep updates partial so a stale editor snapshot cannot overwrite them.

## Open scoping questions

1. Validation rules for title/content: max length, allowed characters, and whether empty is allowed?
2. Default values for a new note (title "", content "", folderId null, important false, reminderAt null)?
3. List ordering (notes by createdAt/updatedAt/id; folders by name/id)?
4. Partial update of a missing note: no-op or throw ("not found")?
5. Can a note's folderId be set to a nonexistent folder ID?
6. Move validation: reject only self/descendant, or also deeper ancestor cycles?
