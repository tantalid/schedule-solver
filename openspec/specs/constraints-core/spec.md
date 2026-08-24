# constraints-core Specification

## Purpose

Define the MVP constraint types and hard vs soft semantics.

## Requirements

### Requirement: Core constraint catalog

The system SHALL support these constraint types: basic compulsory time/space, break times, teacher/students/room not available, teacher/students max hours daily, teacher max gaps per week, students max gaps per day, min days between activities, activity preferred starting time, subject preferred room(s), activity preferred room(s).

### Requirement: Weight semantics

The system SHALL treat `weightPercentage` of `100` as hard and any value in `[0, 100)` as soft (objective penalty). Some constraints (basic compulsory, breaks, not-available) SHALL always be enforced as hard when active.

#### Scenario: Soft min days

- GIVEN `minDaysBetweenActivities` with weight `95`
- WHEN solving with soft optimization enabled
- THEN violations increase the objective rather than forcing infeasibility

### Requirement: Constraint editor

The system SHALL list active constraints and allow toggling `active` and editing weight for soft-capable types.
