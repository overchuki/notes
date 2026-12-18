# Task 02 — Styling (decided)

## Purpose

Settle the styling approach for the app and the visual system for the custom floating bottom bar: bar surfaces, icon sizing/touch targets, active/inactive states, the note view/edit transition, the smooth half-height keyboard bar transition, dark mode, and reduced-motion behavior. This task defines the styling primitives; the Settings page itself is task 11.

## Decisions

### Styling approach: bare `StyleSheet` + design tokens

- **Decision:** bare React Native `StyleSheet` plus design tokens. NativeWind/Tailwind is **not** adopted; a hybrid is **not** used.
- **Rationale:** the app is intentionally basic; the code already uses `StyleSheet`; adding a styling library would add a build step and configuration for little gain.
- **Consequence:** every visual value (colors, spacing, radii, font sizes) comes from design tokens; components consume tokens; no raw magic numbers in component styles.

### The template's `ThemedView` / `ThemedText` / `ThemedTextInput` are replaced by token-based primitives

- `ThemedView`, `ThemedText`, and `ThemedTextInput` are removed.
- New primitives (all token-based):
  - `TokenView`: applies the active theme's `background` / `surface` unless overridden.
  - `TokenText`: resolves the active theme's `text` color and applies token-based typography variants (`default`, `title`, `defaultSemiBold`, `subtitle`, `link`).
  - `TokenTextInput`: resolves the active theme's `text` / `background` colors and applies token-based input variants (`default`, `title`).
- All screens migrate from the `Themed*` components to the `Token*` primitives.

### Design tokens

- **Canonical location:** `constants/theme.ts` (replaces the template `Colors` / `Fonts` definitions).
- **Structure:**
  - `THEMES`: an array of theme ids (extensible; at least one theme).
  - Each theme defines exactly **5 color tokens**: `background`, `surface`, `text`, `icon`, `tint`.
  - Each color has `light` and `dark` values (hex strings).
  - `SPACING` scale: `1=4, 2=8, 3=12, 4=16, 5=24, 6=32` (multiples of 4).
  - `RADIUS` scale: `sm=4, md=8, lg=12, pill=999`.
  - `FONT_SIZE` scale: `sm=12, md=14, lg=16, xl=20, xxl=24, 3xl=32` (the last key is written `"3xl"` in code).
- Example theme shape:

  ```ts
  {
      id: "default",
      colors: {
          background: { light: "#fff", dark: "#151718" },
          surface: { light: "#f7f7f7", dark: "#1d1d1f" },
          text: { light: "#11181C", dark: "#ECEDEE" },
          icon: { light: "#687076", dark: "#9BA1A6" },
          tint: { light: "#0a7ea4", dark: "#fff" },
      },
  }
  ```

  (The concrete hex values are proposals; adjust to taste. The structure is the decision.)

### Dark mode resolution

- **Decision:** dark mode resolves from the system color scheme by default; a persisted light/dark override is applied when set (the override is owned by task 11, which persists preferences).
- The active mode is computed as: persisted override if set; otherwise the system scheme.

### Bar visual system (confirmed decisions)

The bar's existing decisions (see `constants/nav.ts` and the bar implementation) are confirmed:

- The bar is a floating pill: `borderRadius: 999`, hairline border with the theme's `icon` color, shadow.
- Uniform padding `NAV_BAR_PADDING = 6`; bar height 64pt (`NAV_BAR_BUTTON_SIZE = 52` + 2×6).
- Every bar button is a circle of 52pt (26pt when compact), icon size 26 (13 when compact), `hitSlop 8`.
- Action buttons (back, edit, done, reminder, more, `+`, folder actions) are filled with the theme's `tint`; tab buttons are unfilled with a faint filled circle (tint at 1F alpha) behind the selected tab.
- Bar surfaces use the theme's `background` / `surface` colors; the overflow menu uses `surface` with a hairline border.
- The half-height keyboard bar transition (scaling to 32pt, half padding/buttons/icons, minimal bottom offset) is unchanged.

### Note view/edit transition

- **Decision:** instant in-place switch. Switching between view and edit modes changes the content in place without remounting or animating.

### Reduced motion

- **Decision:** no transitions are disabled under reduced motion (keep all transitions). The scene slide (140ms), the bar's half-height keyboard transition, and the note view/edit transition all continue to run when reduced motion is enabled.
- **Rationale:** the scene slide and the note view/edit transition are task-specified behaviors (task 00/01 define the 140ms scene slide and the view/edit rules), and the bar's half-height keyboard transition tracks the OS keyboard animation; none is purely decorative.

### Icon handling

- `IconSymbol` continues to use SF Symbols on iOS and Material Icons on Android/web via the existing mapping.
- Icon colors are explicit theme tokens (not inherited), except the filled/outline variant per tab/selection state (e.g., star/bell switch between outline and filled SF Symbol names; the Material mapping switches accordingly).
- Under dark mode, the same mapping and variant rules apply; colors come from the theme tokens.

### Theme/palette selection and persistence

- A theme is defined as 5 colors with light and dark mode versions (as decided above).
- The theme selection and the light/dark mode are persisted (task 11 / storage task) and applied app-wide.

## Tests first (TDD)

- **Unit:** theme-token resolution for light/dark/system, active/inactive bar colors, icon sizes, and reduced-motion flags; no raw pixel assertions in logic tests.
- **Unit (new):** token module tests (theme structure, the 5 color tokens per theme, light/dark resolution, spacing/radius/font token values) and token-based primitive tests (`TokenView`, `TokenText`, `TokenTextInput`).
- **Component (RNTL):** render the bar in every state and assert the documented style tokens with `toHaveStyle`; verify accessibility roles/labels and touch-target sizes; verify the view/edit transition renders both states without losing actions.
- **Visual baselines:** captured in task 12 on a fixed device/OS/font scale; update baselines only for intentional visual changes.
- **Manual:** dark mode, reduced motion, safe areas, keyboard overlap, large text, and contrast during development.
- Do not use broad component snapshots as a substitute for explicit style/behavior assertions.

## Acceptance criteria

- The app uses bare `StyleSheet` plus design tokens; no NativeWind/Tailwind.
- `ThemedView`, `ThemedText`, and `ThemedTextInput` are replaced by token-based primitives and all screens use them.
- `constants/theme.ts` defines the canonical theme tokens: at least one theme with exactly 5 color tokens, each with light and dark versions; spacing/radius/font token scales are defined.
- Dark mode resolves from the system by default, with a persisted override when set.
- The bar's visual system (surfaces, icon sizing/touch targets, active/inactive states, faint selected-tab circle, half-height keyboard transition) follows the confirmed decisions.
- The note view/edit transition is an instant in-place switch.
- No transitions are disabled under reduced motion.
- Icon handling keeps SF Symbol (iOS) / Material Icons (Android/web) mapping and filled/outline variant per tab/selection state, with explicit theme colors.
- The scoping record exists in this file, and `npm test`, `npm run typecheck`, and `npm run lint` are green after implementation.
