# Task 04 — Storage layer

Implement the storage layer: add local SQLite storage (e.g., via `expo-sqlite`) and wire the `Note` and `Folder` models to real persistence, replacing the stubbed `loadNote` / `loadFolder` / `saveNote` functions. Design the option to sync notes with the cloud; the sync approach is still open and should be settled here.

Schema requirements from task 00:

- `notes`: `id` (UUID text), `title`, `content`, `folderId` (nullable FK to `folders.id`), `important` (boolean), `reminderAt` (ISO text, nullable), `reminderNotificationId` (text, nullable), `createdAt`, `updatedAt`.
- `folders`: `id` (UUID text), `name`, `parentId` (nullable self-FK), `createdAt`, `updatedAt`.
- Indexes on `notes.folderId`, `notes.reminderAt`, and `folders.parentId`.
- Migrations/versioning; the app has no existing data, but future schema changes must be additive.
- Folder deletion is app-level: empty folders delete normally; non-empty folders require an explicit override and cascade-delete descendant folders/notes in a transaction. Return the deleted note IDs so task 10 can cancel their notifications and task 09 can refresh the widget.
- IDs are generated with `expo-crypto`’s `randomUUID` (task 05 can own the helper).
- No soft delete/trash.
- Web is best-effort; if SQLite-on-web is not practical, document the fallback rather than blocking mobile.

Use `expo-sqlite` (and `expo-crypto` for IDs) via `npx expo install`. Keep query/CRUD logic in the model layer so screens never talk to SQL directly.

## Reads, existence, and snapshot refresh

- `loadNote(id)` returns `Note | null`; `loadFolder(id)` returns `Folder | null`. A missing row is a normal result, not an error; actual query failures throw.
- Provide one full-snapshot read for the UI: all `notes` and `folders`. Task 07 renders lists only from this snapshot, and task 06 uses the note lookup as its existence guard.
- Treat the in-memory snapshot as a disposable cache. After create/update/delete/cascade, invalidate and re-read the full snapshot; never leave a deleted ID in the list.
- A cascade delete returns the deleted note IDs and commits before the UI refreshes, so a deleted note cannot be reopened.
- Deletion is idempotent. A missing row reports “already gone”; it is never recreated by a late save.
- If the snapshot read fails, propagate the error so the UI can show a retry state on Files instead of rendering unvalidated rows.

## Tests first (TDD)

- **Schema/migration unit tests:** fresh database creates `notes`/`folders`, indexes exist, migration version is recorded, and re-running migrations is safe.
- **Repository unit tests:** use a small in-memory fake of the DB interface for CRUD, folder filtering, nullable `folderId`, timestamps, and partial updates.
- **Existence/read-failure tests:** missing note/folder loads return `null`; query failures throw; a snapshot refresh after delete/cascade contains no stale IDs.
- **Cascade tests:** empty folder delete, blocked non-empty delete, override transaction deletes all descendant folders/notes, returns every deleted note ID, and rolls back on failure.
- **Device integration:** run the same repository contract against real `expo-sqlite` in a development build; verify data survives app restart.
- **Smoke hand-off:** the full create/relaunch/persistence E2E flow is task 12.
- **Web:** document the fallback; do not block mobile on SQLite-on-web tests.

## Task 01 shell handoff notes

- `utils/id.ts` (`createUuid`) is an interim helper from the task 01 shell: it uses `crypto.randomUUID` when available and otherwise falls back to `Math.random`. Replace it with `expo-crypto`'s `randomUUID` here and delete the fallback (call sites in `BottomNav` and the folder screen keep the same API, or update them). `__tests__/foundations/id-test.ts` covers UUID format/uniqueness including the fallback branch — update that test when swapping the implementation.
- The note/folder delete confirmations in the task 01 stub screens are intentional no-ops after confirmation (they must not navigate away and fake a deletion). Wire them to the model's delete/cascade operations here/from tasks 06–07, and only navigate back after the model delete and snapshot refresh have committed.

## Open scoping questions

1. Cloud sync: is sync in scope at all now, or deferred? If yes, which backend (none, expo-cloud, Supabase)?
2. SQLite on web: acceptable to have no persistence on web (documented fallback), or must web have a store?
3. Migration/versioning strategy: how many versions, and what does "additive only" mean concretely?
4. Database identity/name and version number (e.g., `expo-sqlite` openDatabase options)?
5. Cascade delete transaction: on failure, is the transaction rolled back and the error surfaced to the UI?
6. Full-snapshot read contract: what happens when the snapshot read fails (throws; UI shows a retry state)?
