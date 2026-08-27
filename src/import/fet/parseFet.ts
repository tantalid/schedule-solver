import { XMLParser } from 'fast-xml-parser';
import { createEmptyProject } from '@/domain/schema';
import type {
  Activity,
  ActivityTag,
  Building,
  Day,
  Hour,
  Project,
  Room,
  SpaceConstraint,
  StudentsGroup,
  StudentsSubgroup,
  StudentsYear,
  Subject,
  Teacher,
  TimeConstraint,
  TimeSlotRef,
} from '@/domain/types';
import { SUPPORTED_CONSTRAINT_TAGS } from './supportedConstraints';

export interface FetImportDiagnostics {
  unsupportedConstraints: { tag: string; count: number }[];
  warnings: string[];
}

export interface FetImportResult {
  project: Project;
  diagnostics: FetImportDiagnostics;
}

function asArray<T>(value: T | T[] | undefined | null): T[] {
  if (value == null) return [];
  return Array.isArray(value) ? value : [value];
}

function text(value: unknown, fallback = ''): string {
  if (value == null) return fallback;
  if (Array.isArray(value)) {
    return value.length > 0 ? text(value[0], fallback) : fallback;
  }
  if (typeof value === 'boolean') return value ? 'true' : 'false';
  if (typeof value === 'string' || typeof value === 'number') return String(value);
  if (typeof value === 'object' && value !== null && '#text' in value) {
    return String((value as { '#text': unknown })['#text']);
  }
  return fallback;
}

function bool(value: unknown, fallback = true): boolean {
  const s = text(value, fallback ? 'true' : 'false').toLowerCase();
  return s === 'true' || s === '1' || s === 'yes';
}

function num(value: unknown, fallback = 0): number {
  const n = Number(text(value, String(fallback)));
  return Number.isFinite(n) ? n : fallback;
}

function idFromName(prefix: string, name: string): string {
  return `${prefix}:${name}`;
}

function parseSlots(
  nodes: unknown,
  dayByName: Map<string, Day>,
  hourByName: Map<string, Hour>,
  warnings: string[],
  label: string,
): TimeSlotRef[] {
  const slots: TimeSlotRef[] = [];
  for (const node of asArray(nodes)) {
    const dayName = text((node as { Day?: unknown }).Day);
    const hourName = text((node as { Hour?: unknown }).Hour);
    const day = dayByName.get(dayName);
    const hour = hourByName.get(hourName);
    if (!day || !hour) {
      warnings.push(`${label}: unknown slot ${dayName}/${hourName}`);
      continue;
    }
    slots.push({ dayId: day.id, hourId: hour.id });
  }
  return slots;
}

export function parseFet(xml: string): FetImportResult {
  const warnings: string[] = [];
  const unsupportedCounts = new Map<string, number>();

  const parser = new XMLParser({
    ignoreAttributes: false,
    attributeNamePrefix: '@_',
    trimValues: true,
    isArray: (name) =>
      [
        'Day',
        'Hour',
        'Subject',
        'Activity_Tag',
        'Teacher',
        'Year',
        'Group',
        'Subgroup',
        'Activity',
        'Building',
        'Room',
        'Students',
        'Activity_Tag',
        'Qualified_Subject',
        'Break_Time',
        'Not_Available_Time',
        'Activity_Id',
        'Preferred_Room',
      ].includes(name),
  });

  const doc = parser.parse(xml) as { fet?: Record<string, unknown> };
  const root = doc.fet;
  if (!root) {
    throw new Error('Invalid FET file: missing <fet> root');
  }

  const project = createEmptyProject(
    text(root.Institution_Name, 'Imported FET') || 'Imported FET',
  );
  project.meta.institution = text(root.Institution_Name) || undefined;
  project.meta.comments = text(root.Comments) || undefined;

  const daysList = (root.Days_List ?? {}) as Record<string, unknown>;
  const days: Day[] = asArray(daysList.Day).map((d, i) => {
    const name = text((d as { Name?: unknown }).Name, `Day${i + 1}`);
    return {
      id: idFromName('day', name),
      name,
      longName: text((d as { Long_Name?: unknown }).Long_Name) || undefined,
    };
  });
  project.days = days;
  const dayByName = new Map(days.map((d) => [d.name, d]));

  const hoursList = (root.Hours_List ?? {}) as Record<string, unknown>;
  const hours: Hour[] = asArray(hoursList.Hour).map((h, i) => {
    const name = text((h as { Name?: unknown }).Name, `Hour${i + 1}`);
    return {
      id: idFromName('hour', name),
      name,
      longName: text((h as { Long_Name?: unknown }).Long_Name) || undefined,
    };
  });
  project.hours = hours;
  const hourByName = new Map(hours.map((h) => [h.name, h]));

  const subjectsList = (root.Subjects_List ?? {}) as Record<string, unknown>;
  const subjects: Subject[] = asArray(subjectsList.Subject).map((s) => {
    const name = text((s as { Name?: unknown }).Name);
    return {
      id: idFromName('subject', name),
      name,
      longName: text((s as { Long_Name?: unknown }).Long_Name) || undefined,
      code: text((s as { Code?: unknown }).Code) || undefined,
      comments: text((s as { Comments?: unknown }).Comments) || undefined,
    };
  });
  project.subjects = subjects;
  const subjectByName = new Map(subjects.map((s) => [s.name, s]));

  const tagsList = (root.Activity_Tags_List ?? {}) as Record<string, unknown>;
  const activityTags: ActivityTag[] = asArray(tagsList.Activity_Tag).map((t) => {
    const name = text((t as { Name?: unknown }).Name);
    return {
      id: idFromName('tag', name),
      name,
      longName: text((t as { Long_Name?: unknown }).Long_Name) || undefined,
      code: text((t as { Code?: unknown }).Code) || undefined,
      printable: bool((t as { Printable?: unknown }).Printable, true),
      comments: text((t as { Comments?: unknown }).Comments) || undefined,
    };
  });
  project.activityTags = activityTags;
  const tagByName = new Map(activityTags.map((t) => [t.name, t]));

  const teachersList = (root.Teachers_List ?? {}) as Record<string, unknown>;
  const teachers: Teacher[] = asArray(teachersList.Teacher).map((t) => {
    const name = text((t as { Name?: unknown }).Name);
    const qualified = asArray(
      (t as { Qualified_Subjects?: { Qualified_Subject?: unknown } }).Qualified_Subjects
        ?.Qualified_Subject,
    ).map((q) => text(q));
    return {
      id: idFromName('teacher', name),
      name,
      longName: text((t as { Long_Name?: unknown }).Long_Name) || undefined,
      code: text((t as { Code?: unknown }).Code) || undefined,
      comments: text((t as { Comments?: unknown }).Comments) || undefined,
      targetNumberOfHours: num(
        (t as { Target_Number_of_Hours?: unknown }).Target_Number_of_Hours,
        NaN,
      ),
      qualifiedSubjectIds: qualified
        .map((n) => subjectByName.get(n)?.id)
        .filter((id): id is string => Boolean(id)),
    };
  });
  for (const t of teachers) {
    if (t.targetNumberOfHours != null && Number.isNaN(t.targetNumberOfHours)) {
      delete t.targetNumberOfHours;
    }
  }
  project.teachers = teachers;
  const teacherByName = new Map(teachers.map((t) => [t.name, t]));

  const studentsList = (root.Students_List ?? {}) as Record<string, unknown>;
  const studentSetByName = new Map<string, string>();
  const years: StudentsYear[] = asArray(studentsList.Year).map((y) => {
    const yName = text((y as { Name?: unknown }).Name);
    const year: StudentsYear = {
      id: idFromName('year', yName),
      name: yName,
      numberOfStudents: num(
        (y as { Number_of_Students?: unknown }).Number_of_Students,
        0,
      ),
      comments: text((y as { Comments?: unknown }).Comments) || undefined,
      groups: asArray((y as { Group?: unknown }).Group).map((g) => {
        const gName = text((g as { Name?: unknown }).Name);
        const group: StudentsGroup = {
          id: idFromName('group', gName),
          name: gName,
          numberOfStudents: num(
            (g as { Number_of_Students?: unknown }).Number_of_Students,
            0,
          ),
          comments: text((g as { Comments?: unknown }).Comments) || undefined,
          subgroups: asArray((g as { Subgroup?: unknown }).Subgroup).map((sg) => {
            const sgName = text((sg as { Name?: unknown }).Name);
            const subgroup: StudentsSubgroup = {
              id: idFromName('subgroup', sgName),
              name: sgName,
              numberOfStudents: num(
                (sg as { Number_of_Students?: unknown }).Number_of_Students,
                0,
              ),
              comments:
                text((sg as { Comments?: unknown }).Comments) || undefined,
            };
            studentSetByName.set(sgName, subgroup.id);
            return subgroup;
          }),
        };
        studentSetByName.set(gName, group.id);
        return group;
      }),
    };
    studentSetByName.set(yName, year.id);
    return year;
  });
  project.students = years;

  const buildingsList = (root.Buildings_List ?? {}) as Record<string, unknown>;
  const buildings: Building[] = asArray(buildingsList.Building).map((b) => {
    const name = text((b as { Name?: unknown }).Name);
    return {
      id: idFromName('building', name),
      name,
      longName: text((b as { Long_Name?: unknown }).Long_Name) || undefined,
      code: text((b as { Code?: unknown }).Code) || undefined,
      comments: text((b as { Comments?: unknown }).Comments) || undefined,
    };
  });
  project.buildings = buildings;
  const buildingByName = new Map(buildings.map((b) => [b.name, b]));

  const roomsList = (root.Rooms_List ?? {}) as Record<string, unknown>;
  const rooms: Room[] = asArray(roomsList.Room).map((r) => {
    const name = text((r as { Name?: unknown }).Name);
    const buildingName = text((r as { Building?: unknown }).Building);
    const isVirtual = bool((r as { Virtual?: unknown }).Virtual, false);
    if (isVirtual) {
      warnings.push(`Room "${name}" is virtual; MVP may flatten assignment`);
    }
    return {
      id: idFromName('room', name),
      name,
      longName: text((r as { Long_Name?: unknown }).Long_Name) || undefined,
      code: text((r as { Code?: unknown }).Code) || undefined,
      comments: text((r as { Comments?: unknown }).Comments) || undefined,
      buildingId: buildingName
        ? buildingByName.get(buildingName)?.id
        : undefined,
      capacity: num((r as { Capacity?: unknown }).Capacity, 0) || undefined,
      virtual: isVirtual,
    };
  });
  project.rooms = rooms;
  const roomByName = new Map(rooms.map((r) => [r.name, r]));

  const activitiesList = (root.Activities_List ?? {}) as Record<string, unknown>;
  let inactiveCount = 0;
  const activities: Activity[] = asArray(activitiesList.Activity).map((a) => {
    const id = text((a as { Id?: unknown }).Id);
    const subjectName = text((a as { Subject?: unknown }).Subject);
    const subject = subjectByName.get(subjectName);
    if (!subject) {
      warnings.push(`Activity ${id}: unknown subject "${subjectName}"`);
    }
    const teacherNames = asArray((a as { Teacher?: unknown }).Teacher).map((t) =>
      text(t),
    );
    const studentNames = asArray((a as { Students?: unknown }).Students).map(
      (s) => text(s),
    );
    const tagNames = asArray((a as { Activity_Tag?: unknown }).Activity_Tag).map(
      (t) => text(t),
    );
    const active = bool((a as { Active?: unknown }).Active, true);
    if (!active) inactiveCount += 1;
    return {
      id: idFromName('activity', id),
      teacherIds: teacherNames
        .map((n) => teacherByName.get(n)?.id)
        .filter((x): x is string => Boolean(x)),
      subjectId: subject?.id ?? idFromName('subject', subjectName || 'unknown'),
      activityTagIds: tagNames
        .map((n) => tagByName.get(n)?.id)
        .filter((x): x is string => Boolean(x)),
      studentSetIds: studentNames
        .map((n) => studentSetByName.get(n))
        .filter((x): x is string => Boolean(x)),
      duration: Math.max(1, num((a as { Duration?: unknown }).Duration, 1)),
      totalDuration: num((a as { Total_Duration?: unknown }).Total_Duration, NaN),
      activityGroupId: text((a as { Activity_Group_Id?: unknown }).Activity_Group_Id)
        ? idFromName('ag', text((a as { Activity_Group_Id?: unknown }).Activity_Group_Id))
        : undefined,
      active,
      comments: text((a as { Comments?: unknown }).Comments) || undefined,
    };
  });
  for (const a of activities) {
    if (a.totalDuration != null && Number.isNaN(a.totalDuration)) {
      delete a.totalDuration;
    }
  }
  project.activities = activities;
  if (inactiveCount > 0) {
    warnings.push(
      `${inactiveCount} inactive activities kept but will be skipped by the solver`,
    );
  }
  const activityByFetId = new Map(
    activities.map((a) => [a.id.replace(/^activity:/, ''), a.id]),
  );

  const timeConstraints: TimeConstraint[] = [];
  const spaceConstraints: SpaceConstraint[] = [];

  const timeList = (root.Time_Constraints_List ?? {}) as Record<string, unknown>;
  const spaceList = (root.Space_Constraints_List ?? {}) as Record<string, unknown>;

  const bumpUnsupported = (tag: string) => {
    unsupportedCounts.set(tag, (unsupportedCounts.get(tag) ?? 0) + 1);
  };

  for (const [tag, raw] of Object.entries(timeList)) {
    if (tag.startsWith('Number_of_') || tag === 'Number_of_Time_Constraints') continue;
    if (!tag.startsWith('Constraint')) continue;
    if (!SUPPORTED_CONSTRAINT_TAGS.has(tag)) {
      bumpUnsupported(tag);
      continue;
    }
    for (const node of asArray(raw)) {
      const n = node as Record<string, unknown>;
      const weight = num(n.Weight_Percentage, 100);
      const active = bool(n.Active, true);
      switch (tag) {
        case 'ConstraintBasicCompulsoryTime':
          timeConstraints.push({ type: 'basicCompulsoryTime', weight, active });
          break;
        case 'ConstraintBreakTimes':
          timeConstraints.push({
            type: 'breakTimes',
            weight,
            active,
            slots: parseSlots(
              n.Break_Time,
              dayByName,
              hourByName,
              warnings,
              tag,
            ),
          });
          break;
        case 'ConstraintTeacherNotAvailableTimes': {
          const teacherName = text(n.Teacher);
          const teacher = teacherByName.get(teacherName);
          if (!teacher) {
            warnings.push(`${tag}: unknown teacher ${teacherName}`);
            break;
          }
          timeConstraints.push({
            type: 'teacherNotAvailable',
            weight,
            active,
            teacherId: teacher.id,
            slots: parseSlots(
              n.Not_Available_Time,
              dayByName,
              hourByName,
              warnings,
              tag,
            ),
          });
          break;
        }
        case 'ConstraintStudentsSetNotAvailableTimes':
        case 'ConstraintStudentsNotAvailableTimes': {
          const setName = text(n.Students);
          const setId = studentSetByName.get(setName);
          if (!setId) {
            warnings.push(`${tag}: unknown students set ${setName}`);
            break;
          }
          timeConstraints.push({
            type: 'studentsNotAvailable',
            weight,
            active,
            studentsSetId: setId,
            slots: parseSlots(
              n.Not_Available_Time,
              dayByName,
              hourByName,
              warnings,
              tag,
            ),
          });
          break;
        }
        case 'ConstraintTeacherMaxHoursDaily':
        case 'ConstraintTeachersMaxHoursDaily': {
          const teacherName = text(n.Teacher);
          timeConstraints.push({
            type: 'teacherMaxHoursDaily',
            weight,
            active,
            teacherId: teacherName
              ? teacherByName.get(teacherName)?.id
              : undefined,
            maxHours: num(n.Maximum_Hours_Daily, 0),
          });
          break;
        }
        case 'ConstraintStudentsSetMaxHoursDaily':
        case 'ConstraintStudentsMaxHoursDaily': {
          const setName = text(n.Students);
          timeConstraints.push({
            type: 'studentsMaxHoursDaily',
            weight,
            active,
            studentsSetId: setName
              ? studentSetByName.get(setName)
              : undefined,
            maxHours: num(n.Maximum_Hours_Daily, 0),
          });
          break;
        }
        case 'ConstraintTeacherMinHoursDaily':
        case 'ConstraintTeachersMinHoursDaily': {
          const teacherName = text(n.Teacher);
          timeConstraints.push({
            type: 'teacherMinHoursDaily',
            weight,
            active,
            teacherId: teacherName
              ? teacherByName.get(teacherName)?.id
              : undefined,
            minHours: num(n.Minimum_Hours_Daily, 0),
            allowEmptyDays: bool(n.Allow_Empty_Days, false),
          });
          break;
        }
        case 'ConstraintStudentsSetMinHoursDaily':
        case 'ConstraintStudentsMinHoursDaily': {
          const setName = text(n.Students);
          timeConstraints.push({
            type: 'studentsMinHoursDaily',
            weight,
            active,
            studentsSetId: setName
              ? studentSetByName.get(setName)
              : undefined,
            minHours: num(n.Minimum_Hours_Daily, 0),
            allowEmptyDays: bool(n.Allow_Empty_Days, false),
          });
          break;
        }
        case 'ConstraintTeacherMaxGapsPerWeek':
        case 'ConstraintTeachersMaxGapsPerWeek': {
          const teacherName = text(n.Teacher);
          timeConstraints.push({
            type: 'teacherMaxGapsPerWeek',
            weight,
            active,
            teacherId: teacherName
              ? teacherByName.get(teacherName)?.id
              : undefined,
            maxGaps: num(n.Max_Gaps, 0),
          });
          break;
        }
        case 'ConstraintStudentsSetMaxGapsPerDay':
        case 'ConstraintStudentsMaxGapsPerDay': {
          const setName = text(n.Students);
          timeConstraints.push({
            type: 'studentsMaxGapsPerDay',
            weight,
            active,
            studentsSetId: setName
              ? studentSetByName.get(setName)
              : undefined,
            maxGaps: num(n.Max_Gaps, 0),
          });
          break;
        }
        case 'ConstraintMinDaysBetweenActivities': {
          const ids = asArray(n.Activity_Id)
            .map((x) => activityByFetId.get(text(x)))
            .filter((x): x is string => Boolean(x));
          timeConstraints.push({
            type: 'minDaysBetweenActivities',
            weight,
            active,
            activityIds: ids,
            minDays: num(n.MinDays, 1),
            consecutiveIfSameDay: bool(n.Consecutive_If_Same_Day, false),
          });
          break;
        }
        case 'ConstraintActivityPreferredStartingTime': {
          const actId = activityByFetId.get(text(n.Activity_Id));
          const day = dayByName.get(text(n.Day));
          const hour = hourByName.get(text(n.Hour));
          if (!actId || !day || !hour) {
            warnings.push(`${tag}: unresolved activity/day/hour`);
            break;
          }
          const permanentlyLocked = bool(n.Permanently_Locked, false);
          timeConstraints.push({
            type: 'activityPreferredStartingTime',
            weight,
            active,
            activityId: actId,
            dayId: day.id,
            hourId: hour.id,
            permanentlyLocked,
          });
          if (permanentlyLocked || weight >= 100) {
            project.locks.push({
              activityId: actId,
              dayIndex: days.findIndex((d) => d.id === day.id),
              hourIndex: hours.findIndex((h) => h.id === hour.id),
              permanent: permanentlyLocked,
            });
          }
          break;
        }
        default:
          bumpUnsupported(tag);
      }
    }
  }

  for (const [tag, raw] of Object.entries(spaceList)) {
    if (tag.startsWith('Number_of_') || tag === 'Number_of_Space_Constraints')
      continue;
    if (!tag.startsWith('Constraint')) continue;
    if (!SUPPORTED_CONSTRAINT_TAGS.has(tag)) {
      bumpUnsupported(tag);
      continue;
    }
    for (const node of asArray(raw)) {
      const n = node as Record<string, unknown>;
      const weight = num(n.Weight_Percentage, 100);
      const active = bool(n.Active, true);
      switch (tag) {
        case 'ConstraintBasicCompulsorySpace':
          spaceConstraints.push({
            type: 'basicCompulsorySpace',
            weight,
            active,
          });
          break;
        case 'ConstraintRoomNotAvailableTimes': {
          const roomName = text(n.Room);
          const room = roomByName.get(roomName);
          if (!room) {
            warnings.push(`${tag}: unknown room ${roomName}`);
            break;
          }
          spaceConstraints.push({
            type: 'roomNotAvailable',
            weight,
            active,
            roomId: room.id,
            slots: parseSlots(
              n.Not_Available_Time,
              dayByName,
              hourByName,
              warnings,
              tag,
            ),
          });
          break;
        }
        case 'ConstraintSubjectPreferredRoom': {
          const subject = subjectByName.get(text(n.Subject));
          const room = roomByName.get(text(n.Room));
          if (!subject || !room) {
            warnings.push(`${tag}: unresolved subject/room`);
            break;
          }
          spaceConstraints.push({
            type: 'subjectPreferredRoom',
            weight,
            active,
            subjectId: subject.id,
            roomId: room.id,
          });
          break;
        }
        case 'ConstraintSubjectPreferredRooms': {
          const subject = subjectByName.get(text(n.Subject));
          const roomIds = asArray(n.Preferred_Room)
            .map((r) => roomByName.get(text(r))?.id)
            .filter((x): x is string => Boolean(x));
          if (!subject) {
            warnings.push(`${tag}: unknown subject`);
            break;
          }
          spaceConstraints.push({
            type: 'subjectPreferredRooms',
            weight,
            active,
            subjectId: subject.id,
            roomIds,
          });
          break;
        }
        case 'ConstraintActivityPreferredRoom': {
          const actId = activityByFetId.get(text(n.Activity_Id));
          const room = roomByName.get(text(n.Room));
          if (!actId || !room) {
            warnings.push(`${tag}: unresolved activity/room`);
            break;
          }
          spaceConstraints.push({
            type: 'activityPreferredRoom',
            weight,
            active,
            activityId: actId,
            roomId: room.id,
          });
          break;
        }
        case 'ConstraintActivityPreferredRooms': {
          const actId = activityByFetId.get(text(n.Activity_Id));
          const roomIds = asArray(n.Preferred_Room)
            .map((r) => roomByName.get(text(r))?.id)
            .filter((x): x is string => Boolean(x));
          if (!actId) {
            warnings.push(`${tag}: unknown activity`);
            break;
          }
          spaceConstraints.push({
            type: 'activityPreferredRooms',
            weight,
            active,
            activityId: actId,
            roomIds,
          });
          break;
        }
        default:
          bumpUnsupported(tag);
      }
    }
  }

  if (
    !timeConstraints.some((c) => c.type === 'basicCompulsoryTime')
  ) {
    timeConstraints.unshift({
      type: 'basicCompulsoryTime',
      weight: 100,
      active: true,
    });
  }
  if (
    !spaceConstraints.some((c) => c.type === 'basicCompulsorySpace')
  ) {
    spaceConstraints.unshift({
      type: 'basicCompulsorySpace',
      weight: 100,
      active: true,
    });
  }

  project.timeConstraints = timeConstraints;
  project.spaceConstraints = spaceConstraints;

  const unsupportedConstraints = [...unsupportedCounts.entries()]
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag));

  return {
    project,
    diagnostics: { unsupportedConstraints, warnings },
  };
}
