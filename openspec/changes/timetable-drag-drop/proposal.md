## Why

Schedulers currently place a lesson only by selecting it and clicking an empty cell. Moving an already placed lesson is slow, and there is no way to drag it to another slot. Manual moves will often break teacher/class/room uniqueness or other constraints; the UI must still apply the move, show what broke, and offer a way to fix or undo it.

## What Changes

- In the Timetable tab grid, occupied lesson cards become draggable; empty (and occupied) cells become drop targets.
- Dropping a lesson on an empty cell moves its start (`dayIndex` / `hourIndex`); room is kept unless the drop is in room view onto a different room.
- Dropping onto another lesson **swaps** the two starts when both durations fit the target days.
- Moves are **not blocked** when they make the timetable invalid. After each move/swap, a local validator recomputes issues and the grid plus a conflict banner reflect them.
- Locked lessons are not draggable until unlocked. Dropping onto a locked lesson is refused (toast).
- Users can undo the last move/swap and restore the last conflict-free timetable snapshot.
- Clicking a conflict in the list focuses the involved cells.

## Capabilities

### New Capabilities

- (none)

### Modified Capabilities

- `timetable-view`: Drag-and-drop move and swap of placed lessons; locked lessons stay put; drop feedback.
- `validation-diagnostics`: After manual timetable edits, list and highlight conflicts; undo last edit; restore last valid snapshot.

## Impact

- `src/components/TimetablePanel.tsx` — HTML5 (or pointer) drag-and-drop on cells/cards; conflict styling; banner/panel.
- `src/store/projectStore.ts` — move/swap helpers; optional last-valid snapshot and undo stack (session-only, not a schema change).
- New pure TS module (e.g. `src/domain/timetableConflicts.ts`) — overlap, duration fit, breaks, not-available, lock clashes; optionally hours/gaps using existing occupancy helpers.
- `src/i18n/index.ts` — uk/en strings for drag, swap, conflicts, undo.
- Tests for conflict detection, move/swap, and lock refusal.
- No `.stt.json` / `schemaVersion` change. No new npm drag library unless native DnD proves unusable.

## Non-goals

- Re-running CP-SAT on every drop to certify global optimality.
- FET import of drag state.
- Touch-first mobile redesign (mouse/pointer on the existing desktop grid is in scope; basic pointer events should work on a tablet).
- Changing how duration > 1 is **drawn** (still one start cell); duration still occupies following hours for conflict checks.
- Auto-repair by the solver as a silent background job (user may still click Generate).
