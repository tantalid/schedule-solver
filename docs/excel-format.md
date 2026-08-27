# Excel / CSV import format (Schedule Solver)

Canonical workbook for tabular import. UTF-8 names; first row = headers.

## Simple mode (one sheet)

Any `.xlsx` / `.csv` whose **first sheet** is a table of activities. Required columns (aliases accepted):

| Column | Aliases (UA/EN) | Meaning |
| --- | --- | --- |
| Subject | Subject, Предмет, SubjectName | Subject name |
| Teacher | Teacher, Вчитель, TeacherName | Teacher name |
| Students | Students, Class, Group, Клас, ClassName | Students set / class |
| Duration | Duration, Тривалість | Lesson length in periods (default `1`) |
| Count | Count, HoursPerWeek, Кількість, ГодинНаТиждень | How many such lessons per week (default `1`) |
| Room | Room, Кабінет (optional) | Preferred room name |

`Count` expands into that many activities (each with the given `Duration`).

Example CSV:

```csv
Subject,Teacher,Students,Duration,Count,Room
Математика,Вч Матем,5-А,1,5,
Інформатика,Вчитель 7,5-А,1,1,Інф-1
```

## Workbook mode (recommended)

Sheet names (English, exact):

| Sheet | Columns |
| --- | --- |
| `README` | free text (ignored by importer) |
| `Settings` | `Parameter`, `Value` — optional `SchoolDays`, `PeriodsPerDay`, `Day1`…`DayN`, `Hour1`…`HourM` |
| `Days` | `Name` |
| `Hours` | `Name` |
| `Teachers` | `Name` (optional `Code`) |
| `Classes` | `Name` (optional `Grade`, `Code`) → imported as student groups under year `School` |
| `Rooms` | `Name` (optional `Capacity`) |
| `Subjects` | `Name` (optional `Code`) |
| `Activities` | `Subject`, `Teacher`, `Students`, `Duration`, `Count`, `Room` (optional) |

If `Days` / `Hours` are missing, values are taken from `Settings` (`Day1`…, `Hour1`…) or defaults (Mon–Fri, 08:00…).

Presence of an **`Activities`** sheet selects workbook mode (even if it is not the first sheet).

## Conversion from NUSH template v2

Source sheets `Curriculum` + `Teaching` are joined on `(ClassName, SubjectName)`:

- `HoursPerWeek` → `Count` (with `Duration=1`)
- Teacher from `Teaching.TeacherName`

Script:

```bash
node scripts/convert-nush-xlsx.mjs "imports/school_timetable_nush_template_v2 (1).xlsx" "imports/nush-5-9.stt.xlsx"
```
