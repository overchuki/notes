# Task 12 — CI builds and full smoke verification

## Purpose

Define the CI build and full smoke-verification workload. This task is **not implemented yet**: no workflow file, build artifacts, Maestro suite, or visual baselines exist in the repo. It records what to build and verify after tasks 00–10 and 11. It does **not** replace the unit/component/integration tests owned by those tasks, and it does **not** submit to stores (task 13).

## Dependencies

- Tasks 00–10 and 11 implemented.
- Stable IDs in `app.json`: `com.overchuki.notes` for both `ios.bundleIdentifier` and `android.package` (already set).
- A CI provider. The recommended implementation is GitHub Actions; the repository is public, so standard GitHub-hosted runners are free.
- Development/preview builds for native features; Expo Go is acceptable only for early JS/UI checks.
- Maestro CLI installed on the machine that runs the smoke flows; optional Detox/Appium only if Maestro cannot cover a specific interaction.

## CI build pipeline (planned)

When this task is implemented, add `.github/workflows/ci.yml` with jobs that run on push to `main`, pull requests, and manual dispatch:

| Job | Runner | Output |
|---|---|---|
| `test` | `ubuntu-latest` | `npm run typecheck`, `npm run lint`, `npm run test:ci` |
| `android` | `ubuntu-latest` + JDK 17 | `notes-android-debug-apk` artifact (debug APK) |
| `ios` | `macos-latest` + Xcode | `notes-ios-simulator` artifact (zipped `.app`) |

Both build jobs should run `npx expo prebuild` from `app.json`; do not commit `android/` or `ios/` folders. Retain artifacts for 14 days.

To use a build once the pipeline exists:

1. Open the workflow run in GitHub Actions.
2. Download `notes-android-debug-apk` and install it on an emulator or Android phone.
3. Download and unzip `notes-ios-simulator`, then drag the `.app` onto a booted iPhone simulator (or `xcrun simctl install booted <path>.app`).

If the iOS job fails because a new Xcode/SDK version is incompatible, pin `runs-on` to a known macOS image and fix the native build there rather than weakening the gate.

## Tests first (TDD)

This task is the verification gate, so “tests first” means reproduce each failure on a clean build before fixing it. Write or update the failing Maestro flow and the relevant native assertion first, confirm it fails for the intended reason, then fix the app or the harness. Do not make a flow pass by weakening its assertions.

## Build gate

Once the pipeline is implemented, before running smoke flows:

1. Confirm the `test` job is green.
2. Download the Android APK and iOS simulator app from the same commit.
3. Install both; launch each once and confirm it reaches Files without a native crash.
4. Confirm the app version/commit is visible in Settings/About so a failed run maps to a build.

A build that cannot launch is a failed smoke gate; do not debug feature flows against it.

## Build options and cost research

The decision for task 12 is **GitHub Actions for verification builds**. Store release builds and submission belong to task 13.

| Option | Cost for this project | iOS builds | Android builds | Trade-off |
|---|---|---|---|---|
| **GitHub Actions (chosen)** | Free for public repositories on standard runners, including macOS | Yes, `macos-latest` + Xcode | Yes, `ubuntu-latest` + Android SDK | macOS jobs are slow; Xcode image updates can break native builds |
| **EAS Build free plan** | 15 Android + 15 iOS builds/month, low-priority queue | Yes, managed | Yes, managed | Convenient signing/credentials; limited monthly builds; needs Expo login/project |
| **Codemagic free plan** | 500 macOS M2 minutes/month for individuals | Yes | Yes | Separate CI; 500 minutes is roughly one or two clean iOS builds |
| **Local Android SDK** | Free software; several GB disk and setup | No | Yes | Fast iteration, but this Linux machine has no Java/SDK yet; emulator ≠ build toolchain |
| **Local iOS** | Requires macOS + Xcode | Yes | Yes | Not possible on Linux; a Mac or cloud macOS runner is mandatory |

Notes:

- EAS's free tier is enough to produce both platforms, but 15 iOS builds/month is easy to exhaust while debugging native/config changes.
- Local emulators only **run** builds. Producing an iOS build requires macOS/Xcode regardless of the emulator.
- Installing the Android SDK locally is worth it later for fast iteration; it is not required while CI is free.
- A public repo means CI logs and artifacts are visible. Do not add signing secrets or store credentials to task 12 workflows.

## Smoke flow matrix

Write the Maestro flows first against the acceptance criteria, then run them on both platforms using the artifacts produced by task 12's pipeline (once implemented).

### App shell
- Cold launch → Files tab; no template `(tabs)`/add screen remains.
- Files / Calendar / Settings tab switching; no stack growth; active tab state.
- Back from each pushed screen; deep link with no history falls back to Files.
- Safe areas and the floating bar do not cover content.
- Keyboard opens: same bar buttons, bar smoothly halves in height with a minimal bottom offset, editor caret visible, bar stays above the keyboard.
- Dark mode and large-text layout remain usable.

### Notes
- Tap + → new note opens directly in edit mode (bar content slides left/note bar enters from the right with the filled back button leading; back reverses); type title/content; autosave status; done → view mode.
- Kill/relaunch the app; note content persists and opens in view mode.
- Edit an existing note; star/unstar; reminder set/clear.
- Delete: confirmation, cancellation, and confirmed delete returns to the list.
- Empty new note exits without creating a row; existing empty note stays “Untitled”.

### Stale and missing records
- Delete a note, then open its old deep link/notification/widget target: app lands on Files with a refreshed list and no ghost row.
- Delete a folder, then open its old deep link: app lands on Files with a refreshed folder tree.
- A failed note load shows the retry path and never renders stale content.

### Folders
- Create root and nested folders; add notes inside each.
- Rename and move a folder; reject moving into itself/descendant.
- Delete an empty folder normally.
- Non-empty delete is blocked; override shows counts and cascades.
- Cascade deletes notes/subfolders, cancels reminders, and refreshes the list/widget.
- Deep-linked missing folder falls back to Files.

### Calendar and reminders
- Month navigation and selected-day list.
- Schedule a near-future local reminder; grant and deny permission paths.
- Background the app; assert the notification appears; tap it and land on `/note/[id]`.
- Reschedule and clear a reminder; delete the note and confirm it no longer fires.
- Cascade-delete a folder and confirm all reminders are cancelled.
- Timezone/locale change and invalid/past date handling.

### Settings
- Theme toggle light/dark/system; preference persists across relaunch.
- Default reminder time/folder and About/version render correctly.
- The Settings tab keeps the fixed four-slot bar (Files / Calendar / Settings / +); + creates a note and there is no separate action slot.

### Widget
- JS/widget data is covered by task 09 unit tests.
- Native widget rendering is covered by task 09 platform tests.
- Manual/device checklist: add the widget, resize families, light/dark, edit a note, confirm refresh.
- Tap the widget/deep link and confirm `/note/[id]`; deleted note falls back to Files.
- Maestro can verify the app side with `openLink`, not home-screen widget rendering.

## Visual baselines

Capture and compare at least:

- Files empty/populated, folder view, cascade dialog
- Note view, note edit, new-note edit, empty/Untitled note
- Keyboard-open half-height bar (minimal bottom offset)
- Fixed four-slot tab bar on Files/Calendar/Settings
- Calendar month/selected day, reminder picker
- Settings light/dark
- Widget families (native snapshots, not Maestro)

Use a fixed device, OS, font scale, locale, and appearance for each baseline. Store platform-specific baselines; update only for intentional design changes.

## Device matrix

| Platform | Automated | Physical |
|---|---|---|
| Android | Pixel emulator, current + oldest supported API; font scale 1.0/1.3; light/dark | one phone: widget, notifications, keyboard, haptics |
| iOS | iPhone simulator, smallest + largest current screen; oldest + latest supported iOS; light/dark | one iPhone: widget, notifications, keyboard, haptics |

Maestro supports Android emulators/physical Android and iOS simulators; it does **not** support physical iOS. Use XCUITest, a device farm, or manual verification for the physical iPhone pass.

## Tooling policy

- **Maestro:** primary smoke driver; one YAML suite for Android/iOS, deep links, permissions, notifications, screenshots/view shots.
- **Detox:** only for precise gestures (for example drag in task 08) or RN synchronization problems. Pair with `jest-image-snapshot`.
- **Appium/XCUITest/UiAutomator:** only for OS surfaces Maestro cannot reach.
- **Native widget tests:** Robolectric/Paparazzi/AppWidgetHost on Android; WidgetKit snapshots/XCUITest SpringBoard on iOS.

## CI gates (planned)

- PR gate: `test` job (typecheck, lint, unit/component/integration tests) and the fast smoke flow once Maestro is wired in.
- Main gate: `test` + `android` + `ios` build jobs; artifacts upload on success.
- Nightly/pre-release: full smoke suite on Android emulator + iOS simulator, visual diffs, native widget/notification tests.
- Release gate: the signed production build (task 13) launches and passes the launch/note/folder smoke path on physical devices.

Once the workflow is added, keep it as the source of truth for build commands. Do not duplicate build steps in task docs or ad-hoc scripts.

## Exit criteria

When this task is implemented:

- The `test` job is green on `main`.
- The `android` job produces an installable debug APK artifact.
- The `ios` job produces an installable simulator `.app` artifact.
- The smoke matrix passes on both platforms using those exact artifacts.
- Visual baselines are approved for both themes and both platforms.
- Notification delivery/cancellation and widget refresh/deep link pass on physical devices.
- No P0/P1 defects remain; known limitations are documented.
- Release signing/submission is explicitly deferred to task 13.

## Task 01 handoff notes

- `.maestro/navigation-smoke.yaml` (task 01) covers only launch, tab switching, settings-toggle visibility, the fixed four-slot bar, and +/back — and it was not executed on devices during task 01. Run it on Android and iOS here, and extend the suite with the flows the task 01 file does not yet cover: folder open → new note in folder → back, note view → edit → done with typing and save-status changes, overflow-menu delete confirm/cancel, calendar Today behavior in screen content (task 10), settings toggle press + relaunch persistence (task 11), deep-link back fallback for folder routes, and the keyboard-open/caret checks (bar smoothly halves in height with the same buttons and a minimal bottom offset). Jest mocks `KeyboardStickyView` and Reanimated, so the sticky-bar-above-keyboard, no-layout-shift behavior, and layout-animation behavior can only be verified natively here or in the manual pass.

## Open scoping questions

1. CI provider: GitHub Actions confirmed? Is the repo public (free runners)?
2. Maestro flow file naming and conventions (.maestro/*.yaml)?
3. Visual baseline tooling choice (which tool/config, fixed device settings)?
4. Notification testing approach in Maestro (can it tap the notification shade)?
5. Android SDK/Xcode image pinning strategy?
6. Artifact naming/upload (partially specified) — retention 14 days confirmed?
