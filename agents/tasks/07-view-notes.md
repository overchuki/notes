# Task 07 — Files, folders, and note navigation

Build the view side: the Files tab at `/` (replacing the template boilerplate) plus the folder view at `/folder/[id]`.

Files tab:

- List notes at the root (`folderId = null`) and root-level folders.
- Provide root-level folder creation in the Files tab content (the bar’s + button creates a note only).
- Tapping a note opens `/note/[id]` in view mode; the bar’s edit icon switches to edit.
- Tapping a folder pushes `/folder/[id]`.
- Empty state and pull-to-refresh/refresh-on-focus.
- Render only from the latest full notes/folders snapshot; replace the snapshot atomically and never keep rows that no longer resolve.
- Before navigating to a note, if its ID is no longer in the snapshot, drop the row and refresh instead of opening it. The note screen repeats the existence check.
- Bottom content padding so the floating bar does not hide the last item.

Folder view:

- Show breadcrumbs, subfolders, and notes in the folder.
- “New note in this folder” navigates to `/note/<newUuid>?new=1&folderId=<id>`.
- “New folder” creates a folder with a generated UUID; empty folders are allowed.
- Rename and move folders via modals; reject moving a folder into itself or a descendant.
- Delete: empty folders use a normal confirmation. Non-empty folders are blocked by default; “Delete anyway” shows the descendant/note counts and cascades after a strong confirmation. Cascade deletion must cancel reminders (task 10) and refresh the widget (task 09).
- A missing folder redirects to `/` with a short message and refreshes the full notes/folders snapshot; stale folder and note rows are not selectable.
- After a cascade delete, remove the whole subtree from the snapshot before or together with navigation.

Note navigation:

- The list/folder view never opens a separate read-only detail screen; `/note/[id]` is the only note screen.
- Refresh lists on focus so edits, star/reminder changes, and deletes are reflected.
- Delete from the note bar returns to the folder/root and refreshes the list.

## Tests first (TDD)

- **Unit:** breadcrumb construction for nested folders, root vs folder lists, empty states, descendant/note counts for the cascade warning, snapshot pruning of deleted IDs, and missing-folder redirect target.
- **Component (RNTL):** Files list renders notes/folders and empty state; tapping a note/folder calls the correct route; tapping a stale note drops it and refreshes instead of navigating; the Files content’s root folder-create action opens the folder-create modal; folder view renders subfolders/notes and the new-note/new-folder/rename/delete actions (rename/delete via the bar’s overflow menu); cascade confirmation copy and disabled state match the model result.
- **Router integration:** `/` → `/folder/[id]` → `/note/[id]` and back; deep-linked missing folder redirects to `/` and refreshes; refresh on focus after edit/delete.
- **Smoke hand-off:** nested-folder/cascade flows and screenshots are task 12.

## Task 01 shell handoff notes

- The folder screen's `new-folder`/`rename-folder` handlers are registered no-ops and its delete confirmation is a no-op after the Alert in the task 01 shell. Implement the modals (create/rename/move) and the blocked/cascade delete flow here, navigating back only after the model operation and snapshot refresh commit.
- The folder bar actions are currently shown and registered immediately from the pathname, before any existence check. Add the `loadFolder` validation/redirect before enabling mutating actions, mirroring the note guard in task 06.
- **Duplicate-push guard:** `NavStateContext` assumes one mounted screen instance per note/folder ID for published bar state and handlers; if the same `/note/[id]` or `/folder/[id]` were pushed twice, unmounting the top copy would clear the state/handlers of the copy beneath. Guard list/folder taps against double-tap duplicate pushes (or fix the context with focus re-publication) when wiring list navigation.

## Open scoping questions

1. List item ordering and grouping (notes vs folders order, sorting)?
2. Breadcrumbs for nested folders: built from the parentId chain, path shown?
3. Refresh-on-focus: which mechanism (useFocusEffect, navigation listener) and debounce?
4. Folder create/rename/move modal fields and constraints (name input, folder picker, self/descendant rejection messaging)?
5. Does the "New note in folder" action pass `folderId=<id>` on navigation (task 00 says append `&folderId=<id>`)?
6. Pull-to-refresh implementation (RefreshControl?) and its interplay with the snapshot refresh?
