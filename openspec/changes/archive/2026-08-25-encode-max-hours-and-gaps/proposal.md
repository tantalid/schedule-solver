## Why

The UI and FET import already expose `studentsMaxGapsPerDay`, `teacherMaxGapsPerWeek`, `teacherMaxHoursDaily`, and `studentsMaxHoursDaily`, but CP-SAT encoding does not enforce them. Generate uses feasibility-first, so the current “prefer late hours” heuristic never runs; hard weight `100` is skipped entirely. Users set “max class windows per day = 0” and still get Thursday holes.

## What Changes

- Encode **hard** (`weight >= 100`) `teacherMaxHoursDaily` / `studentsMaxHoursDaily` as per-day occupied-hour cardinality in CP-SAT (applied in feasibility-first). Occupancy uses the same teacher/students ids as conflict encoding; year/group targets apply independently to descendants, not as one mixed timetable.
- Encode **hard** `studentsMaxGapsPerDay` as FET-style daily windows (empty countable hours strictly between first and last lesson that day). Not-available exclusion uses the same resource id as start blocking (no inherited parent slots).
- Encode **hard** `teacherMaxGapsPerWeek` as the sum of those daily windows over the week.
- Encode the same four types as **soft** (weight `< 100`) via slack in the objective when soft optimization is on; skip soft copies in feasibility-first.
- Keep locks and hard preferred starting times as start-domain pins; if they force a window under hard `maxGaps = 0`, the solve is infeasible.
- Remove the late-hour heuristic that pretended to implement gap constraints.
- Drop the “partially enforced” max-hours warning once cardinality is real; log how many hours/gap constraints were encoded.
- **No schema / `.stt.json` migration.** Domain types already exist.

## Capabilities

### New Capabilities

- (none)

### Modified Capabilities

- `constraints-core`: Require FET-aligned gap and max-hours semantics, occupancy identity, independent year/group explode, pinned starts, and that `weight >= 100` is actually solved as hard.
- `solver-cpsat`: Require occupancy, cardinality, and gap literals in the encoding plan; hard copies apply when `preferFeasibleFirst` is true.

## Impact

- `src/solver/encode.ts` — replace stubs with occupancy + constraint plan data; unit tests.
- `src/solver/worker.ts` — `newIntVar` / linear / bool relations for hours and gaps.
- Solve journal (`TimetablePanel` / `SolvePanel` via existing log callback) — counts, no new UI chrome.
- Locks stay as-is: a locked window that violates `maxGaps = 0` makes the model **INFEASIBLE**.
- Affected specs: `openspec/specs/constraints-core`, `openspec/specs/solver-cpsat`.

## Non-goals

- `teacherMaxGapsPerDay` (not in the MVP catalog).
- Auto-unlocking or ignoring locks to close windows.
- Changing the default `preferFeasibleFirst: true` Generate path.
- IIS / “which constraint failed” explanation beyond existing INFEASIBLE status and logs.
- Consecutive/grouped activities, building changes, or other deferred FET families.
- IndexedDB or `schemaVersion` changes.
