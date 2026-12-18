# Task 10 — Calendar and reminders

Add the Calendar tab at `/calendar` and scheduled reminders as an option for each note.

Calendar:

- A real calendar view: month grid plus a selected-day list of notes/reminders.
- Tapping a note opens `/note/[id]`; the bar’s reminder action remains available there.
- The bar’s **+** button on the Calendar tab can create a new note with the selected day as the default reminder date.
- A Today control belongs in the Calendar screen content; the bottom bar no longer has a calendar action slot.
- In this milestone the month grid and selected-day list live in `/calendar`; no nested day route is required.

Reminders:

- Store `reminderAt` (ISO timestamp) and `reminderNotificationId` on the note (task 00/04/05).
- The floating bar’s reminder button opens a date/time picker (e.g. `@react-native-community/datetimepicker` via `npx expo install`), not a boolean toggle.
- Use `expo-notifications` to request permission, schedule, reschedule, and cancel reminders.
- Notifications deep-link to `/note/[id]` in view mode; use the `canGoBack()` fallback.
- A notification tap for a deleted/missing note follows the existence guard: replace with `/`, refresh the full snapshot, and show a short message. Never open a stale note.
- Deleting a note or clearing a reminder must cancel the affected notifications (task 05 returns the deleted note IDs on cascade).
- Handle timezone/locale changes and invalid/past dates gracefully.
- Show reminder state in the bar: enabled, disabled, or pending permission.

## Tests first (TDD)

- **Unit:** month-grid generation (month boundaries, leap years, first weekday, selected day), grouping notes/reminders by local day, date validation (past/invalid), and timezone-safe conversion.
- **Reminder-service unit tests:** mock the notification adapter and assert permission request, schedule payload/trigger, stored notification ID, reschedule, clear, cancellation, and cascade cancellation. Test denied/undetermined/granted permission states.
- **Component (RNTL):** calendar month navigation and selected-day list; reminder picker open/set/clear; bar enabled/disabled/pending states; tapping a reminder opens `/note/[id]`.
- **Integration:** save/reschedule/clear a reminder through the note screen; delete a note cancels it; folder cascade cancels every affected ID; a notification tap for a deleted note lands on `/` with a refreshed snapshot.
- **Native feature tests:** verify the notification adapter against `expo-notifications` on a development build.
- **Smoke hand-off:** permission grant/deny, background delivery, notification tap, timezone/locale, and physical-device checks are task 12. Use Appium/native tests only if system-shade interaction is unreliable in Maestro.

## Task 01 shell handoff notes

- Add the select/scroll-to-today control to the Calendar screen content (the bar has no calendar action slot).
- The Calendar tab’s + action currently creates a note with no reminder default (`BottomNav` pushes `/note/...?new=1` without a date). To satisfy “selected day as the default reminder date” above, extend the add flow with a selected-day contract (e.g. a calendar-scoped default passed to the note screen) — this crosses the task 01 bar contract, so coordinate the shape rather than assuming a param exists.
- The note screen's `reminder` bar action is a registered no-op stub, and `NoteBarState` has no reminder flag yet, so the bell always renders outline. Publishing reminder-enabled state for the filled bell icon is a joint task 06/10 contract extension (see tasks 05/06 notes).

## Open scoping questions

1. Calendar grid implementation: which library (react-native-calendar, custom) and month navigation API?
2. Reminder picker component/config: datetimepicker mode (date/time), 24h/12h, min/max date?
3. Repeat options for reminders (one-shot only, or daily/weekly/monthly)?
4. Timezone handling: how reminderAt is stored and how scheduling resolves the timezone (device local)?
5. The selected-day default for the Calendar + action: what exact param/contract passes the selected day to the note screen (task 01 handoff notes this needs coordination)?
