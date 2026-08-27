## ADDED Requirements

### Requirement: Hard min hours in local conflict report

After each manual placement, move, swap, or clear, the local timetable conflict report SHALL include hard (`weight >= 100`) `teacherMinHoursDaily` and `studentsMinHoursDaily` violations when occupancy can be checked locally. Soft (`weight < 100`) min-hours rows SHALL NOT appear as blocking errors. Occupancy and `allowEmptyDays` semantics SHALL match the solver (empty day OK iff `allowEmptyDays` is true; otherwise every grid day must meet `minHours`).

#### Scenario: Move creates a short day

- **GIVEN** class `9-A` has hard `studentsMinHoursDaily` with `minHours` `6` and `allowEmptyDays` `false`, and Monday has 6 occupied hours
- **WHEN** the user moves one Monday lesson to Tuesday leaving Monday with 5 occupied hours
- **THEN** the conflict report lists a min-hours violation for `9-A` on Monday

#### Scenario: Empty day allowed

- **GIVEN** the same class with `allowEmptyDays` `true` and Wednesday has no lessons
- **WHEN** the report is computed
- **THEN** Wednesday is not listed as a min-hours violation
