# Task 11 — Settings

Build the Settings tab at `/settings` (no add button or action slot in the bottom bar).

- Move the existing dark-mode/color-scheme toggle (taken out of the Home template during task 01) into Settings.
- Add basic defaults (e.g. default reminder time / default folder) and an About section.
- Link to static notes and the widget setup if useful; keep the page small and consistent with task 02’s styling system.
- Persist preferences locally (e.g. AsyncStorage or the existing storage layer) once the storage task is available.

## Tests first (TDD)

- **Unit:** theme-mode resolution (light/dark/system), preference serialization, default reminder time/folder validation, and the About version value.
- **Component (RNTL):** Settings renders the theme toggle/defaults/About; toggling calls the preference store; the bar exposes no add button or action slot; the dark-mode toggle reflects the stored value.
- **Integration:** preference changes survive a remount and an app relaunch.
- **Smoke hand-off:** theme toggle/relaunch and Settings screenshots are task 12.

## Task 01 shell handoff notes

- The moved toggle currently only calls `Appearance.setColorScheme` (reading the current system scheme, ignoring the Switch's passed value) and persists nothing. Drive it from the persisted preference introduced here so the switch position always reflects the stored value.
