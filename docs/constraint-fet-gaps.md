# Constraint gaps: Schedule Solver vs FET

Source of truth for FET shapes: FET 7.10.1 Official mode and `fixtures/fet/test-all-constraints-official.fet`.  
Current app catalog: `src/domain/types.ts`, `src/domain/constraintMeta.ts`, import map in `src/import/fet/supportedConstraints.ts` + `parseFet.ts`.

This document lists **mismatches**: missing types, fields we ignore or do not encode, and semantics that differ from FET even when a tag is imported.

Legend:

| Status | Meaning |
| --- | --- |
| **OK** | Imported (if from FET) and enforced similarly to FET for MVP use |
| **Partial** | Stored and/or imported, but incomplete vs FET |
| **App-only** | Exists in Schedule Solver; no FET import mapping |
| **Unsupported** | FET type not imported (reported in import diagnostics) |

---

## Shared FET fields (all constraints)

| FET field | Schedule Solver | Gap |
| --- | --- | --- |
| `Weight_Percentage` (0–100) | `weight` | **OK**. `100` = hard; `<100` = soft. Soft is ignored in feasibility-first Generate unless an optimization pass runs. FET may still “prefer” soft during search in one pass. |
| `Active` | `active` | **OK** |
| `Comments` | — | **Unsupported**. FET free-text comments on constraints are dropped on import and have no UI field. |
| `Number_of_*` counters | — | **Ignored**. FET stores counts (`Number_of_Break_Times`, `Number_of_Activities`, …). We use array length of slots / ids / rooms. |

Singular vs plural FET tags (`ConstraintTeacher…` vs `ConstraintTeachers…`, `…StudentsSet…` vs `…Students…`): when the resource child is omitted, we treat the rule as **all** teachers / all students sets (same idea as FET “for all”).

---

## 1. Supported / mapped time constraints — field detail

### 1.1 `basicCompulsoryTime` ← `ConstraintBasicCompulsoryTime`

| Field | FET | App | Gap |
| --- | --- | --- | --- |
| (none beyond shared) | yes | yes | **OK**. Always treated as hard when active. |

### 1.2 `breakTimes` ← `ConstraintBreakTimes`

| Field | FET | App | Gap |
| --- | --- | --- | --- |
| `Break_Time` / `Day`+`Hour` | list of day+hour names | `slots: { dayId, hourId }[]` | **OK** (names → ids) |
| `Number_of_Break_Times` | count | — | Ignored (length of `slots`) |

### 1.3 `teacherNotAvailable` ← `ConstraintTeacherNotAvailableTimes`

| Field | FET | App | Gap |
| --- | --- | --- | --- |
| `Teacher` | name | `teacherId` | **OK** |
| `Not_Available_Time` | day+hour list | `slots` | **OK** |

No FET “all teachers not available” single tag in the MVP map (use breaks or per-teacher rows).

### 1.4 `studentsNotAvailable` ← `ConstraintStudentsSetNotAvailableTimes` / `ConstraintStudentsNotAvailableTimes`

| Field | FET | App | Gap |
| --- | --- | --- | --- |
| `Students` | set name | `studentsSetId` | **Partial**. Import expects a resolvable set name. FET “all students” shape without a usable set may warn and skip. |
| `Not_Available_Time` | day+hour list | `slots` | **OK** |

### 1.5 `teacherMaxHoursDaily` ← `ConstraintTeacherMaxHoursDaily` / `ConstraintTeachersMaxHoursDaily`

| Field | FET | App | Gap |
| --- | --- | --- | --- |
| `Teacher` | name; omit = all | `teacherId?` | **OK** |
| `Maximum_Hours_Daily` | int | `maxHours` | **OK** |

### 1.6 `studentsMaxHoursDaily` ← `ConstraintStudentsSetMaxHoursDaily` / `ConstraintStudentsMaxHoursDaily`

| Field | FET | App | Gap |
| --- | --- | --- | --- |
| `Students` | set name; omit = all | `studentsSetId?` | **OK** (year/group applies independently per descendant set — see semantics below) |
| `Maximum_Hours_Daily` | int | `maxHours` | **OK** |

### 1.7 `teacherMinHoursDaily` ← `ConstraintTeacherMinHoursDaily` / `ConstraintTeachersMinHoursDaily`

| Field | FET | App | Gap |
| --- | --- | --- | --- |
| `Teacher` | name; omit = all | `teacherId?` | **OK** |
| `Minimum_Hours_Daily` | int | `minHours` | **OK** |
| `Allow_Empty_Days` | bool | `allowEmptyDays` | **OK** |

### 1.8 `studentsMinHoursDaily` ← `ConstraintStudentsSetMinHoursDaily` / `ConstraintStudentsMinHoursDaily`

| Field | FET | App | Gap |
| --- | --- | --- | --- |
| `Students` | set name; omit = all | `studentsSetId?` | **OK** (independent expansion) |
| `Minimum_Hours_Daily` | int | `minHours` | **OK** |
| `Allow_Empty_Days` | bool | `allowEmptyDays` | **OK** |

### 1.9 `teacherMaxGapsPerWeek` ← `ConstraintTeacherMaxGapsPerWeek` / `ConstraintTeachersMaxGapsPerWeek`

| Field | FET | App | Gap |
| --- | --- | --- | --- |
| `Teacher` | name; omit = all | `teacherId?` | **OK** |
| `Max_Gaps` | int | `maxGaps` | **OK** (sum of FET-style **daily** gaps over the week) |

**Related FET types not imported:**

| FET tag | Fields (summary) | Gap |
| --- | --- | --- |
| `ConstraintTeacherMaxGapsPerDay` / `ConstraintTeachersMaxGapsPerDay` | `Teacher?`, `Max_Gaps` | **Unsupported**. App has no `teacherMaxGapsPerDay`. |

### 1.10 `studentsMaxGapsPerDay` ← `ConstraintStudentsSetMaxGapsPerDay` / `ConstraintStudentsMaxGapsPerDay`

| Field | FET | App | Gap |
| --- | --- | --- | --- |
| `Students` | set name; omit = all | `studentsSetId?` | **OK** (independent expansion) |
| `Max_Gaps` | int | `maxGaps` | **OK** |

**Related FET types not imported:**

| FET tag | Fields (summary) | Gap |
| --- | --- | --- |
| `ConstraintStudentsSetMaxGapsPerWeek` / `ConstraintStudentsMaxGapsPerWeek` | `Students?`, `Max_Gaps` | **Unsupported**. App has no `studentsMaxGapsPerWeek`. |

### 1.11 `minDaysBetweenActivities` ← `ConstraintMinDaysBetweenActivities`

| Field | FET | App | Gap |
| --- | --- | --- | --- |
| `Activity_Id` (repeatable) | FET numeric ids | `activityIds` | **OK** (remap to app ids) |
| `Number_of_Activities` | count | — | Ignored |
| `MinDays` | int | `minDays` | **OK** for hard min-day separation of starts |
| `Consecutive_If_Same_Day` | bool | `consecutiveIfSameDay?` | **Partial**. Value is **imported and stored**, form/CRUD often defaults it to `true`, but the **CP-SAT encoder does not use it**. In FET, if two listed activities fall on the same day, this flag requires them to be consecutive; we only enforce day distance. |

### 1.12 `activityPreferredStartingTime` ← `ConstraintActivityPreferredStartingTime`

| Field | FET | App | Gap |
| --- | --- | --- | --- |
| `Activity_Id` | FET id | `activityId` | **OK** |
| `Day` | name | `dayId` | **OK** |
| `Hour` | name | `hourId` | **OK** |
| `Permanently_Locked` | bool | `permanentlyLocked?` + `locks[]` | **Partial**. Hard weight or permanent lock also creates a timetable lock. Soft preferred start without permanent lock is weaker than FET’s soft preference search. |

**Related FET types not imported (same family):**

| FET tag | Main fields | Gap |
| --- | --- | --- |
| `ConstraintActivityPreferredStartingTimes` | `Activity_Id`, list of `Preferred_Starting_Time` (Day+Hour) | **Unsupported** (multi-slot preference) |
| `ConstraintActivityPreferredTimeSlots` | activity + preferred slots | **Unsupported** |
| `ConstraintActivitiesPreferredStartingTimes` / `…TimeSlots` | multi-activity | **Unsupported** |
| `ConstraintSubactivitiesPreferredStartingTimes` / `…TimeSlots` | component index + slots | **Unsupported** |

### 1.13 `studentsPreferredStartingHour` — **App-only**

| Field | App | Closest FET | Gap |
| --- | --- | --- | --- |
| `studentsSetId?` | optional class / all | — | No FET import |
| `hourId` | one grid hour for whole week | — | FET early-beginnings uses “second hour” semantics, not an arbitrary hour id |
| `mode` | `exactly` \| `notBefore` \| `notAfter` | — | FET has no equivalent three-mode constraint |
| — | — | `ConstraintStudentsSetEarlyMaxBeginningsAtSecondHour` / `ConstraintStudentsEarlyMaxBeginningsAtSecondHour` (`Max_Beginnings_At_Second_Hour`, `Students?`) | **Unsupported** / different meaning: limits how many days may start at the *second* hour |

---

## 2. Supported / mapped space constraints — field detail

### 2.1 `basicCompulsorySpace` ← `ConstraintBasicCompulsorySpace`

| Field | FET | App | Gap |
| --- | --- | --- | --- |
| (shared only) | yes | yes | **OK** (room no double-booking when rooms are assigned) |

### 2.2 `roomNotAvailable` ← `ConstraintRoomNotAvailableTimes`

| Field | FET | App | Gap |
| --- | --- | --- | --- |
| `Room` | name | `roomId` | **OK** |
| `Not_Available_Time` | day+hour list | `slots` | **OK** |

### 2.3 `subjectPreferredRoom` ← `ConstraintSubjectPreferredRoom`

| Field | FET | App | Gap |
| --- | --- | --- | --- |
| `Subject` | name | `subjectId` | **OK** |
| `Room` | name | `roomId` | **OK** |

### 2.4 `subjectPreferredRooms` ← `ConstraintSubjectPreferredRooms`

| Field | FET | App | Gap |
| --- | --- | --- | --- |
| `Subject` | name | `subjectId` | **OK** |
| `Preferred_Room` (repeatable) | room names | `roomIds` | **OK** |
| `Number_of_Preferred_Rooms` | count | — | Ignored |

### 2.5 `activityPreferredRoom` ← `ConstraintActivityPreferredRoom`

| Field | FET | App | Gap |
| --- | --- | --- | --- |
| `Activity_Id` | FET id | `activityId` | **OK** |
| `Room` | name | `roomId` | **OK** |
| `Permanently_Locked` | bool | — | **Unsupported**. FET can permanently lock the room assignment; we **do not import** this flag into locks / domain. |

### 2.6 `activityPreferredRooms` ← `ConstraintActivityPreferredRooms`

| Field | FET | App | Gap |
| --- | --- | --- | --- |
| `Activity_Id` | FET id | `activityId` | **OK** |
| `Preferred_Room` | list | `roomIds` | **OK** |
| `Number_of_Preferred_Rooms` | count | — | Ignored |

**Preference semantics gap (all preferred-room types):** FET treats preferred rooms as soft/hard preferences with weight. The app uses preferred rooms mainly as the **candidate room set** when encoding assignment (intersection / filter). Soft “prefer but allow others” is weaker / different from FET.

---

## 3. Semantic mismatches (even when types match)

| Topic | FET | Schedule Solver |
| --- | --- | --- |
| Soft weights | Used inside the FET generative search | Soft usually skipped in default feasibility-first solve; only hard (`weight ≥ 100`) must hold |
| Students set targeting | Often expands to subgroups with FET’s own hierarchy rules | Year/group limit applies **independently** to each descendant set (and the named set if it has occupancy); **no** parent/child occupancy inheritance for gaps / not-available |
| Gaps | Empty hours between first and last lesson; breaks / not-available handled carefully | Same idea documented as FET-style; only **that resource’s** not-available + global breaks are excluded (no inheritance) |
| Rooms / virtual rooms | Virtual rooms, home rooms, building changes, etc. | MVP flattens to real rooms; virtual / home-room / building-change constraints unsupported |
| Modes | Official, Mornings-Afternoons, Terms, … | Official-like single day×hour grid only |
| Export | Native `.fet` | No full FET export of constraints; project is `.stt.json` |

---

## 4. Unsupported FET constraint families (import diagnostics)

Any `Constraint*` tag not in `SUPPORTED_CONSTRAINT_TAGS` is counted in import diagnostics (`unsupportedConstraints`). Below: families and **main fields** (not every plural/singular twin).

### 4.1 Activities ordering / grouping / overlap

| FET tag | Main fields | Why missing |
| --- | --- | --- |
| `ConstraintTwoActivitiesConsecutive` | two `Activity_Id`, weight | No consecutive-pair encoder |
| `ConstraintTwoActivitiesGrouped` | two ids | No same-day group encoder |
| `ConstraintThreeActivitiesGrouped` | three ids | Same |
| `ConstraintTwoActivitiesOrdered` | two ids | No order-before encoder |
| `ConstraintTwoActivitiesOrderedIfSameDay` | two ids | Same |
| `ConstraintTwoSetsOfActivitiesOrdered` | two activity lists | Same |
| `ConstraintActivitiesNotOverlapping` | activity list | Partial coverage only via basic time conflicts for shared resources |
| `ConstraintActivitiesOverlapCompletelyOrDoNotOverlap` | activity list | Unsupported |
| `ConstraintActivitiesSameStartingTime` / `…Day` / `…Hour` | activity list | Unsupported |
| `ConstraintMinGapsBetweenActivities` | activities, `MinGaps` | Unsupported |
| `ConstraintMaxDaysBetweenActivities` | activities, `MaxDays` | Unsupported (we only have min days) |
| `ConstraintMaxDaysBetweenEachPairOfConsecutiveActivities` | activities, `MaxDays` | Unsupported |

### 4.2 Begin / end of day (activity / set)

| FET tag | Main fields |
| --- | --- |
| `ConstraintActivityBeginsStudentsDay` / `…TeachersDay` / `…OrEnds…` / `…Ends…` | `Activity_Id` |
| `ConstraintActivitiesBeginStudentsDay` / `…TeachersDay` / `…End…` / `…BeginOrEnd…` | activity list |

### 4.3 Preferred slots (broader than single start)

| FET tag | Main fields |
| --- | --- |
| `ConstraintActivityPreferredStartingTimes` | `Activity_Id`, `Preferred_Starting_Time`×N |
| `ConstraintActivityPreferredTimeSlots` | activity + slots |
| `ConstraintActivitiesPreferredStartingTimes` / `…TimeSlots` | multi-activity |
| `ConstraintSubactivitiesPreferredStartingTimes` / `…TimeSlots` | component + slots |
| `ConstraintActivitiesOccupyMaxTimeSlotsFromSelection` / `…Min…` / `…MaxSets…` | activities + selected slots |
| `ConstraintActivitiesMaxSimultaneousInSelectedTimeSlots` / `…Min…` | activities + slots |
| `ConstraintActivitiesMaxHourlySpan` | activities, max span |
| `ConstraintActivitiesMaxTotalNumberOfStudentsInSelectedTimeSlots` | activities + slots |
| `ConstraintActivitiesPairOfMutuallyExclusiveTimeSlots` / `…SetsOfTimeSlots` | activities + slot pairs |
| `ConstraintActivitiesMaxActivityTagsFromSetInSelectedTimeSlots` | tags + slots |

### 4.4 Teacher / students volume & span (beyond MVP)

| FET tag | Main fields |
| --- | --- |
| `ConstraintTeacherMaxGapsPerDay` / `Teachers…` | `Teacher?`, `Max_Gaps` |
| `ConstraintStudentsMaxGapsPerWeek` / `StudentsSet…` | `Students?`, `Max_Gaps` |
| `ConstraintTeacherMaxDaysPerWeek` / `Teachers…` / `Students…` / `StudentsSet…` | resource, `Max_Days` |
| `ConstraintTeacherMinDaysPerWeek` / `Teachers…` | resource, `Min_Days` |
| `ConstraintTeacherMaxHoursContinuously` / `…DailyInInterval` / students twins | hours / interval bounds |
| `ConstraintTeacherMaxSpanPerDay` / students twins | `Max_Span` |
| `ConstraintTeacherMinRestingHours` / students twins | resting hours |
| `ConstraintTeacherNoTwoConsecutiveDays` / `Teachers…` | teacher? |
| `ConstraintTeacherIntervalMaxDaysPerWeek` / students twins | interval + max days |
| `ConstraintStudentsEarlyMaxBeginningsAtSecondHour` / `StudentsSet…` | `Max_Beginnings_At_Second_Hour` |
| `ConstraintTeacherMaxSingleGapsInSelectedTimeSlots` / students twins | selected slots |
| `Constraint*OccupyMaxSetsOfTimeSlotsFromSelection` / `*PairOfMutuallyExclusive*` | slot-set combinatorics |
| `ConstraintTeacherRoomNotAvailableTimes` | teacher + room + times |

### 4.5 Activity tags

| FET tag | Main fields |
| --- | --- |
| `ConstraintTeacherActivityTagMaxHoursDaily` / `…Continuously` / `…MinHoursDaily` (+ Teachers / Students / StudentsSet) | resource, `Activity_Tag`, hours |
| `Constraint*MaxActivityTagsPerDayFromSet` / `…PerWeek…` | resource, tag set, max |
| `Constraint*MinGapsBetweenActivityTag` / `…OrderedPairOfActivityTags` | resource, tags, min gaps |
| `ConstraintActivityTagsNotOverlapping` | tags |
| `ConstraintSubjectActivityTagPreferredRoom(s)` | subject + tag + room(s) |
| `ConstraintActivityTagPreferredRoom(s)` | tag + room(s) |

### 4.6 Rooms / buildings / home rooms

| FET tag | Main fields |
| --- | --- |
| `ConstraintTeacherHomeRoom(s)` / `ConstraintStudentsSetHomeRoom(s)` | resource, room(s) |
| `Constraint*MaxBuildingChangesPerDay` / `…PerWeek` / `…InInterval` | resource, max changes |
| `Constraint*MinGapsBetweenBuildingChanges` / `…RoomChanges` | resource, min gaps |
| `Constraint*MaxRoomChangesPerDay` / `…PerWeek` / `…InInterval` | resource, max changes |
| `ConstraintRoomMaxActivitiesPerTeacher` / `Rooms…` | room(s), max |
| `ConstraintRoomMaxActivityTagsPerDayFromSet` / week / rooms twins | room + tag set |
| `ConstraintActivitiesOccupyMaxDifferentRooms` | activities, max rooms |
| `ConstraintActivitiesSameRoomIfConsecutive` | activities |
| `ConstraintBuildingMinOneActivityInEachAvailableTimeSlot` / `Buildings…` | building(s) |
| `ConstraintRoomPairOfMutuallyExclusive…` / `Rooms…` / occupy-max-sets | room + slots |

---

## 5. Quick matrix — MVP catalog vs FET

| App `type` | FET tag(s) | Import | Encode / enforce | Field gaps |
| --- | --- | --- | --- | --- |
| `basicCompulsoryTime` | `ConstraintBasicCompulsoryTime` | yes | yes | — |
| `basicCompulsorySpace` | `ConstraintBasicCompulsorySpace` | yes | yes | — |
| `breakTimes` | `ConstraintBreakTimes` | yes | yes | `Comments` |
| `teacherNotAvailable` | `ConstraintTeacherNotAvailableTimes` | yes | yes | `Comments` |
| `studentsNotAvailable` | `ConstraintStudentsSetNotAvailableTimes`, `…StudentsNotAvailableTimes` | yes | yes | all-students edge cases; `Comments` |
| `roomNotAvailable` | `ConstraintRoomNotAvailableTimes` | yes | yes | `Comments` |
| `teacherMaxHoursDaily` | `ConstraintTeacher(s)MaxHoursDaily` | yes | yes | `Comments` |
| `studentsMaxHoursDaily` | `ConstraintStudents(Set)MaxHoursDaily` | yes | yes | `Comments` |
| `teacherMinHoursDaily` | `ConstraintTeacher(s)MinHoursDaily` | yes | yes | `Comments` |
| `studentsMinHoursDaily` | `ConstraintStudents(Set)MinHoursDaily` | yes | yes | `Comments` |
| `teacherMaxGapsPerWeek` | `ConstraintTeacher(s)MaxGapsPerWeek` | yes | yes | no per-day twin |
| `studentsMaxGapsPerDay` | `ConstraintStudents(Set)MaxGapsPerDay` | yes | yes | no per-week twin |
| `minDaysBetweenActivities` | `ConstraintMinDaysBetweenActivities` | yes | **partial** | `Consecutive_If_Same_Day` not encoded |
| `activityPreferredStartingTime` | `ConstraintActivityPreferredStartingTime` | yes | yes (hard/lock) | multi-slot FET siblings unsupported |
| `studentsPreferredStartingHour` | — | **no** | yes | app-only; not FET Early beginnings |
| `subjectPreferredRoom(s)` | `ConstraintSubjectPreferredRoom(s)` | yes | candidate rooms | soft preference ≠ FET |
| `activityPreferredRoom(s)` | `ConstraintActivityPreferredRoom(s)` | yes | candidate rooms | `Permanently_Locked` on single room ignored |

FET Official fixture contains on the order of **~180** distinct constraint tags; MVP maps roughly **two dozen** tag names into **~19** app types.

---

## 6. Maintenance

When adding a constraint:

1. Extend domain + encoder + UI.
2. Add FET tag(s) to `supportedConstraints.ts` and field mapping in `parseFet.ts`.
3. Update this file: move the tag out of §4 and fill the field table in §1–2.
4. Keep `docs/fet-format.md` “Core MVP constraints” list in sync.

Related: `docs/fet-format.md`, `openspec/specs/constraints-core/spec.md`, `openspec/specs/import-fet/spec.md`.
