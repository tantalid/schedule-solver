# FET `.fet` XML format — core subset for MVP

Source: FET 7.10.1 (`translations/test-all-constraints-official.fet`, `src/engine/rules.cpp`).  
Official schema docs do not exist; this document is reverse-engineered for **schedule-solver** import.

Root element:

```xml
<fet version="7.9.2">
  <Mode>Official</Mode>
  <Institution_Name>...</Institution_Name>
  <Comments>...</Comments>
  ...
</fet>
```

## Top-level sections (order as written by FET)

1. `Days_List`
2. `Hours_List`
3. `Subjects_List`
4. `Activity_Tags_List`
5. `Teachers_List`
6. `Students_List` (years → groups → subgroups)
7. `Activities_List`
8. `Buildings_List`
9. `Rooms_List`
10. `Time_Constraints_List`
11. `Space_Constraints_List`

## Entities

### Days / Hours

```xml
<Days_List>
  <Number_of_Days>5</Number_of_Days>
  <Day><Name>Monday</Name><Long_Name>...</Long_Name></Day>
</Days_List>
<Hours_List>
  <Number_of_Hours>12</Number_of_Hours>
  <Hour><Name>08:00</Name><Long_Name>...</Long_Name></Hour>
</Hours_List>
```

### Subject / Teacher / Room / Building

Common fields: `Name`, `Long_Name`, `Code`, `Comments`.

- Teacher may include `Target_Number_of_Hours`, `Qualified_Subjects/Qualified_Subject`.
- Room: `Building`, `Capacity`, `Virtual`, optional `Set_of_Real_Rooms` for virtual rooms.

### Students hierarchy

```xml
<Students_List>
  <Year>
    <Name>y1</Name>
    <Number_of_Students>0</Number_of_Students>
    <Group>
      <Name>y1 a</Name>
      <Subgroup><Name>y1 a en</Name></Subgroup>
    </Group>
  </Year>
</Students_List>
```

Years and groups may overlap; subgroups must not overlap (FET rule). Activities reference any set name (year, group, or subgroup) via `<Students>`.

### Activity

```xml
<Activity>
  <Teacher>t1</Teacher>           <!-- repeatable -->
  <Subject>s1</Subject>
  <Activity_Tag>at1</Activity_Tag> <!-- optional, repeatable -->
  <Students>y1 c</Students>        <!-- repeatable -->
  <Duration>1</Duration>
  <Total_Duration>15</Total_Duration>
  <Id>1</Id>
  <Activity_Group_Id>1</Activity_Group_Id>
  <Active>true</Active>
  <Comments></Comments>
</Activity>
```

Split activities share the same `Activity_Group_Id`. Inactive activities (`Active=false`) are ignored by the solver but kept in the file.

## Core MVP constraints (supported)

Weight is always `Weight_Percentage` (0–100). `100` = hard. Soft weights map to CP-SAT objective penalties.

| FET tag | Role |
| --- | --- |
| `ConstraintBasicCompulsoryTime` | Teacher/students no double-booking (always import as hard) |
| `ConstraintBasicCompulsorySpace` | Room no double-booking |
| `ConstraintBreakTimes` | Global forbidden slots |
| `ConstraintTeacherNotAvailableTimes` | Teacher unavailable slots |
| `ConstraintStudentsSetNotAvailableTimes` | Students set unavailable |
| `ConstraintRoomNotAvailableTimes` | Room unavailable |
| `ConstraintTeacherMaxHoursDaily` / `ConstraintTeachersMaxHoursDaily` | Max hours/day |
| `ConstraintStudentsSetMaxHoursDaily` / `ConstraintStudentsMaxHoursDaily` | Max hours/day |
| `ConstraintTeacherMinHoursDaily` / `ConstraintTeachersMinHoursDaily` | Min hours/day, with optional empty days |
| `ConstraintStudentsSetMinHoursDaily` / `ConstraintStudentsMinHoursDaily` | Min hours/day, with optional empty days |
| `ConstraintTeacherMaxGapsPerWeek` / `ConstraintTeachersMaxGapsPerWeek` | Soft/hard gaps |
| `ConstraintStudentsSetMaxGapsPerDay` / `ConstraintStudentsMaxGapsPerDay` | Gaps |
| `ConstraintMinDaysBetweenActivities` | Spread split activities across days |
| `ConstraintActivityPreferredStartingTime` | Locked / preferred start (incl. `Permanently_Locked`) |
| `ConstraintSubjectPreferredRoom` / `ConstraintSubjectPreferredRooms` | Room suitability |
| `ConstraintActivityPreferredRoom` / `ConstraintActivityPreferredRooms` | Per-activity rooms |

### Example shapes

**Break times**

```xml
<ConstraintBreakTimes>
  <Weight_Percentage>100</Weight_Percentage>
  <Number_of_Break_Times>2</Number_of_Break_Times>
  <Break_Time><Day>Monday</Day><Hour>16:00</Hour></Break_Time>
  <Active>true</Active>
</ConstraintBreakTimes>
```

**Not available**

```xml
<ConstraintTeacherNotAvailableTimes>
  <Weight_Percentage>100</Weight_Percentage>
  <Teacher>t1</Teacher>
  <Number_of_Not_Available_Times>1</Number_of_Not_Available_Times>
  <Not_Available_Time><Day>Wednesday</Day><Hour>17:00</Hour></Not_Available_Time>
  <Active>true</Active>
</ConstraintTeacherNotAvailableTimes>
```

**Min days between**

```xml
<ConstraintMinDaysBetweenActivities>
  <Weight_Percentage>95</Weight_Percentage>
  <Consecutive_If_Same_Day>true</Consecutive_If_Same_Day>
  <Number_of_Activities>3</Number_of_Activities>
  <Activity_Id>1</Activity_Id>
  <Activity_Id>2</Activity_Id>
  <Activity_Id>3</Activity_Id>
  <MinDays>1</MinDays>
  <Active>true</Active>
</ConstraintMinDaysBetweenActivities>
```

**Preferred starting time (lock)**

```xml
<ConstraintActivityPreferredStartingTime>
  <Weight_Percentage>100</Weight_Percentage>
  <Activity_Id>2</Activity_Id>
  <Day>Wednesday</Day>
  <Hour>15:00</Hour>
  <Permanently_Locked>true</Permanently_Locked>
  <Active>true</Active>
</ConstraintActivityPreferredStartingTime>
```

## Unsupported in MVP (import diagnostics)

All other `Constraint*` tags found in `test-all-constraints-official.fet` (~180 types) MUST be reported as **unsupported** during import (warning list with tag name + count), not silently dropped without notice. Import still succeeds for the supported subset.

Notable deferred families: consecutive/ordered/grouped activities, same starting time, building changes, activity-tag hour limits, mornings-afternoons / terms / exams modes.

Field-level gaps vs FET (imported but incomplete, app-only types, unsupported families): [constraint-fet-gaps.md](./constraint-fet-gaps.md).

## Parser notes

- Encoding: UTF-8 XML.
- Day/hour references use **names**, not indices.
- Multiple `<Teacher>` / `<Students>` per activity are allowed.
- Virtual rooms: parse but room assignment in MVP may flatten to real rooms only (document in diagnostics if virtual room preferred).

## Test fixtures

Keep copies under `fixtures/fet/`:

- `test-all-constraints-official.fet` (schema coverage)
- One small official school example for end-to-end import smoke tests
