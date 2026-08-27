## ADDED Requirements

### Requirement: Import min hours daily

The system SHALL import FET tags `ConstraintStudentsSetMinHoursDaily`, `ConstraintStudentsMinHoursDaily`, `ConstraintTeacherMinHoursDaily`, and `ConstraintTeachersMinHoursDaily` into `studentsMinHoursDaily` / `teacherMinHoursDaily`. It SHALL map `Minimum_Hours_Daily` to `minHours` and `Allow_Empty_Days` (`true`/`false`) to `allowEmptyDays`. Omitted entity (Teachers / Students variants) SHALL mean all, matching max-hours import. These tags SHALL NOT appear as unsupported in diagnostics.

#### Scenario: Students set min hours from FET

- **GIVEN** a `.fet` file with `ConstraintStudentsSetMinHoursDaily` for students `9-A`, `Minimum_Hours_Daily` 6, `Allow_Empty_Days` false, weight 100
- **WHEN** it is imported
- **THEN** the project contains `studentsMinHoursDaily` with that set, `minHours` 6, `allowEmptyDays` false, and the tag is not listed as unsupported
