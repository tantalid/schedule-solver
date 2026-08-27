## Context

See proposal.md for motivation. Today `encodeProject` builds boolean start vars, ExactlyOne, AtMostOne, and optional `softPenalties` on start keys. Worker only posts those bool constraints. Gap types currently add a late-hour penalty **only** when the constraint is soft **and** `preferFeasibleFirst` is false; Generate always passes `preferFeasibleFirst: true`, so the heuristic never runs. Hard max-hours emits a “partially enforced” warning and does nothing.

`or-tools-wasm/cp-sat` already exposes `newIntVar`, `addLinearConstraint`, `addBoolOr`, `addImplication`, and `minimize`. No new package. Domain types and `.stt.json` already store the four constraint kinds — **no schema / IndexedDB migration**.

## Goals / Non-Goals

**Goals:**

- Declarative occupancy + hours/gap data on `EncodingPlan`; worker applies CP-SAT only.
- Hard constraints present in the default Generate path.
- FET-style daily gaps; teacher weekly = sum of daily gaps.
- Unit-testable encoding without loading WASM.

**Non-Goals (design-level):**

- Changing worker protocol besides extending the plan payload.
- Conflict/IIS explanation.
- Changing AtMostOne identity (still exact `teacherIds` / `studentSetIds`).
- Inheriting not-available slots from parent years/groups onto children.

## Decisions

### 1. Occupancy from covering starts, not a second assignment layer

For each `(resourceKind, resourceId, day, hour)` collect start keys that already cover that slot (same buckets as AtMostOne). Occupied ⇔ at least one of those bools is true. AtMostOne already implies at most one covering start, so occupied = sum of covering literals.

**Alternative:** interval NoOverlap per resource — heavier, duplicates existing AtMostOne.

### 2. Countable hours for gaps exclude breaks and that resource’s not-available slots

Compact the day’s hour list to countable hours only. Empty cells in that sequence between first and last occupied are gaps. Treating a break as “occupied” would wrongly create gaps before the first real lesson when a leading break exists.

Max-hours uses **all** grid hours where a lesson actually covers the slot (breaks never occupy).

### 3. Gap encoding: `hasBefore` / `hasAfter` / `isGap`

For countable hours `h = 0..H-1` on a day:

- `hasBefore[h] ⇔ occupied[h-1] ∨ hasBefore[h-1]` (`hasBefore[0] = 0`)
- `hasAfter[h] ⇔ occupied[h+1] ∨ hasAfter[h+1]` (`hasAfter[H-1] = 0`)
- `isGap[h] ⇔ ¬occupied[h] ∧ hasBefore[h] ∧ hasAfter[h]`
- Students daily: `sum(isGap) ≤ maxGaps` (+ slack if soft)
- Teacher weekly: `sum over days of sum(isGap_d) ≤ maxGaps`

**Alternative:** `first`/`last` integer vars — same math, more bounds care on empty days. Bool chain is small (`H ≤ ~12`).

### 4. Plan shape (worker stays domain-free)

Extend `EncodingPlan` (names indicative):

- `occupiedGroups: { key, startKeys }[]` — occupied bool = OR of starts
- `maxHoursConstraints: { occupiedKeys, maxHours, weight }[]` — one per (resource, day)
- `gapConstraints: { days: { occupiedKeys }[], maxGaps, weight }[]` — students: one per (set, day) with `days.length === 1`; teachers: one per teacher with all days

Hard (`weight >= 100`): always posted. Soft: posted only when `!preferFeasibleFirst`, with `slack ≥ 0`, `sum ≤ bound + slack`, `minimize(slack * max(1, 100 - weight))` combined with existing start-key penalties.

Remove the late-hour gap heuristic and the max-hours “partially enforced” warning. Log counts from `encode.ts` via existing `warnings` / `client` log loop (or a dedicated `messages` array).

### 5. Feasibility-first vs soft

Do **not** change Generate’s `preferFeasibleFirst: true`. Hard hours/gaps must not be gated on that flag (that was the bug). Soft hours/gaps stay off in the default path, matching other soft types.

### 6. Locks and hard preferred starts

No special case. Locks and hard `activityPreferredStartingTime` already restrict start domains in `encodeProject`. If they force a window under hard `maxGaps = 0`, CP-SAT returns INFEASIBLE; UI already keeps the old timetable on `!ok`.

### 7. Occupancy identity and students-set explode

Occupied literals reuse conflict-bucket keys (`teacher:${id}`, `students:${id}`) from covering starts. Do **not** attach a subgroup lesson to the parent group’s occupancy.

A constraint row’s target list is resolved as:

- omitted teacher → every `project.teachers` id
- omitted students set → every id from `flattenStudentSets`
- year/group with children → that id plus each descendant, **each as its own** hours/gap instance
- leaf group/subgroup → that id only

Vacuous (no covering starts) instances are allowed; they add no extra restriction.

Hard threshold matches today’s encoder: `weight >= 100`.

### 8. Tests

Pure tests in `encode.test.ts` (and a small `countGaps(occupied[])` helper used by encoder comments/tests):

- Mid-day holes vs leading/trailing
- Break excluded
- Duration 2 occupies two hours
- Multi-teacher activity occupies each teacher
- Subgroup-only activity does not occupy parent group
- Hard gap/hours rows appear in the plan under `preferFeasibleFirst: true` when `weight >= 100`
- Soft rows omitted in that mode, present when `preferFeasibleFirst: false`
- Locked or hard-preferred-only starts that force a window still produce a hard gap constraint (infeasibility is the solver’s job)

Optional: one Node WASM smoke in existing spike style **only if** cheap; not required for MVP if encode tests pin the plan.

## Risks / Trade-offs

- **[INFEASIBLE after this ships]** Projects that already have hard `maxGaps = 0` plus locks/windows will stop “succeeding” with holes. → Expected; journal should mention encoded gap counts so the failure is not silent. Users unlock or relax weight.
- **[Model size]** Extra bools ≈ resources × days × hours × ~3. School-scale is fine vs start-var count. → If a later spike shows slowdown, gap bools are the first to profile — not in this change.
- **[Student hierarchy]** Mixing a year’s classes into one occupancy would invent fake “filled” holes. → Explode parent targets into independent per-set instances; occupancy stays exact-id.
- **[Soft + hard mix]** Two rows on the same class (hard 1 and soft 0) — both encoded; hard dominates. → No extra merge logic.

## Migration Plan

- No file format change; existing projects pick up enforcement on next Generate.
- Rollback = revert `encode.ts` / `worker.ts`; data unchanged.

## Open Questions

None that block implementation. Penalty scale `100 - weight` matches current preferred-start soft terms; keep it unless a later pass unifies soft scaling.
