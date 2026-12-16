# Task 08 — Home screen widget

Add a home screen widget (Android and/or iOS, depending on the chosen platform targets): define the widget’s content and configuration (e.g., via expo-widgets or platform-native config), add the necessary config/plugin entries in `app.json`, and wire it to show saved notes (or a static set, depending on decisions).

Integration requirements from task 00:

- Use stable UUID note IDs and deep-link a tapped note to `/note/[id]` in view mode.
- Refresh the widget after note create/update/delete and after a folder cascade delete.
- If a widget note no longer exists, open Files rather than a not-found screen, and refresh the full notes/folders snapshot so the stale note is not selectable.
- New-note creation stays in the app (the widget can open Files, where the add button is available); the widget should not invent note IDs.

## Tests first (TDD)

- **Unit:** widget note selection/order/truncation, empty state, serialization, refresh triggers on create/update/delete/cascade, stale-note fallback to Files plus snapshot refresh, and the `notes://note/<uuid>` deep link.
- **Android native:** `AppWidgetProvider`/RemoteViews (or Glance) tests with Robolectric/Paparazzi; cover empty/one/many notes, long titles, multiple sizes, light/dark, and refresh. Use an `AppWidgetHost` instrumented test if a widget interaction must be exercised.
- **iOS native:** WidgetKit snapshot tests with `swift-snapshot-testing` for supported families and light/dark; use XCUITest/SpringBoard for add-to-home-screen or tap behavior if needed.
- **Smoke hand-off:** app deep link (`notes://note/<uuid>`), deleted-note fallback, and the physical-device widget checklist are task 12.
- Home-screen widget rendering is not reliably testable through Maestro/Detox; native tests plus the task 12 manual checklist are the gate.
