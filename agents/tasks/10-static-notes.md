# Task 10 — Static notes

Create the static notes screen at `/static-notes`, opened from the Files action slot on the bottom bar. It shows read-only sample/static notes, complementing the persisted note list.

- No persistence or editing; static notes are bundled sample data.
- The bar uses the static-notes state: back, plus an optional “copy to my notes” action.
- Do not add a fourth tab; do not mix static notes into the persisted Files list in this milestone.
- Keep the route out of the normal note flow so `/note/[id]` remains the only note screen.

## Tests first (TDD)

- **Unit:** static sample data has stable IDs and required fields; read-only helpers never call persistence; optional copy action creates a new persisted note only when chosen.
- **Component (RNTL):** the screen renders the samples, shows the back and optional copy actions, and exposes no edit/delete controls.
- **Router integration:** the Files action slot navigates to `/static-notes`; back returns to `/`; a static note is not opened via `/note/[id]`.
- **Smoke hand-off:** the full open/scroll/copy/back flow and screenshots are task 12.

## Task 01 shell handoff notes

- `app/static-notes.tsx` registers a stub `copy-static-note` handler (currently a no-op) plus an explicit `back` handler for the bar. Implement copy here via the model layer (create a new persisted note, refresh the snapshot). Note the bar action is screen-level: this task needs selected-static-note state in the screen for the handler closure to copy the intended note.
