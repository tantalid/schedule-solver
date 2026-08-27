## MODIFIED Requirements

### Requirement: Core constraint catalog

The system SHALL support these constraint types: basic compulsory time/space, break times, teacher/students/room not available, teacher/students max hours daily, teacher/students min hours daily, teacher max gaps per week, students max gaps per day, min days between activities, activity preferred starting time, subject preferred room(s), activity preferred room(s).

#### Scenario: Min hours daily is in the catalog

- **GIVEN** the constraint add dialog is open
- **WHEN** the user opens the type list
- **THEN** `studentsMinHoursDaily` and `teacherMinHoursDaily` are offered (Ukrainian labels: Мін. годин класу на день / Мін. годин учителю на день)

### Requirement: Students-set targets expand independently

A `studentsMaxHoursDaily`, `studentsMinHoursDaily`, or `studentsMaxGapsPerDay` row targeting a year or group that has children SHALL apply the limit **independently** to each descendant students set (and to the named set if it has its own occupancy), not as one combined timetable. A group with no subgroups SHALL apply only to that group id. An omitted students set SHALL apply independently to every students set in the project tree (year, group, subgroup). Not-available hours excluded from a set’s countable gap sequence SHALL be only global breaks plus `studentsNotAvailable` / `teacherNotAvailable` slots stored for **that same** resource id (no parent/child inheritance), matching how start candidates are blocked today.

#### Scenario: Year constraint does not merge classes

- **GIVEN** hard `studentsMaxGapsPerDay` of `0` targeting year `5` which contains groups `5-A` and `5-B`
- **WHEN** the user generates
- **THEN** `5-A` and `5-B` are each required to have 0 gaps per day; a hole in `5-A` is not filled by a lesson in `5-B`

### Requirement: Pinned starts stay hard under hours and gaps

Locks and hard (`weight >= 100`) `activityPreferredStartingTime` SHALL continue to restrict an activity to that start (as the encoder already does). If those pins force a mid-day countable hole, too many occupied hours, or too few occupied hours on a day (under hard min hours), a hard hours/gap constraint SHALL make the solve fail rather than moving the pinned activity. Inactive (`active: false`) hours/gap rows SHALL be ignored.

#### Scenario: Hard preferred start can force infeasibility

- **GIVEN** hard `studentsMaxGapsPerDay` of `0` for `5-A` and hard preferred starting times that leave a countable empty hour between two lessons
- **WHEN** the user generates
- **THEN** the result is not `ok` and the previous timetable is not replaced with a violating assignment

## ADDED Requirements

### Requirement: Min hours daily is enforced

When an active `teacherMinHoursDaily` or `studentsMinHoursDaily` constraint has `weight >= 100`, the solver SHALL require occupied hours on each grid day to satisfy `minHours` for each targeted teacher or students set. Occupied hours SHALL use the same occupancy as max hours daily (duration-aware, exact ids on the activity, same calendar day). An omitted teacher or students set SHALL apply the floor independently to every teacher or every resolved students set respectively. Weight below `100` SHALL NOT make a feasibility-first solve fail solely because a day is below `minHours`.

- `allowEmptyDays: true`: a day with zero occupied hours SHALL satisfy the constraint; a day with at least one occupied hour SHALL have occupied hours `>= minHours`.
- `allowEmptyDays: false`: every grid day SHALL have occupied hours `>= minHours` (empty days are forbidden).

`minHours` of `0` SHALL always be satisfied. Combining hard min hours with hard max hours SHALL be allowed (typical even-load recipe: min 6 and max 7).

#### Scenario: Hard class min hours without empty days

- **GIVEN** class `9-A` has 31 duration-1 lessons, 5 days, 7 hours, hard `studentsMinHoursDaily` with `minHours` `6` and `allowEmptyDays` `false`, and hard `studentsMaxHoursDaily` with `maxHours` `7`
- **WHEN** the user generates a timetable
- **THEN** `9-A` has at least 6 occupied hours on every day (typical spread 7+6+6+6+6)

#### Scenario: Allow empty day

- **GIVEN** class `5-A` has hard `studentsMinHoursDaily` with `minHours` `4` and `allowEmptyDays` `true`
- **WHEN** the user generates
- **THEN** a day with no `5-A` lessons is allowed, and every day that has any `5-A` lesson has at least 4 occupied hours

#### Scenario: Soft min hours ignored in feasibility-first

- **GIVEN** the same constraint with weight `90`
- **WHEN** the user generates with feasibility-first (default)
- **THEN** a solution may have a day below 4 occupied hours; the solve SHALL NOT be `INFEASIBLE` solely due to that shortfall

### Requirement: Min hours form fields

When adding or editing `studentsMinHoursDaily` or `teacherMinHoursDaily`, the system SHALL require `minHours` (non-negative integer) and SHALL show a boolean `allowEmptyDays` control (Ukrainian: Дозволити порожній день). Multiple selected classes or teachers SHALL create one constraint row per target (empty list = all). Default `allowEmptyDays` SHALL be `false`.

#### Scenario: User sets class min hours

- **GIVEN** the add-constraint dialog is on type «Мін. годин класу на день»
- **WHEN** the user selects class `9-A`, min hours `6`, leaves empty days unchecked, weight 100, and saves
- **THEN** the project contains one `studentsMinHoursDaily` row with that class, `minHours` 6, and `allowEmptyDays` false
