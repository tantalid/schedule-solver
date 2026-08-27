## Why

A class with 31 lessons on a 5-day × 7-hour grid can currently be packed as 7+7+7+7+3. FET balances this with **min hours daily** plus existing **max hours daily**. Schedule Solver already encodes max hours; without a floor, Generate has no reason to spread load across days.

## What Changes

- Add time constraints `studentsMinHoursDaily` and `teacherMinHoursDaily`: optional target (omit = all, same explode as max hours), `minHours`, `allowEmptyDays`, weight, active.
- Encode hard (`weight >= 100`) min hours in feasibility-first Generate using the same occupancy sums as max hours. Soft copies use slack only when not feasibility-first.
- `allowEmptyDays: true` — a day with no lessons is OK; a day with any lesson must have at least `minHours`. `false` — every grid day must have at least `minHours` occupied (no empty day).
- UI: add/edit form like max hours, plus a checkbox «Дозволити порожній день». Ukrainian names: «Мін. годин класу на день» / «Мін. годин учителю на день».
- FET import: `ConstraintStudentsSetMinHoursDaily` / `ConstraintStudentsMinHoursDaily` / `ConstraintTeacherMinHoursDaily` / `ConstraintTeachersMinHoursDaily` (`Minimum_Hours_Daily`, `Allow_Empty_Days`).
- Local drag-and-drop conflict report includes hard min-hours violations.
- **No `schemaVersion` bump** (additive Zod union).

## Capabilities

### New Capabilities

- (none)

### Modified Capabilities

- `constraints-core`: Catalog + semantics for teacher/students min hours daily and `allowEmptyDays`.
- `data-model`: Persist the two new constraint variants.
- `solver-cpsat`: Encode min occupancy per day (hard in Generate; soft slack when optimizing).
- `import-fet`: Map the four FET min-hours-daily tags instead of reporting them as unsupported.
- `validation-diagnostics`: Surface hard min-hours in the local timetable conflict list.

## Impact

- `src/domain/types.ts`, `schema.ts`, constraint meta/form/crud, i18n (`uk`/`en`)
- `src/solver/encode.ts`, `applyHoursGaps.ts` — extend hours plan (min as well as max)
- `src/import/fet/parseFet.ts`, `supportedConstraints.ts`, `docs/fet-format.md`
- `src/domain/timetableConflicts.ts`
- Tests: schema, form, encode, FET parse, conflicts

## Non-goals

- A single “even spread” type (FET does not have one; min+max is the recipe).
- Changing Generate’s `preferFeasibleFirst: true` default.
- `schemaVersion` increment.
- Auto-computing min/max from weekly lesson count in the UI (user enters 6 and 7).
