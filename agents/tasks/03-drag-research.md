# Task 03 — Drag research

Research draggable libraries for the notes app. Investigate options on React Native / Expo (e.g., gesture-handler/reanimated-based drag, community draggable packages) and decide whether any is needed given the app is meant to stay basic.

If drag is adopted for reordering notes/folders, account for the floating bottom bar’s bottom inset, folder drill-down navigation, and the note view/edit gestures so drag does not conflict with the bar or with swipe-back.

## Tests first (TDD)

- If drag is **rejected**, the deliverable is the written recommendation plus the rationale; no test code is required.
- If drag is **adopted**, write pure reorder/validation tests first (same-folder constraint, stable ordering, no lost items), then component tests for drag start/move/drop and cancel behavior.
- Drag E2E (Detox preferred for precise gestures) and visual checks belong to task 12.
