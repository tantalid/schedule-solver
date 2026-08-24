# data-model Specification

## Purpose

Define the in-memory and on-disk domain model for timetable projects (FET-aligned entities).

## Requirements

### Requirement: Project schema version

The system SHALL represent a project with a numeric `schemaVersion` starting at `1` and SHALL reject unsupported versions on load.

#### Scenario: Load current version

- GIVEN a project file with `schemaVersion` equal to `1`
- WHEN the file is validated
- THEN validation succeeds

### Requirement: Time grid

The system SHALL store ordered lists of days and hours with unique names used as slot identifiers.

#### Scenario: Default week

- GIVEN a new sample project
- WHEN days and hours are listed
- THEN there is at least one day and one hour

### Requirement: FET-like student hierarchy

The system SHALL support students organized as years containing groups containing subgroups, allowing activities to reference any of those set names.

#### Scenario: Activity references a group

- GIVEN a year with a group `10-A`
- WHEN an activity lists students set `10-A`
- THEN the activity is valid

### Requirement: Activities

The system SHALL store activities with id, subject, teachers[], studentsSets[], duration, activityGroupId, active flag, and optional tags.

#### Scenario: Inactive activity

- GIVEN an activity with `active` false
- WHEN the solver runs
- THEN that activity is not scheduled

### Requirement: Rooms and buildings

The system SHALL store buildings and rooms with optional building reference and capacity.

### Requirement: Constraints collection

The system SHALL store time and space constraints as typed records with `weightPercentage` and `active` fields.
