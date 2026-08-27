## Context

See proposal.md — Why. `TimetablePanel` is a day×hour HTML table. Occupied cells render a card (lock/clear); empty cells are click-to-place for `selectedActivityId`. `placeActivity` overwrites that activity’s assignment and does not swap or validate. Assignments store a start (`dayIndex`, `hourIndex`) plus optional `roomId`; `activity.duration` occupies consecutive hours. Locks live in `project.locks`. There is no conflict engine in the UI today (validation-diagnostics already requires highlights). CP-SAT stays on Generate only.

## Goals / Non-Goals

**Goals:**

- Native drag-and-drop on the existing grid (no new DnD library unless native events fail).
- Commit invalid timetables (except refused drops) and explain them.
- Session undo + last-valid snapshot without a schema migration.

**Non-Goals:**

- Encoding or worker changes.
- IndexedDB / `.stt.json` new fields.
- Full FET constraint coverage in the local report (only types listed in the delta spec).

## Decisions

### 1. Allow invalid state; refuse only unrepresentable or locked drops

**Choice:** Apply move/swap even if resources overlap. Refuse: (a) duration does not fit remaining hours that day, (b) source or target lesson is locked, (c) drop outside the grid.

**Why:** The user asked for invalid timetables after a move. A start that overflows the day cannot be encoded later and is not a meaningful assignment.

**Alternative:** Block every overlapping drop — rejected; too rigid for “swap then fix the third clash”.

**Alternative:** Displace the occupant to unassigned — rejected; swap is reversible and matches “I want these two to trade places”.

### 2. Local validator, not CP-SAT

**Choice:** Pure TS `collectTimetableConflicts(project): Conflict[]` using the same occupancy identity as the encoder (exact teacher ids / student set ids / room on the assignment). Include hard max-hours and gaps via existing occupancy/gap helpers when cheap. Do not call the worker.

**Why:** Instant feedback on every drop; WASM solve can take seconds and is feasibility search, not a linter.

**Alternative:** Solve with all current assignments locked — too slow and may report INFEASIBLE without pointing at cells.

### 3. Conflict UX

**Choice:**

- Cells in any conflict: rose ring (and keep lock/clear usable).
- Banner above the grid: count + “Undo” + “Restore last valid”.
- Expandable list: each item has type, resource names, day/hour labels; click selects the view mode that can show a involved resource and flashes the cells.
- Refused drops: toast only (locked / duration).
- Soft constraints: omitted from this error list (same as Generate ignoring soft).

**Why:** Toast alone disappears; a banner stays until the grid is clean. List is the resolution workflow: see why → go to cells → drag again or undo.

**Alternative:** Modal that must be dismissed before further edits — rejected; blocks the very drag needed to fix.

**Alternative:** Auto-Generate to repair — rejected as silent; Generate stays a user action.

### 4. Session undo and last-valid snapshot

**Choice:** Keep in Zustand (memory): `undoStack` of `{ timetable, locks? }` (timetable is enough if locks unchanged by drag) and `lastValidTimetable`. Push undo before each successful move/swap/place-from-drag. Update `lastValidTimetable` whenever `collectTimetableConflicts` is empty. Cap undo at ~20. Not persisted; IndexedDB still saves the possibly-invalid current timetable (autosave already persists mutations).

**Why:** Repair without a schema bump. Reload can reopen an invalid file; validator runs when the Timetable tab mounts.

**Alternative:** Persist last-valid in `.stt.json` — unnecessary for MVP.

### 5. Room view

**Choice:** Drop onto a cell in room view sets `roomId` to the active room and the cell’s day/hour (move or swap times). Teacher/group views keep `roomId`.

**Why:** The room grid’s empty cell means “this room at that time”.

### 6. Duration > 1 drawing

**Choice:** Still paint only the start cell (existing UI). Validator treats hours `[hourIndex, hourIndex + duration)`. Optional later: span rendering.

### 7. Implementation sketch

- `src/domain/timetableConflicts.ts` + tests.
- Store: `moveActivity(activityId, dayIndex, hourIndex, roomId?)`, `swapActivities(a, b)`, push undo.
- `TimetablePanel`: `draggable` on the card (not on lock/clear buttons); `onDragOver`/`onDrop` on `<td>`; `dataTransfer` activity id. Pointer fallback if HTML5 DnD is flaky on buttons.
- i18n keys under `timetable.*` and `conflicts.*`.

CP-SAT encoding: **no change**. Schema / IndexedDB: **no migration**.

## Risks / Trade-offs

- **[HTML5 DnD vs buttons on the card]** → Handle drag from a grip/subject area; ignore drag start from lock/clear.
- **[Local report ≠ full CP-SAT]** → Banner copy: these are local clashes; Generate may still fail on other hard constraints. Document in UI as “local checks”.
- **[Invalid timetable autosaved]** → Restore last valid is session-only; after reload user uses Undo history is gone — acceptable; they can Generate or drag again.
- **[Swap + third overlap]** → Allowed; list shows all pairs.

## Migration Plan

- Deploy frontend only. No file format change.
- Rollback = revert the UI/store/validator files.

## Open Questions

None that block implementation. Span drawing for duration > 1 is deferred.
