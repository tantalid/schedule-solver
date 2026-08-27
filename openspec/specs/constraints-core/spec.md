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

### Requirement: Max hours daily is enforced

When an active `teacherMaxHoursDaily` or `studentsMaxHoursDaily` constraint has `weight >= 100`, the solver SHALL NOT assign more occupied hours than `maxHours` on any day for each targeted teacher or students set. Occupied hours SHALL be hours in which at least one of that resource’s activities covers the slot (duration-aware, same calendar day). An omitted teacher or students set SHALL apply the limit independently to every teacher or every resolved students set respectively. Weight below `100` SHALL NOT make a feasibility-first solve fail solely because the limit is exceeded. `maxHours` of `0` SHALL mean no occupied hours that day.

#### Scenario: Hard class max hours

- **GIVEN** class `5-A` has an active `studentsMaxHoursDaily` with `maxHours` `6` and weight `100`
- **WHEN** the user generates a timetable
- **THEN** `5-A` has at most 6 occupied hours on every day

#### Scenario: Soft max hours ignored in feasibility-first

- **GIVEN** the same constraint with weight `90`
- **WHEN** the user generates with feasibility-first (default)
- **THEN** a solution may exceed 6 hours per day; the solve SHALL NOT be `INFEASIBLE` solely due to that excess

#### Scenario: Zero max hours

- **GIVEN** teacher Alice has hard `teacherMaxHoursDaily` with `maxHours` `0`
- **WHEN** the user generates
- **THEN** Alice has no occupied hours on any day (or the solve is not `ok` if that is impossible)

### Requirement: Occupancy identity matches conflicts

A teacher T SHALL be occupied in a slot iff an active activity that lists T in `teacherIds` covers that slot. A students set S SHALL be occupied iff an active activity that lists S in `studentSetIds` covers that slot. Occupancy SHALL use the same resource ids as teacher/students conflict encoding (exact ids on the activity, not inferred parents). An activity with several teachers SHALL occupy each listed teacher for every covered hour. Activities SHALL NOT span days: duration covers consecutive hours starting at the chosen hour on that day only.

#### Scenario: Two teachers share a lesson

- **GIVEN** an activity lists teachers Alice and Bob and starts at Monday hour 2 with duration 1
- **WHEN** occupancy is computed
- **THEN** Alice and Bob are each occupied Monday hour 2

#### Scenario: Subgroup lesson is not mixed into the parent group

- **GIVEN** an activity lists only subgroup `5-A-1` and a gap/hours constraint targets group `5-A`
- **WHEN** occupancy for `5-A` is computed
- **THEN** that activity does not occupy `5-A` (it occupies `5-A-1` only)

### Requirement: Students-set targets expand independently

A `studentsMaxHoursDaily` or `studentsMaxGapsPerDay` row targeting a year or group that has children SHALL apply the limit **independently** to each descendant students set (and to the named set if it has its own occupancy), not as one combined timetable. A group with no subgroups SHALL apply only to that group id. An omitted students set SHALL apply independently to every students set in the project tree (year, group, subgroup). Not-available hours excluded from a set’s countable gap sequence SHALL be only global breaks plus `studentsNotAvailable` / `teacherNotAvailable` slots stored for **that same** resource id (no parent/child inheritance), matching how start candidates are blocked today.

#### Scenario: Year constraint does not merge classes

- **GIVEN** hard `studentsMaxGapsPerDay` of `0` targeting year `5` which contains groups `5-A` and `5-B`
- **WHEN** the user generates
- **THEN** `5-A` and `5-B` are each required to have 0 gaps per day; a hole in `5-A` is not filled by a lesson in `5-B`

### Requirement: FET-style gaps

A gap for a resource on a day SHALL be an empty **countable** hour strictly between that resource’s first and last occupied countable hour that day. Leading empty hours before the first lesson and trailing empty hours after the last lesson SHALL NOT count. Global break hours and hours where that resource is not available SHALL be excluded from the countable sequence (they SHALL NOT count as gaps and SHALL NOT create a gap by themselves). An empty day (no lessons) SHALL have zero gaps.

#### Scenario: Mid-day holes count

- **GIVEN** class `5-A` occupies hours 3, 5, and 7 on Thursday and hours 4 and 6 are countable empty hours
- **WHEN** gaps for that day are counted
- **THEN** the day has 2 gaps

#### Scenario: Edges are not gaps

- **GIVEN** class `5-A` occupies hours 2–7 on Friday (hour 1 empty) and hours 1–6 on Wednesday (hour 7 empty)
- **WHEN** gaps for those days are counted
- **THEN** both days have 0 gaps

#### Scenario: Break is not a gap

- **GIVEN** a global break on hour 4 and class `5-A` occupies hours 3 and 5 with no other empty countable hours between them
- **WHEN** gaps for that day are counted
- **THEN** the day has 0 gaps

### Requirement: Class max gaps per day is enforced

When an active `studentsMaxGapsPerDay` constraint has `weight >= 100`, each targeted students set SHALL have at most `maxGaps` gaps on every day. An omitted students set SHALL apply the limit independently as specified in students-set targeting. Weight below `100` SHALL NOT make a feasibility-first solve fail solely because a day has more gaps than `maxGaps`. `maxGaps` of `0` SHALL forbid mid-day countable holes.

#### Scenario: Hard zero windows

- **GIVEN** class `5-A` has active `studentsMaxGapsPerDay` with `maxGaps` `0` and weight `100`, and no pinned starts force a window
- **WHEN** the user generates a timetable
- **THEN** `5-A` has 0 gaps on every day

### Requirement: Teacher max gaps per week is enforced

When an active `teacherMaxGapsPerWeek` constraint has `weight >= 100`, each targeted teacher SHALL have a week-total of daily gaps (summed across days, each day using FET-style daily gaps) of at most `maxGaps`. An omitted teacher SHALL apply the limit independently to every teacher. Weight below `100` SHALL NOT make a feasibility-first solve fail solely because the week total exceeds `maxGaps`.

#### Scenario: Hard weekly cap

- **GIVEN** teacher Alice has active `teacherMaxGapsPerWeek` with `maxGaps` `2` and weight `100`
- **WHEN** the user generates a timetable
- **THEN** the sum of Alice’s daily gaps over the week is at most 2

### Requirement: Pinned starts stay hard under hours and gaps

Locks and hard (`weight >= 100`) `activityPreferredStartingTime` SHALL continue to restrict an activity to that start (as the encoder already does). If those pins force a mid-day countable hole or too many occupied hours, a hard hours/gap constraint SHALL make the solve fail rather than moving the pinned activity. Inactive (`active: false`) hours/gap rows SHALL be ignored.

#### Scenario: Hard preferred start can force infeasibility

- **GIVEN** hard `studentsMaxGapsPerDay` of `0` for `5-A` and hard preferred starting times that leave a countable empty hour between two lessons
- **WHEN** the user generates
- **THEN** the result is not `ok` and the previous timetable is not replaced with a violating assignment
