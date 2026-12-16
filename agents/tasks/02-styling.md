# Task 02 — Styling approach

Decide on the styling approach for the app: the code currently uses bare React Native `StyleSheet` with the template's themed components (`ThemedView`, `ThemedText`, `ThemedTextInput`) and theme constants, and the plan leaves open whether to adopt NativeWind or stay with bare styles. Pick one approach (or a hybrid) and apply it consistently across the app screens.

This task also owns the visual system for the custom floating bottom bar: bar surfaces, icon sizing/touch targets, active/inactive states, the note view/edit transition, compact keyboard mode, dark mode, and reduced-motion behavior. The Settings page itself is task 11; this task only defines the styling primitives it uses.

## Tests first (TDD)

- **Unit:** theme-token resolution for light/dark/system, active/inactive bar colors, icon sizes, and reduced-motion flags; no raw pixel assertions in logic tests.
- **Component (RNTL):** render the bar in every state and assert the documented style tokens with `toHaveStyle`; verify accessibility roles/labels and touch-target sizes; verify the view/edit transition renders both states without losing actions.
- **Visual baselines:** captured in task 12 on a fixed device/OS/font scale; update baselines only for intentional visual changes.
- **Manual:** dark mode, reduced motion, safe areas, keyboard overlap, large text, and contrast during development.
- Do not use broad component snapshots as a substitute for explicit style/behavior assertions.
