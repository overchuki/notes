# AGENTS.md

Project: "notes" — an unfinished, intentionally basic mobile notes app built with Expo (SDK 54, expo-router, React Native 0.81, React 19). Design is based on the Google Keep notes app, and a home screen widget should be added as well.

## Status

- The project is still the unfinished `create-expo-app` Expo scaffold: theming components, template tab screens (`Home` / `Explore`), and a placeholder Add Note screen (`app/add.tsx`) with no state or persistence.
- `models/note.ts` defines the `Note` type (`id`, `title`, `content`, `metadata.createdAt/updatedAt`) but its `loadNote` / `saveNote` functions are TODO stubs — no storage exists.
- Navigation strategy (tabs vs stack) is undecided; styling approach (NativeWind vs bare `StyleSheet`) is undecided; no database or cloud sync is set up; reminders and static notes are not implemented.
- Nothing is persisted yet; the app currently only navigates between template screens.
- Design reference: Google Keep (simple list of notes, quick capture, per-note options), plus a home screen widget.

## Major tasks (ordered)

Each task is one major area; concerns are kept separate from each other and ordered by dependency.

1. Replan navigation (decide tabs vs stack; define routes for home/list, add note, edit note, note detail).
2. Decide styling approach (NativeWind vs bare `StyleSheet`).
3. Research draggable libraries.
4. Storage layer (local SQLite via expo-sqlite, with an option to sync with cloud).
5. Note model CRUD (implement real load/save/update/delete for `Note`, replacing the stubs in `models/note.ts`).
6. Add / Edit note screens (make `app/add.tsx` functional; create an edit screen).
7. View notes (list of saved notes + note detail).
8. Home screen widget (Android and/or iOS).
9. Scheduled reminders (reminder is an option for each note).
10. Static notes screen.

Task files live in `agents/tasks/`. Each task file is a single paragraph; open a new session to plan each task individually.
