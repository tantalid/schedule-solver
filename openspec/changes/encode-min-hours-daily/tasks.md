## 1. Domain

- [x] 1.1 Add `studentsMinHoursDaily` and `teacherMinHoursDaily` to `TimeConstraint` and the Zod union (`minHours` non-negative int, `allowEmptyDays` boolean, optional target id) and verify a fixture with both rows parses and an old sample project still parses
- [x] 1.2 Register both types in `constraintMeta` (`valueKind: 'minHours'`, field `allowEmptyDays`, multi teacher/class, `emptyEntityMeansAll`) and verify they appear in `CONSTRAINT_TYPES`
- [x] 1.3 Wire `constraintForm` / crud / list labels (one row per target, default `allowEmptyDays: false`) and verify form tests for class/teacher, empty-days true/false, and empty target = all

## 2. UI and i18n

- [x] 2.1 In the constraint dialog add a min-hours value field and «Дозволити порожній день» checkbox; verify uk+en strings exist and type names are «Мін. годин класу на день» / «Мін. годин учителю на день»

## 3. Solver

- [x] 3.1 Extend `EncodingPlan` with min-hours rows from the same occupancy keys as max-hours (same explode); hard included when `preferFeasibleFirst`, soft omitted then; verify encode tests for min 6 / no empty days, allow-empty (empty day has no lower bound), omitted target, and skipped-soft under feasibility-first
- [x] 3.2 Apply min-hours in `applyHoursGaps.ts` (`sum >= minHours`, or `sum >= minHours * dayUsed` when `allowEmptyDays`) with soft slack when not feasibility-first and verify TypeScript build
- [x] 3.3 Include min-hours counts in `hoursGapsLogLine` and verify the string in encode tests

## 4. Import and conflicts

- [x] 4.1 Map the four FET min-hours-daily tags in `parseFet.ts` / `supportedConstraints.ts` and document them in `docs/fet-format.md`; verify a fixture with `ConstraintStudentsSetMinHoursDaily` imports `minHours` and `allowEmptyDays` and is not listed as unsupported
- [x] 4.2 Report hard min-hours violations in `timetableConflicts.ts` (same occupancy as max-hours; empty day OK iff `allowEmptyDays`) and verify conflict tests for a short day vs an allowed empty day

## 5. Verify

- [x] 5.1 Run `npm test` and `npm run build` and verify both succeed
