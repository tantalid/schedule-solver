## MODIFIED Requirements

### Requirement: Encoding

The system SHALL encode activities as boolean start variables with ExactlyOne, and resource conflicts (teachers, students sets, rooms) as AtMostOne over covering starts. The system SHALL also encode per-slot occupancy for teachers and students sets from those same covering-start buckets (exact `teacherIds` / `studentSetIds` on the activity), enforce hard max-hours-daily as a per-day occupancy sum upper bound, enforce hard min-hours-daily as a per-day occupancy sum lower bound (with empty-day option), and enforce hard student daily gaps and teacher weekly gaps from occupancy on countable hours (excluding breaks and that resource’s not-available hours). Occupancy SHALL NOT invent parent-set covering starts that conflict encoding does not use.

#### Scenario: Occupancy follows duration

- **GIVEN** an activity of duration 2 that starts at hour 3
- **WHEN** occupancy is built
- **THEN** that resource is occupied in hours 3 and 4 of that day

#### Scenario: Occupancy keys match conflict buckets

- **GIVEN** an activity lists student set `g1a` only
- **WHEN** occupancy groups are built
- **THEN** covering starts appear under `students:g1a` and not under a parent year id unless that year id is also listed on the activity

### Requirement: Hard hours and gaps apply in feasibility-first

When `preferFeasibleFirst` is true (Generate and the solver client default), the system SHALL still add hard (`weight >= 100`) `teacherMaxHoursDaily`, `studentsMaxHoursDaily`, `teacherMinHoursDaily`, `studentsMinHoursDaily`, `studentsMaxGapsPerDay`, and `teacherMaxGapsPerWeek` constraints to the CP-SAT model. The system SHALL omit the soft (weight `< 100`) forms of those constraints from the feasibility-first model. The system SHALL NOT substitute a late-hour heuristic for these types. Locks and hard preferred starting times SHALL keep restricting start domains as they do today.

#### Scenario: Generate respects hard zero windows

- **GIVEN** a project with hard `studentsMaxGapsPerDay` of `0` for class `5-A` and no pins that force a window
- **WHEN** Generate runs with the default feasibility-first option
- **THEN** the returned timetable has 0 gaps for `5-A` on every day

#### Scenario: Locked window is infeasible

- **GIVEN** hard `studentsMaxGapsPerDay` of `0` for class `5-A` and locks (or hard preferred starting times) that force a mid-day empty countable hour between two pinned lessons
- **WHEN** Generate runs
- **THEN** the result is `INFEASIBLE` (or otherwise not `ok`) and the previous timetable is not replaced with a violating assignment

#### Scenario: Generate respects hard min hours

- **GIVEN** class `9-A` has hard `studentsMinHoursDaily` with `minHours` `6` and `allowEmptyDays` `false`
- **WHEN** Generate runs with the default feasibility-first option
- **THEN** the returned timetable has at least 6 occupied hours for `9-A` on every day

### Requirement: Soft hours and gaps use slack

When soft optimization is enabled (`preferFeasibleFirst` false), the system SHALL encode weight `< 100` max-hours, min-hours, and gap constraints as slack on the same occupancy sums, minimized in the objective (higher FET weight → higher penalty per unit of excess or shortfall). Hard copies SHALL remain hard.

#### Scenario: Soft gap excess is optimized

- **GIVEN** `studentsMaxGapsPerDay` with `maxGaps` `0` and weight `95` and no hard constraint forbidding windows
- **WHEN** solving with soft optimization enabled
- **THEN** the solver remains feasible if windows exist and prefers solutions with fewer gaps

#### Scenario: Soft min-hours shortfall is optimized

- **GIVEN** `studentsMinHoursDaily` with `minHours` `6`, `allowEmptyDays` `false`, weight `90`, and no hard floor
- **WHEN** solving with soft optimization enabled
- **THEN** the solver remains feasible if a day is below 6 occupied hours and prefers solutions with less shortfall

### Requirement: Encode counts in solve log

The system SHALL write how many max-hours, min-hours, and gap constraint instances were added to the model (hard vs skipped-soft) into the solve log stream.

#### Scenario: Journal shows encoded constraints

- **GIVEN** five hard `studentsMaxGapsPerDay` rows
- **WHEN** the user generates
- **THEN** the journal includes a line indicating those gap constraints were encoded

## ADDED Requirements

### Requirement: Min hours occupancy bound

Hard min-hours SHALL use the same per-day occupancy bools as max-hours. When `allowEmptyDays` is false, the occupancy sum for that resource-day SHALL be at least `minHours`. When `allowEmptyDays` is true, if the day is used (OR of occupancy), the occupancy sum SHALL be at least `minHours`; an unused day SHALL not contribute a shortfall.

#### Scenario: Empty day with allowEmptyDays true

- **GIVEN** hard `teacherMinHoursDaily` with `minHours` `3` and `allowEmptyDays` `true` for Alice, and Alice has no lessons on Friday
- **WHEN** Generate runs
- **THEN** Friday does not violate the constraint
