# Testing strategy (cross-cutting)

This file defines how every task is verified. It is not a numbered feature task; each task owns its tests and must add them **before** implementation.

The app targets Android and iPhone. Jest can exercise shared logic and platform branches, but it cannot prove native rendering, keyboard behavior, notifications, or widgets. Those require real simulators, emulators, dev builds, and a small amount of platform-native testing.

**Test split:** tasks 00–11 own unit, component, router-integration, and feature-specific native tests. The full cross-platform smoke/E2E suite, visual baselines, notification delivery, widget verification, and build matrix are **task 12** (`agents/tasks/12-smoke-tests.md`).

## Test-first workflow

For each task:

1. Read the task’s acceptance criteria and add failing tests first.
2. Run the new tests and confirm they fail for the intended reason.
3. Implement the smallest change that makes them pass.
4. Add an integration or route-flow test for the user-visible path.
5. Add feature-specific native tests when the task touches native behavior.
6. Hand off full device smoke/visual coverage to task 12.
7. Run `npm test`, `npm run typecheck`, and `npm run lint` before calling the task done.

Rules:

- Tests live in `__tests__/`, never in `app/`; every file in `app/` is a route.
- Test behavior and contracts, not implementation details.
- Extract pure logic (route builders, date/calendar math, save-state transitions, widget serialization) so it is unit-testable.
- No arbitrary sleeps. Use fake timers for debounce and explicit promises for async work.
- Do not commit failing tests. “Tests first” means the red step happens while working the task, not on `main`.
- Docs-only/research tasks (the decision parts of 02 and 08) are verified by their written acceptance criteria; add code tests only for behavior they introduce.

## Installed unit/component stack

- `jest` 30 (SDK 58 requires Jest 30)
- `jest-expo` 58
- `@testing-library/react-native` 14
- `test-renderer` 1.3 (RNTL’s React 19 renderer; **not** the deprecated `react-test-renderer`)
- `@types/jest`

`jest.config.js` runs two projects, `ios` and `android`, using `jest-expo/ios` and `jest-expo/android`. Shared tests therefore run twice and catch platform branches. These are simulated native environments, not devices.

| Command | Use |
|---|---|
| `npm test` | both Jest projects |
| `npm run test:ios` | iOS project only |
| `npm run test:android` | Android project only |
| `npm run test:watch` | local TDD loop |
| `npm run test:ci` | CI, serial |
| `npm run test:coverage` | coverage report |
| `npm run typecheck` | TypeScript |
| `npm run lint` | Expo ESLint |

## Test layout

```text
__tests__/
  foundations/      route builders, nav state machine, action sets
  models/           note/folder/reminder/widget data logic
  components/       RNTL component and style-token tests
  screens/           screen-level behavior with mocked models
  integration/      expo-router/testing-library route flows
test/setup.ts       shared Jest setup and native-module mocks
.maestro/           Maestro E2E flows (task 01 onward)
```

Use stable `testID`s and accessibility labels for anything Maestro or RNTL must find. Put shared IDs in a constant module once the bar exists, rather than duplicating string literals.

## What each layer proves

| Layer | Tool | Good for | Cannot prove |
|---|---|---|---|
| Unit | Jest | route builders, validation, date/calendar math, state machines, serializers, adapter contracts | rendering, native behavior |
| Component | Jest + RNTL | rendered content, accessibility, interactions, conditional style tokens, mocked native modules | pixels, keyboard, OS dialogs |
| Integration | Jest + RNTL + `expo-router/testing-library` | route graph, deep links, navigation, screen + repository flow | native modules, real persistence |
| E2E | Maestro (primary) | real app flows, keyboard, permissions, notifications, deep links, screenshots | widget rendering, physical iPhone |
| Native | XCUITest, Espresso/UiAutomator, Robolectric/Paparazzi, `swift-snapshot-testing` | widgets, extensions, system surfaces, native snapshots | shared JS logic |
| Manual | device checklist | visual quality, haptics, widget placement, notification center, accessibility | repeatable regression at scale |

## Native-module boundaries

Mock at the boundary, not deep inside features.

- **SQLite:** define a small repository/DB interface. Unit tests use an in-memory fake; device integration tests use real `expo-sqlite`.
- **IDs and clock:** inject `randomUUID` and `now`, or mock `expo-crypto`/timers, so tests are deterministic.
- **Notifications:** wrap `expo-notifications` in a reminder service. Unit-test permission, scheduling, rescheduling, and cancellation payloads against a fake; verify real delivery on a device.
- **Keyboard:** jest-expo cannot reproduce the native keyboard. Unit-test compact-mode state; test the real inset, sticky bar, and caret visibility in Maestro/manual.
- **Widgets:** unit-test selection/serialization/refresh and deep-link builders. Rendering belongs to platform-native tests.
- **Router:** use `expo-router/testing-library` with an in-memory route map for integration tests.

## Existence and stale data

A note or folder is shown/opened only after a successful load. Test the guard at each layer:

- **Unit:** `loadNote`/`loadFolder` return `null` for missing rows and throw on read failures; the guard maps both to a redirect; snapshot replacement drops deleted IDs; `new=1` is exempt from the existence check.
- **Component:** the note screen shows a loading state, redirects to Files on missing/error, invokes the snapshot refresh, and never renders stale content; lists do not render IDs outside the snapshot.
- **Integration:** deep links to deleted notes/folders land on `/` with a refreshed snapshot; tapping a stale list row does not navigate.
- **E2E:** delete a note, then open its old deep link/notification/widget target; assert Files and an updated list with no ghost row.

## Cross-platform device strategy

Use three tiers:

1. **Expo Go** for the fast JS/UI loop. `react-native-keyboard-controller` is included in Expo Go for SDK 58, so the bar/editor work can be exercised there.
2. **Development build / EAS Build** (`expo-dev-client`) for native config, notification permissions, and widget extensions. Expo Go cannot validate those.
3. **Physical devices** for the final native pass, especially widgets, notification delivery, haptics, and real keyboards.

Minimum matrix:

| Platform | Automated | Physical/manual |
|---|---|---|
| Android | Pixel emulator, current + oldest supported API; 1.0 and 1.3 font scale; light/dark | one phone for widget, notifications, keyboard, haptics |
| iOS | iPhone simulator, smallest + largest current screen; oldest + latest supported iOS; light/dark | one iPhone for widget, notifications, keyboard, haptics |

Run E2E in portrait (the app is portrait-only) and reset app state between flows. Test timezone/locale changes for the calendar and reminders.

## E2E driver choice

**Maestro is the default.** It drives the accessibility layer, works with React Native/Expo, uses one YAML flow for Android and iOS, handles deep links, permissions, system UI, and has built-in screenshot/view-shot comparison. It supports Android emulators and physical Android devices, and iOS **simulators** only. The full Maestro suite is task 12.

**Detox is the fallback** when you need React Native synchronization, precise gestures/drag, or deeper Jest integration. It requires a native build (prebuild/dev client) and is weaker for system UI and widgets. Pair it with `jest-image-snapshot` if Maestro view shots are insufficient.

**Appium is the last resort** for OS surfaces Maestro cannot reach (for example, a stubborn notification shade or SpringBoard flow). It is slower and higher-maintenance; do not make it the primary suite.

**Native tests are mandatory for widgets.** No mainstream React Native E2E driver reliably renders and inspects a home-screen widget.

Maestro is a machine-level CLI, not an npm dependency. Install it when the first E2E flow lands:

```bash
curl -Ls "https://get.maestro.mobile.dev" | bash
maestro test .maestro/
```

## Visual and style verification

- **Component** tests must `await render(...)`; RNTL 14 renders asynchronously. Use `screen` after the await, and `await user.press(...)` for interactions.
- RNTL: assert style tokens and state-dependent props with `toHaveStyle`; assert accessibility and visible content. Do not assert raw pixel values.
- E2E: take screenshots/view shots of key states on fixed device/OS/font-scale/locale settings and compare against committed baselines per platform. Update baselines only for intentional visual changes.
- Native: use `swift-snapshot-testing` for WidgetKit views and Paparazzi/Robolectric or instrumented screenshot tests for Android widgets/RemoteViews.
- Manual: check typography, spacing, safe areas, keyboard overlap, dark mode, reduced motion, and RTL/text scaling if added.
- Do not use Playwright/Chromatic or other DOM screenshot tools for native React Native screens.

At minimum, capture: Files list (empty/populated), folder view, note view, note edit, new-note edit, keyboard-open half-height bar (minimal bottom offset), fixed four-slot tab bar on Files/Calendar/Settings, Settings light/dark, calendar, reminder picker, and each widget family.

## Notifications

- Unit: mock the notification adapter; assert permission request, trigger date, notification ID storage, reschedule, cancellation, past/invalid dates, and timezone handling.
- Integration: repository + reminder service with fake DB; deleting a note or cascading a folder returns IDs that are all cancelled.
- E2E: dev build on Android emulator and iOS simulator; grant and deny permission; schedule; background the app; assert the notification; tap it and verify `/note/[id]`; delete and verify it is gone.
- Maestro can interact with system permission dialogs and notifications. If shade interaction is flaky, use Appium/XCUITest/UiAutomator for that assertion and keep the rest in Maestro.
- Remote push is out of scope for local reminders. Push tokens/APNs/FCM require physical devices or a device farm.

## Widgets

- Unit: selection, sorting, truncation, serialization, refresh triggers, stale-note fallback, and deep-link URL.
- Android: test the `AppWidgetProvider`/RemoteViews (or Glance) with Robolectric/Paparazzi and, for interaction, an `AppWidgetHost` instrumented test. Cover empty, one note, many notes, long titles, light/dark, and multiple widget sizes.
- iOS: use WidgetKit previews plus `swift-snapshot-testing` for small/medium/large and light/dark. Use XCUITest against SpringBoard if the widget must be added and tapped end-to-end; physical iPhone for final validation.
- E2E: verify the app side of a widget tap with `maestro openLink "notes://note/<uuid>"`. Widget rendering itself stays in native tests/manual.
- CI: run widget tests in the native build job; keep a short manual home-screen checklist before release.

## CI gates (planned)

CI is **not implemented yet**. Task 12 records the intended `.github/workflows/ci.yml`, which would run on push to `main`, pull requests, and manual dispatch.

Every pull request:

- `npm run test:ci`
- `npm run typecheck`
- `npm run lint`
- Maestro smoke flow for changed areas once the suite lands in task 12
- screenshot diff artifacts on failure

Every `main` push:

- the PR gate above
- Android debug APK artifact (`notes-android-debug-apk`)
- iOS simulator app artifact (`notes-ios-simulator`)

Nightly/pre-release:

- full Maestro suite on Android emulator + iOS simulator
- native widget/notification tests via EAS/native CI
- physical-device smoke pass

The repository is public, so standard GitHub-hosted runners (including macOS) would be free. EAS's free plan (15 Android + 15 iOS builds/month) is the fallback if the macOS runner cannot build a new SDK. Store signing and submission are task 13, not CI gates.

No global coverage percentage is required initially. Require tests for navigation/model/calendar/serializer logic and for every critical user flow; add coverage thresholds only after the suite is stable.
