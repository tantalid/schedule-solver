# import-fet Specification

## Purpose

Import FET `.fet` XML files into the domain model with diagnostics for unsupported content.

## Requirements

### Requirement: Parse core entities

The system SHALL import days, hours, subjects, activity tags, teachers, students hierarchy, activities, buildings, and rooms from a UTF-8 `.fet` file.

#### Scenario: Tiny school fixture

- GIVEN `fixtures/fet/tiny-school.fet`
- WHEN it is imported
- THEN teachers, students sets, and activities are present in the project

### Requirement: Supported core constraints

The system SHALL import the core MVP constraint tags documented in `docs/fet-format.md`.

### Requirement: Unsupported constraint diagnostics

The system SHALL NOT fail the import solely because unsupported `Constraint*` tags are present; it SHALL report each unsupported tag name and count in diagnostics.

#### Scenario: test-all-constraints file

- GIVEN `test-all-constraints-official.fet`
- WHEN imported
- THEN diagnostics list unsupported constraint tags with counts greater than zero

### Requirement: Round-trip readiness

The parser architecture SHALL keep original FET names/ids so a future `.fet` exporter can be added without remapping primary keys.
