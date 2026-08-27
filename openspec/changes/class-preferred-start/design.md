## Context

See proposal.md. Occupancy groups and countable-hour compaction already exist for class max-gaps (`encode.ts` / `applyHoursGaps.ts`). The constraint form is metadata-driven (`CONSTRAINT_TYPES` + `ConstraintFormDialog`). Hour fields today are multi-select and, with day, become cartesian slots — this type needs **one** hour and **no** day list.

## Goals / Non-Goals

**Goals:**

- One Zod/time-constraint variant; mode as an enum on the row, not three types.
- Reuse student occupancy + `studentTargets` explode.
- Hard in Generate; soft slack like max-hours.

**Non-Goals:**

- New CP-SAT package APIs.
- `schemaVersion` increment (additive union).
- FET import.

## Decisions

### 1. Type name `studentsPreferredStartingHour`

Aligns with `studentsMaxGapsPerDay` / `studentsMaxHoursDaily`. Mode is `exactly | notBefore | notAfter` (UI uk: «Саме в цей урок» / «Не раніше» / «Не пізніше»).

**Alternative:** three separate types — worse for one dropdown.

### 2. First occupied hour on countable sequence

Map `hourId` → hour index in the full grid, then to index in that day’s countable hours (same skip rules as gaps). If the chosen hour is a break or not-available for that set, it is not countable:

- `exactly` / `notAfter` on a day with lessons cannot place first occupied there → hard INFEASIBLE (warn in encode log).
- `notBefore`: “before” means countable hours whose grid index is `<` chosen index (breaks before H do not occupy).

Empty day (no occupied countable hours): all three modes satisfied.

### 3. CP-SAT (hard)

Let `occ[h]` be occupied bools on countable hours in order, `H` = index of chosen hour in that sequence (or “missing”).

- **notBefore**: `occ[h] = 0` for all countable `h` with gridHour < chosenHour.
- **exactly**: notBefore, plus if `dayUsed = OR(occ)` then `occ[H]` (chosen must be countable).
- **notAfter**: `dayUsed => OR(occ[h] for gridHour <= chosenHour)`.

Soft: one 0/1 slack per (set, day); `minimize(slack * (100 - weight))` only when `!preferFeasibleFirst`. Extend `EncodingPlan` with `preferredStartConstraints: { occupiedKeys, chosenKey?, mode, weight }[]` rather than stuffing into gap rows.

### 4. Form field

Add `ConstraintField` `'startMode'` and form field `startMode`. Hour: single `<select>` when this type (first of `hourIds`, require length 1). Do not treat hour+missing day as slot cartesian (`needsSlots` stays day∧hour).

### 5. Schema

No IndexedDB / `schemaVersion` migration. New union member; unknown old files unchanged.

## Risks / Trade-offs

- **[INFEASIBLE with maxGaps = 0 and exactly period 1]** Compact days may be overconstrained with locks. → Same as other hard time rules; journal encode counts.
- **[Chosen hour is a break]** Encode warning; hard exactly/notAfter infeasible on days with lessons. → Surface in solve log.
- **[Soft + Generate]** Users set weight 90 and see no effect on Generate. → Same as other soft types; default weight 100 in the form.

## Migration Plan

- Deploy; existing projects gain a new type in the add dialog.
- Rollback = revert domain + solver + dialog; data with the new type would fail Zod on old code (acceptable for unreleased additive type).

## Open Questions

None.
