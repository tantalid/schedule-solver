## ADDED Requirements

### Requirement: Min hours daily records

The project schema SHALL accept time constraint variants `studentsMinHoursDaily` and `teacherMinHoursDaily` with `weight`, `active`, optional `studentsSetId` or `teacherId` respectively, `minHours` (non-negative integer), and `allowEmptyDays` (boolean). Existing `schemaVersion` `1` files without these variants SHALL still load.

#### Scenario: Round-trip

- **GIVEN** a project containing `studentsMinHoursDaily` for class `9-A`, `minHours` `6`, `allowEmptyDays` `false`
- **WHEN** the project is saved as `.stt.json` and loaded
- **THEN** validation succeeds and the constraint fields are unchanged
