# AGENTS.md

Project: "notes" — an unfinished, intentionally basic mobile notes app built with Expo (SDK 58, expo-router, React Native 0.88, React 19.3). Design is based on the Google Keep notes app, and a home screen widget should be added as well.

## Status

- Foundations are decided in `agents/tasks/00-foundations.md`; the navigation shell is `agents/tasks/01-navigation.md`.
- Navigation is a root `Stack` plus a custom floating bottom bar (not native tabs).
- There is a single note route, `/note/[id]`. New notes get a pre-generated UUID and start in edit mode; existing notes default to view mode. The bar’s edit icon switches modes in place.
- Folders are a separate table with nested folders and stable IDs; the route is `/folder/[id]`.
- The `Note` model now defines `folderId`, `important`, `reminderAt`, and `reminderNotificationId`. Storage and CRUD are still TODO in tasks 04/05.
- Notes are listed/opened only after a successful load. Missing or unreadable notes/folders route to Files and refresh the full notes/folders snapshot; no stale ID remains selectable.
- `react-native-keyboard-controller` is installed for the floating bar and editor keyboard handling.
- Testing is set up: Jest 30 + `jest-expo` + React Native Testing Library 14, run as `ios` and `android` projects. `npm test`, `npm run typecheck`, and `npm run lint` are green.
- Cross-platform and native test strategy: `agents/testing.md`. Every task starts with its tests first; each task file has a “Tests first (TDD)” section.
- CI builds are **planned but not implemented** in task 12 (`agents/tasks/12-smoke-tests.md`): GitHub Actions would run the unit suite, typecheck, lint, then build an Android debug APK (`ubuntu-latest`) and an iOS simulator app (`macos-latest`). The repo is public, so standard GitHub-hosted runners would be free. No workflow file is committed yet.
- App IDs are `com.overchuki.notes` on both platforms.
- Full E2E/smoke, visual regression, notification, widget, and build verification is task 12. Store signing/submission is task 13 (`agents/tasks/13-deployment.md`).
- Styling is decided (task 02): bare `StyleSheet` plus design tokens (no NativeWind/Tailwind); the template's `Themed*` components are replaced by token-based primitives; themes are defined as 5 colors with light and dark mode versions. There is no persistence yet. Reminders/calendar, the widget, and Settings are pending.
- Design reference: Google Keep (simple list of notes, quick capture, per-note options), plus a home screen widget.

## Testing

- Unit/component/integration tests: Jest 30 + `jest-expo` + `@testing-library/react-native` 14, with `ios` and `android` projects.
- E2E/smoke verification is **task 12** (`agents/tasks/12-smoke-tests.md`): planned GitHub Actions builds, full Maestro flows, visual baselines, notifications, and widgets. Feature tasks keep unit/component/integration tests and feature-specific native tests.
- CI is **planned, not implemented**: task 12 records the workflow that would produce an Android debug APK plus an iOS simulator app. No `.github/workflows/` file is committed yet.
- Maestro is the primary smoke driver for Android emulator/physical Android and iOS simulator. Detox is the fallback for precise RN gestures; Appium is only for stubborn system UI. Widgets require native platform tests and a manual device pass.
- Every task writes failing tests before implementation. Run `npm test` (or `npm run test:ios` / `npm run test:android`), `npm run typecheck`, and `npm run lint`.
- Detailed strategy, device matrix, visual comparison, notifications, and widget testing: `agents/testing.md`.

## Major tasks (ordered)

Each task is one major area; concerns are kept separate and ordered by dependency.

0. Foundations: route map, note/folder model, navigation state machine, platform scope, task ownership (`agents/tasks/00-foundations.md`).
1. Navigation shell: root Stack, floating bar, route files, tab replacement.
2. Decide styling approach (NativeWind vs bare `StyleSheet`) and the visual system for the bar/transitions.
4. Storage layer (local SQLite via `expo-sqlite`, with an option to sync with cloud); `notes` and `folders` tables.
5. Note and Folder model CRUD (load/save/update/delete, validation, cascade folder delete).
6. Note screen (`/note/[id]`): view/edit modes, auto-save, folder assignment.
7. View notes: Files tab, folder browsing, note navigation.
8. Drag and reorder: persisted ordering of notes and folders with press-and-hold drag (library decision: gesture-handler + reanimated); cross-list moves via drop targets (`agents/tasks/08-drag-reorder.md`).
9. Home screen widget (Android and/or iOS) (`agents/tasks/09-widget.md`).
10. Calendar tab and scheduled reminders (`agents/tasks/10-reminders.md`).
11. Settings page (theme, defaults, about).
12. CI builds and full smoke/device verification: GitHub Actions Android APK + iOS simulator app, Maestro flows, visual baselines, notifications, widgets (`agents/tasks/12-smoke-tests.md`).
13. Store deployment: signing, TestFlight/Play internal testing, listings, staged rollout, rollback (`agents/tasks/13-deployment.md`).

Task files live in `agents/tasks/`. Tasks 00 and 01 are detailed decision records; the rest are scoped task notes that should be expanded in their own sessions. Task 12 builds and verifies; task 13 ships to the stores.
