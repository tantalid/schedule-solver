## 1. Occupancy and gap math

- [x] 1.1 Add a pure `countGaps(occupied: boolean[])` helper (empty countable hours strictly between first and last occupied; empty/all-false → 0) and verify unit tests for mid-day holes, leading/trailing edges, and all-empty
- [x] 1.2 Extend `EncodingPlan` with `occupiedGroups`, `maxHoursConstraints`, and `gapConstraints` as in design.md (empty arrays on the no-days early return) and verify TypeScript compiles and existing `encode.test.ts` still passes
- [x] 1.3 Build occupancy groups from covering starts using the same ids as conflict buckets (exact `teacherIds` / `studentSetIds`, duration-aware) and verify a duration-2 start at hour 3 occupies hours 3 and 4, a two-teacher lesson occupies both teachers, and a subgroup-only activity does not occupy the parent group

## 2. Max hours daily

- [x] 2.1 Encode hard `teacherMaxHoursDaily` / `studentsMaxHoursDaily` as one plan row per (resource, day) with occupancy keys for that day; omitted entity → every teacher / every students set; skip inactive; verify `preferFeasibleFirst: true` still includes weight-100 rows
- [x] 2.2 Omit weight `< 100` max-hours rows when `preferFeasibleFirst` is true and include them when false; verify with encode tests
- [x] 2.3 Remove the “partially enforced” max-hours warning and verify it no longer appears in `plan.warnings`

## 3. Gaps

- [x] 3.1 For each resolved students-set target (omit → flattenStudentSets; year/group → independent descendants, not mixed occupancy), compact countable hours per day (drop global breaks and that set’s own not-available hours only) and emit one `gapConstraints` row per day for hard `studentsMaxGapsPerDay`; verify a subgroup-only activity does not occupy the parent group, and that a break between lessons yields adjacent countable occupied keys with maxGaps 0 still feasible
- [x] 3.2 Encode hard `teacherMaxGapsPerWeek` as one row per teacher with `days[]` for the whole week (same countable-hour rules using teacher not-available); omitted teacher → every teacher; verify a single weekly row, not per-day rows
- [x] 3.3 Soft gap rows follow the same preferFeasibleFirst gating as max-hours; verify encode tests
- [x] 3.4 Delete the late-hour gap heuristic (`hourIndex >= hours - 2` tied to gap constraint types) and verify no such `softPenalties` are produced from those types

## 4. Worker

- [x] 4.1 In `worker.ts`, create occupied bools (OR/sum of covering starts) and post hard `sum(occupied) ≤ maxHours` linear constraints; verify a tiny in-memory plan with maxHours 1 cannot select two occupied hours on the same day (unit test of a small apply helper if WASM is too heavy in vitest; otherwise encode-plan assertions plus a comment that worker wiring is covered by typecheck)
- [x] 4.2 Post hard gap constraints using hasBefore / hasAfter / isGap chains and `sum(isGap) ≤ maxGaps` (weekly = sum over days); verify TypeScript compiles and gap chain is covered by a focused helper test where possible
- [x] 4.3 When `!preferFeasibleFirst`, add non-negative slack on soft hours/gap rows, `sum ≤ bound + slack`, and fold `slack * max(1, 100 - weight)` into the existing minimize objective with start-key penalties; verify soft rows do not add hard upper bounds

## 5. Logs and verification

- [x] 5.1 Push a solve-log line from encode (via existing warnings/messages → client log) with hard vs skipped-soft counts for max-hours and gaps; verify `encode.test.ts` expects that string when five hard class-gap rows exist
- [x] 5.2 Run `npm test` and `npm run build` and verify both succeed
