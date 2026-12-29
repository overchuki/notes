# Igor's Notes

> Development moved to a private repo. A public version may follow.

A simple notes app I made for myself because somehow there wasn't one out there to fit my needs.

# Project plan

The task plan and decisions live in `agents/AGENT.md` and `agents/tasks/`.

Current decisions:

- Root Stack plus a fully rounded custom floating bottom bar with a fixed four-slot layout; every icon-only button shares the same circular size, the selected tab gets a faint filled circle, action/+ buttons are filled, and + creates a new note immediately from any tab (no native tab navigator). When the keyboard is open the same buttons stay visible while the bar smoothly animates to half height with a minimal bottom offset.
- Styling is bare `StyleSheet` plus design tokens (no NativeWind/Tailwind); the template's `Themed*` components are replaced by token-based primitives; themes are defined as 5 colors with light and dark mode versions (task 02).
- One note screen at `/note/[id]`: new notes start in edit mode, existing notes start in view mode.
- Folders are a separate table with nested folders and stable IDs (`/folder/[id]`).
- A real Calendar tab and a Settings tab.
- Local SQLite storage is planned in task 04; nothing is persisted yet.
- Notes are listed/opened only after a successful load; missing or unreadable records route to Files and refresh the local notes/folders snapshot.
- `react-native-keyboard-controller` handles the floating bar/editor keyboard behavior.
- Tests are written first in every task; the Jest/RNTL setup runs against both iOS and Android projects.
- App IDs are `com.overchuki.notes` on both platforms.
- CI is planned but not implemented: task 12 records a GitHub Actions pipeline that would build an Android debug APK and an iOS simulator app. The repository is public, so standard GitHub-hosted runners would be free.
- Store signing, TestFlight/Play submission, and staged rollout are task 13 (`agents/tasks/13-deployment.md`).

# Testing

```bash
npm test              # both Jest projects (iOS + Android)
npm run test:ios
npm run test:android
npm run typecheck
npm run lint
```

Unit/component tests live in `__tests__/`; Jest setup is in `test/setup.ts`. The full strategy — including Maestro E2E, screenshot/style checks, notifications, widgets, and the device matrix — is in `agents/testing.md`; the full smoke/build verification task is `agents/tasks/12-smoke-tests.md`.

# Builds

Builds are **not implemented yet**. Task 12 (`agents/tasks/12-smoke-tests.md`) records the planned GitHub Actions pipeline:

- `notes-android-debug-apk` — installable debug APK.
- `notes-ios-simulator` — zipped simulator `.app`.

When implemented, artifacts would be downloaded from the workflow run's **Artifacts** section. The iOS artifact must be installed on a simulator (or a Mac); it is not a signed App Store build. Release signing and store submission are task 13.

Local iOS builds require macOS + Xcode. Local Android builds require a JDK and Android SDK; this Linux environment currently has neither.

Not implemented yet: styling system, drag support, storage/CRUD, widget, reminders/calendar, and Settings. See the task files for scope.

# Welcome to your Expo app

This is an [Expo](https://expo.dev) project created with [`create-expo-app`](https://www.npmjs.com/package/create-expo-app).

## Get started

1. Install dependencies

    ```bash
    npm install
    ```

2. Start the app

    ```bash
    npx expo start
    ```

In the output, you'll find options to open the app in a

- [development build](https://docs.expo.dev/develop/development-builds/introduction/)
- [Android emulator](https://docs.expo.dev/workflow/android-studio-emulator/)
- [iOS simulator](https://docs.expo.dev/workflow/ios-simulator/)
- [Expo Go](https://expo.dev/go), a limited sandbox for trying out app development with Expo

You can start developing by editing the files inside the **app** directory. This project uses [file-based routing](https://docs.expo.dev/router/introduction).

## Learn more

To learn more about developing your project with Expo, look at the following resources:

- [Expo documentation](https://docs.expo.dev/): Learn fundamentals, or go into advanced topics with our [guides](https://docs.expo.dev/guides).
- [Learn Expo tutorial](https://docs.expo.dev/tutorial/introduction/): Follow a step-by-step tutorial where you'll create a project that runs on Android, iOS, and the web.

## Join the community

Join our community of developers creating universal apps.

- [Expo on GitHub](https://github.com/expo/expo): View our open source platform and contribute.
- [Discord community](https://chat.expo.dev): Chat with Expo users and ask questions.
