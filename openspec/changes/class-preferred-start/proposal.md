## Why

Schedulers need a class-level “when does this class start the day?” rule. Today only a single activity can have a preferred starting slot. Schools need 5-A to begin at lesson 1, or a second shift not before lesson 5, without locking every activity.

## What Changes

- Add time constraint `studentsPreferredStartingHour`: class(es), one grid hour, weight, active, and a **mode** dropdown:
  - `exactly` — first occupied countable hour of the day is that hour (not earlier, not later)
  - `notBefore` — no lessons before that hour (may start later)
  - `notAfter` — if the class has lessons that day, the first occupied hour is at or before that hour
- Empty class list = all students sets (same explode-as-independent-children rule as max-gaps).
- Applies every day of the grid. A day with no lessons for that set does not violate the constraint.
- Hard (`weight >= 100`) is encoded in feasibility-first Generate; soft is slack when optimizing.
- UI: add/edit constraint form gets a single-select hour and a mode `<select>`.
- **No `schemaVersion` bump** (additive Zod union). Old `.stt.json` files still load.

## Capabilities

### New Capabilities

- (none)

### Modified Capabilities

- `constraints-core`: Catalog + semantics for class preferred starting hour and the three modes.
- `data-model`: Persist the new constraint variant.
- `solver-cpsat`: Encode first-occupied-hour vs the chosen hour on countable occupancy.

## Impact

- `src/domain/types.ts`, `schema.ts`, constraint meta/form/crud, i18n (`uk`/`en`)
- `src/components/constraints/ConstraintFormDialog.tsx` — hour + mode dropdown
- `src/solver/encode.ts`, `applyHoursGaps.ts` / worker — occupancy already exists
- Spreadsheet constraint grid if it lists all time types

## Non-goals

- Per-day hour (different start Monday vs Friday) — one hour for the whole week.
- Teacher preferred beginning.
- FET import mapping (`ConstraintStudentsSetMinStartingHour`, early beginnings).
- Changing Generate’s `preferFeasibleFirst: true` default.
