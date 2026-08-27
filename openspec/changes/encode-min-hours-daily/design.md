## Context

See proposal.md. Max-hours already explode per (resource, day) into `EncodingPlan.maxHoursConstraints` and `boundSum` (`sum <= max`). Occupancy keys and `teacherTargets` / `studentTargets` are reused. Constraint forms are metadata-driven (`CONSTRAINT_TYPES` + `ConstraintFormDialog`). FET import already maps the four max-hours tags; min-hours tags are currently unsupported.

## Goals / Non-Goals

**Goals:**

- Mirror max-hours: two types, omit-target = all, same occupancy keys.
- Encode empty-day option in CP-SAT without a second occupancy definition.
- FET import + local conflict report in the same change so Generate, import, and drag-drop agree.

**Non-Goals:**

- New CP-SAT package APIs.
- `schemaVersion` increment (additive Zod union; no IndexedDB migration).
- Auto-suggesting min/max from weekly lesson count.

## Decisions

### 1. Two types, not one “even load”

`studentsMinHoursDaily` / `teacherMinHoursDaily` match FET and the existing max-hours pair. Even load for 31 lessons / 5 days is user-entered min 6 + max 7.

**Alternative:** a single evenness type — not in FET, harder to import.

### 2. Occupancy = max-hours occupancy (all grid hours)

Min hours count occupied slots the same way as max hours: every grid hour, duration-aware, exact ids. Do **not** compact to countable hours (breaks/not-available). A break hour that is never occupied does not help meet the floor; a lesson covering a break is already forbidden by other hard rules.

**Alternative:** countable-only occupancy — would diverge from FET Max/Min Hours Daily, which count scheduled hours on the day grid.

### 3. CP-SAT (hard)

Reuse `occupiedKeysForDay`. Per (resource, day):

- `allowEmptyDays: false`: `sum(occ) >= minHours`
- `allowEmptyDays: true`: `dayUsed = OR(occ)`; `sum(occ) >= minHours * dayUsed` (empty day: `0 >= 0`)

Add `minHoursConstraints: { occupiedKeys, minHours, allowEmptyDays, weight }[]` on `EncodingPlan`. Apply in `applyHoursGaps.ts` next to max-hours. Soft (`!preferFeasibleFirst`): integer slack for shortfall (`minHours - sum` or `minHours * dayUsed - sum`), penalty `slack * (100 - weight)`. Extend `hoursGapsLogLine` with hard vs skipped-soft min-hours counts.

`minHours` of `0` is a no-op.

### 4. Form fields

New `valueKind: 'minHours'` and field `allowEmptyDays` (checkbox). Default `allowEmptyDays: false`, default `minHours: 1`. Multi class/teacher explode like max hours. Ukrainian: «Мін. годин класу на день» / «Мін. годин учителю на день» / «Дозволити порожній день».

**Alternative:** reuse `valueKind: 'maxHours'` with a different label — confusing for i18n and validation copy.

### 5. Schema and FET

No IndexedDB / `schemaVersion` migration. New union members; old `.stt.json` still loads.

FET: parse `Minimum_Hours_Daily` and `Allow_Empty_Days` (`true`/`false`, case-insensitive). Teachers/Students (no entity child) → omit id. Update `supportedConstraints.ts` and `docs/fet-format.md`.

### 6. Local conflicts

Same occupancy sets as max-hours in `timetableConflicts.ts`. Violation if occupied count `< minHours`, except occupied count `=== 0` and `allowEmptyDays`. New conflict kinds `studentsMinHoursDaily` / `teacherMinHoursDaily`.

## Risks / Trade-offs

- **[INFEASIBLE with min 6 + max 6 and 31 lessons]** 5×6 = 30, cannot place 31. → User must set max 7; do not silently drop min. Journal encode counts.
- **[Soft + Generate]** Weight 90 has no effect on default Generate. → Same as max-hours; form default weight 100.
- **[allowEmptyDays false + leftover day]** A class with fewer lessons than `minHours * days` is INFEASIBLE. → Correct FET behavior; user can enable empty days or lower min.
- **[Unarchived catalog deltas]** `class-preferred-start` also MODIFIES the core catalog. Archive/sync order may need a catalog merge. → This delta is based on current main specs; archive later reconciles the type list.

## Migration Plan

- Deploy; existing projects gain two types in the add dialog; FET files with min-hours tags import instead of diagnostics.
- Rollback = revert domain + solver + import + conflicts; `.stt.json` with the new types would fail Zod on old code (acceptable for unreleased additive types).

## Open Questions

None.
