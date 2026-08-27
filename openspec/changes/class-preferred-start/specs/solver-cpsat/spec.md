## MODIFIED Requirements

### Requirement: Encoding

The system SHALL encode activities as boolean start variables with ExactlyOne, and resource conflicts (teachers, students sets, rooms) as AtMostOne over covering starts. The system SHALL also encode per-slot occupancy for teachers and students sets from those same covering-start buckets (exact `teacherIds` / `studentSetIds` on the activity), enforce hard max-hours-daily as a per-day occupancy sum, and enforce hard student daily gaps and teacher weekly gaps from occupancy on countable hours (excluding breaks and that resource’s not-available hours). Occupancy SHALL NOT invent parent-set covering starts that conflict encoding does not use. The system SHALL encode hard `studentsPreferredStartingHour` from the same countable student occupancy: first occupied hour vs the chosen grid hour according to mode `exactly`, `notBefore`, or `notAfter`.

#### Scenario: Occupancy follows duration

- **GIVEN** an activity of duration 2 that starts at hour 3
- **WHEN** occupancy is built
- **THEN** that resource is occupied in hours 3 and 4 of that day

#### Scenario: Occupancy keys match conflict buckets

- **GIVEN** an activity lists student set `g1a` only
- **WHEN** occupancy groups are built
- **THEN** covering starts appear under `students:g1a` and not under a parent year id unless that year id is also listed on the activity

#### Scenario: Hard exactly uses occupancy

- **GIVEN** hard `studentsPreferredStartingHour` mode `exactly` for `g1a` at hour index 0
- **WHEN** the encoding plan is built with feasibility-first
- **THEN** the plan includes a preferred-start constraint instance for `g1a` (not dropped as a late-hour heuristic)

## ADDED Requirements

### Requirement: Preferred start hard in feasibility-first

When `preferFeasibleFirst` is true, the system SHALL add hard (`weight >= 100`) `studentsPreferredStartingHour` constraints to the CP-SAT model and SHALL omit weight `< 100` copies. Soft copies SHALL use per-day slack in the objective when soft optimization is on.

#### Scenario: Soft skipped on Generate

- **GIVEN** `studentsPreferredStartingHour` with weight `90`
- **WHEN** Generate runs feasibility-first
- **THEN** the solve SHALL NOT be `INFEASIBLE` solely because the first hour does not match the preferred hour
