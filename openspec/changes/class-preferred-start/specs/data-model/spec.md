## ADDED Requirements

### Requirement: Students preferred starting hour record

The project schema SHALL accept a time constraint variant `studentsPreferredStartingHour` with `weight`, `active`, optional `studentsSetId`, `hourId`, and `mode` in `{ exactly, notBefore, notAfter }`. Existing `schemaVersion` `1` files without this variant SHALL still load.

#### Scenario: Round-trip

- **GIVEN** a project containing `studentsPreferredStartingHour` for class `5-A`, hour `h1`, mode `exactly`
- **WHEN** the project is saved as `.stt.json` and loaded
- **THEN** validation succeeds and the constraint fields are unchanged
