## MODIFIED Requirements

### Requirement: Core constraint catalog

The system SHALL support these constraint types: basic compulsory time/space, break times, teacher/students/room not available, teacher/students max hours daily, teacher max gaps per week, students max gaps per day, min days between activities, activity preferred starting time, students preferred starting hour (class day start), subject preferred room(s), activity preferred room(s).

#### Scenario: Class preferred start is in the catalog

- **GIVEN** the constraint add dialog is open
- **WHEN** the user opens the type list
- **THEN** `studentsPreferredStartingHour` is offered (Ukrainian label: Бажаний час початку занять класу)

## ADDED Requirements

### Requirement: Class preferred starting hour

The system SHALL store an active `studentsPreferredStartingHour` constraint with a target students set (omitted = all, exploded independently like other class hours/gap rows), one grid `hourId`, a mode of `exactly`, `notBefore`, or `notAfter`, and a weight. The constraint SHALL apply on every day of the grid. Countable occupancy SHALL match class max-gaps (breaks and that set’s not-available hours excluded). Let *first occupied hour* be the earliest countable occupied hour that day, if any.

- **exactly**: if the set has at least one lesson that day, first occupied hour SHALL be the chosen hour (no lessons before it, and a lesson covering that hour).
- **notBefore**: the set SHALL have no occupied countable hour before the chosen hour (later start is allowed). A day with no lessons SHALL satisfy the constraint.
- **notAfter**: if the set has at least one lesson that day, first occupied hour SHALL be at or before the chosen hour.

Weight `>= 100` SHALL be hard. Weight below `100` SHALL NOT make a feasibility-first solve fail solely due to this constraint.

#### Scenario: Exactly at first period

- **GIVEN** class `5-A` has hard `studentsPreferredStartingHour` with hour = 1st period and mode `exactly`
- **WHEN** the user generates a timetable
- **THEN** on every day where `5-A` has lessons, those lessons start at period 1 (no empty countable hour before the first lesson, and period 1 is occupied)

#### Scenario: Not before (second shift)

- **GIVEN** class `8-B` has hard mode `notBefore` and chosen hour = 5th period
- **WHEN** the user generates
- **THEN** `8-B` has no lessons in periods 1–4; the first lesson may be period 5 or later

#### Scenario: Not after (early start)

- **GIVEN** class `5-A` has hard mode `notAfter` and chosen hour = 2nd period
- **WHEN** the user generates
- **THEN** on days with lessons, `5-A`’s first occupied hour is period 1 or 2

#### Scenario: Empty day is allowed

- **GIVEN** hard `exactly` for `5-A` at period 1
- **WHEN** a generated day has no `5-A` lessons
- **THEN** that day SHALL NOT violate the constraint

### Requirement: Mode dropdown in the constraint form

When adding or editing `studentsPreferredStartingHour`, the system SHALL require exactly one hour and SHALL show a single-select dropdown for mode with the three options (exactly / not before / not after). Multiple selected classes SHALL create one constraint row per class (empty class list = all).

#### Scenario: User picks notBefore

- **GIVEN** the add-constraint dialog is on type «Бажаний час початку занять класу»
- **WHEN** the user selects class `8-B`, hour 5, mode «Не раніше», weight 100, and saves
- **THEN** the project contains one `studentsPreferredStartingHour` row with that class, hour, and mode `notBefore`
