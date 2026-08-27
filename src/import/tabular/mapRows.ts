import type { Project } from '@/domain/types';
import { createEmptyProject } from '@/domain/schema';
import type { ColumnMapping, TabularActivityRow, TabularParseResult } from './types';

function cell(
  row: Record<string, string>,
  headers: string[],
  key: string | number | undefined,
): string {
  if (key == null) return '';
  if (typeof key === 'number') {
    const header = headers[key];
    return header ? (row[header] ?? '') : '';
  }
  return row[key] ?? '';
}

/** Resolve a header by regex aliases; fall back to index. */
export function findHeader(
  headers: string[],
  pattern: RegExp,
  fallbackIndex?: number,
): string | number | undefined {
  const hit = headers.find((h) => pattern.test(h));
  if (hit) return hit;
  return fallbackIndex;
}

export function defaultActivityMapping(headers: string[]): ColumnMapping {
  return {
    subject: findHeader(headers, /subject|предмет/i, 0) ?? 0,
    teacher: findHeader(headers, /teacher|вчител/i, 1) ?? 1,
    students: findHeader(headers, /student|class|group|клас|груп/i, 2) ?? 2,
    duration: findHeader(headers, /duration|тривал/i),
    count: findHeader(headers, /count|hoursperweek|кількість|годин/i),
    room: findHeader(headers, /room|кабінет/i),
  };
}

export function mapRowsToActivities(
  rows: Record<string, string>[],
  headers: string[],
  mapping: ColumnMapping,
): TabularActivityRow[] {
  const result: TabularActivityRow[] = [];
  rows.forEach((row, index) => {
    const subject = cell(row, headers, mapping.subject).trim();
    const teacher = cell(row, headers, mapping.teacher).trim();
    const students = cell(row, headers, mapping.students).trim();
    if (!subject && !teacher && !students) return;
    const durationRaw = cell(row, headers, mapping.duration);
    const duration = Math.max(1, Number(durationRaw) || 1);
    const countRaw = cell(row, headers, mapping.count);
    const count = Math.max(1, Number(countRaw) || 1);
    const room = cell(row, headers, mapping.room).trim() || undefined;
    const baseId = cell(row, headers, mapping.activityId) || `row-${index + 1}`;

    for (let c = 0; c < count; c++) {
      result.push({
        activityId: count > 1 ? `${baseId}-${c + 1}` : baseId,
        subject,
        teacher,
        students,
        duration,
        room,
      });
    }
  });
  return result;
}

function upsertNamed<T extends { id: string; name: string }>(
  list: T[],
  map: Map<string, string>,
  name: string,
  idPrefix: string,
  extra?: Partial<T>,
): string {
  const key = name.trim();
  if (!key) return '';
  const existing = map.get(key);
  if (existing) return existing;
  const id = `${idPrefix}:${key}`;
  map.set(key, id);
  list.push({ id, name: key, ...extra } as T);
  return id;
}

/** Build a Project from mapped tabular activity rows. */
export function projectFromTabularRows(
  rows: TabularActivityRow[],
  name = 'Imported table',
  options?: {
    days?: { name: string }[];
    hours?: { name: string }[];
  },
): Project {
  const project = createEmptyProject(name);
  project.days = (options?.days?.length
    ? options.days
    : [
        { name: 'Понеділок' },
        { name: 'Вівторок' },
        { name: 'Середа' },
        { name: 'Четвер' },
        { name: 'П’ятниця' },
      ]
  ).map((d, i) => ({ id: `day:${i + 1}`, name: d.name }));

  project.hours = (options?.hours?.length
    ? options.hours
    : [
        { name: '1' },
        { name: '2' },
        { name: '3' },
        { name: '4' },
        { name: '5' },
        { name: '6' },
        { name: '7' },
      ]
  ).map((h, i) => ({ id: `hour:${i + 1}`, name: h.name }));

  const subjects = new Map<string, string>();
  const teachers = new Map<string, string>();
  const groups = new Map<string, string>();
  const rooms = new Map<string, string>();

  for (const row of rows) {
    if (row.subject) upsertNamed(project.subjects, subjects, row.subject, 'subject');
    if (row.teacher) upsertNamed(project.teachers, teachers, row.teacher, 'teacher');
    if (row.students) {
      const id = `group:${row.students}`;
      if (!groups.has(row.students)) groups.set(row.students, id);
    }
    if (row.room) upsertNamed(project.rooms, rooms, row.room, 'room');
  }

  project.students = [
    {
      id: 'year:school',
      name: 'School',
      groups: [...groups.entries()].map(([gName, id]) => ({
        id,
        name: gName,
        subgroups: [],
      })),
    },
  ];

  const byGroupSubject = new Map<string, string[]>();

  project.activities = rows.map((row, i) => {
    const id = `activity:${row.activityId ?? i + 1}`;
    const groupKey = `${row.students}||${row.subject}`;
    if (!byGroupSubject.has(groupKey)) byGroupSubject.set(groupKey, []);
    byGroupSubject.get(groupKey)!.push(id);

    return {
      id,
      teacherIds:
        row.teacher && teachers.get(row.teacher)
          ? [teachers.get(row.teacher)!]
          : [],
      subjectId: subjects.get(row.subject) ?? `subject:${row.subject}`,
      activityTagIds: [],
      studentSetIds:
        row.students && groups.get(row.students)
          ? [groups.get(row.students)!]
          : [],
      duration: row.duration,
      totalDuration: row.duration,
      activityGroupId: `ag:${groupKey}`,
      active: true,
    };
  });

  // Soft min-days between split components of the same class+subject
  for (const ids of byGroupSubject.values()) {
    if (ids.length < 2) continue;
    project.timeConstraints.push({
      type: 'minDaysBetweenActivities',
      weight: 95,
      active: true,
      activityIds: ids,
      minDays: 1,
      consecutiveIfSameDay: true,
    });
  }

  return project;
}

export interface WorkbookSheets {
  settings?: Record<string, string>;
  days?: string[];
  hours?: string[];
  teachers?: string[];
  classes?: string[];
  rooms?: string[];
  subjects?: string[];
  activities: TabularParseResult;
}

/** Merge entity sheets + Activities into a Project. */
export function projectFromWorkbook(
  book: WorkbookSheets,
  name = 'Imported workbook',
): Project {
  const mapping = defaultActivityMapping(book.activities.headers);
  const rows = mapRowsToActivities(
    book.activities.rows,
    book.activities.headers,
    mapping,
  );

  const settings = book.settings ?? {};
  const dayNames =
    book.days?.length
      ? book.days
      : Object.keys(settings)
          .filter((k) => /^Day\d+$/i.test(k))
          .sort((a, b) => Number(a.slice(3)) - Number(b.slice(3)))
          .map((k) => settings[k]!)
          .filter(Boolean);
  const hourNames =
    book.hours?.length
      ? book.hours
      : Object.keys(settings)
          .filter((k) => /^Hour\d+$/i.test(k))
          .sort((a, b) => Number(a.slice(4)) - Number(b.slice(4)))
          .map((k) => settings[k]!)
          .filter(Boolean);

  const periods = Number(settings.PeriodsPerDay) || undefined;
  const hours =
    hourNames.length > 0
      ? hourNames.map((n) => ({ name: n }))
      : periods
        ? Array.from({ length: periods }, (_, i) => ({ name: String(i + 1) }))
        : undefined;

  const project = projectFromTabularRows(rows, name, {
    days: dayNames.length ? dayNames.map((n) => ({ name: n })) : undefined,
    hours,
  });

  // Ensure declared entities exist even if unused in Activities
  const subjectMap = new Map(project.subjects.map((s) => [s.name, s.id]));
  const teacherMap = new Map(project.teachers.map((t) => [t.name, t.id]));
  const roomMap = new Map(project.rooms.map((r) => [r.name, r.id]));
  for (const s of book.subjects ?? []) {
    upsertNamed(project.subjects, subjectMap, s, 'subject');
  }
  for (const t of book.teachers ?? []) {
    upsertNamed(project.teachers, teacherMap, t, 'teacher');
  }
  for (const r of book.rooms ?? []) {
    upsertNamed(project.rooms, roomMap, r, 'room');
  }
  if (book.classes?.length) {
    const existing = new Set(
      project.students.flatMap((y) => y.groups.map((g) => g.name)),
    );
    const year = project.students[0] ?? {
      id: 'year:school',
      name: 'School',
      groups: [],
    };
    if (!project.students.length) project.students = [year];
    for (const c of book.classes) {
      if (existing.has(c)) continue;
      year.groups.push({ id: `group:${c}`, name: c, subgroups: [] });
    }
  }

  return project;
}
