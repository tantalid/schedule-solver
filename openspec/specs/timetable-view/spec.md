# timetable-view Specification

## Purpose

Display and manually edit generated timetables.

## Requirements

### Requirement: Multi-perspective grids

The system SHALL display the timetable filtered by teacher, by students set, or by room.

#### Scenario: Teacher view

- GIVEN a solved timetable
- WHEN the user selects a teacher
- THEN only that teacher's assignments appear in the day×hour grid

### Requirement: Cell contents

Each occupied cell SHALL show subject (and optionally teacher/room depending on view).

### Requirement: Manual placement

The system SHALL allow placing an unassigned or selected activity into an empty feasible cell and SHALL detect basic conflicts (teacher/students/room overlap).

### Requirement: Locks

The system SHALL allow locking an assignment to a starting time so subsequent solves treat it as a preferred/fixed start (hard when locked).

#### Scenario: Lock survives regenerate

- GIVEN a locked assignment for activity A at Monday/2nd hour
- WHEN the user regenerates the timetable
- THEN activity A still starts at that slot if feasible
