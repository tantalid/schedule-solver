import { createEmptyProject } from '@/domain/schema';
import type { Project } from '@/domain/types';
import type { ColumnMapping, TabularActivityRow } from './types';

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

export function mapRowsToActivities(
  rows: Record<string, string>[],
  headers: string[],
  mapping: ColumnMapping,
): TabularActivityRow[] {
  const result: TabularActivityRow[] = [];
  rows.forEach((row, index) => {
    const subject = cell(row, headers, mapping.subject);
    const teacher = cell(row, headers, mapping.teacher);
    const students = cell(row, headers, mapping.students);
    if (!subject && !teacher && !students) return;
    const durationRaw = cell(row, headers, mapping.duration);
    const duration = Math.max(1, Number(durationRaw) || 1);
    result.push({
      activityId: cell(row, headers, mapping.activityId) || `row-${index + 1}`,
      subject,
      teacher,
      students,
      duration,
      room: cell(row, headers, mapping.room) || undefined,
    });
  });
  return result;
}

/** Build a minimal Project from mapped tabular activity rows. */
export function projectFromTabularRows(
  rows: TabularActivityRow[],
  name = 'Imported table',
): Project {
  const project = createEmptyProject(name);
  project.days = [
    { id: 'day-mon', name: 'Monday' },
    { id: 'day-tue', name: 'Tuesday' },
    { id: 'day-wed', name: 'Wednesday' },
    { id: 'day-thu', name: 'Thursday' },
    { id: 'day-fri', name: 'Friday' },
  ];
  project.hours = [
    { id: 'h1', name: '08:00' },
    { id: 'h2', name: '09:00' },
    { id: 'h3', name: '10:00' },
    { id: 'h4', name: '11:00' },
    { id: 'h5', name: '12:00' },
  ];

  const subjects = new Map<string, string>();
  const teachers = new Map<string, string>();
  const groups = new Map<string, string>();
  const rooms = new Map<string, string>();

  for (const row of rows) {
    if (row.subject && !subjects.has(row.subject)) {
      const id = `subject:${row.subject}`;
      subjects.set(row.subject, id);
      project.subjects.push({ id, name: row.subject });
    }
    if (row.teacher && !teachers.has(row.teacher)) {
      const id = `teacher:${row.teacher}`;
      teachers.set(row.teacher, id);
      project.teachers.push({ id, name: row.teacher });
    }
    if (row.students && !groups.has(row.students)) {
      const id = `group:${row.students}`;
      groups.set(row.students, id);
    }
    if (row.room && !rooms.has(row.room)) {
      const id = `room:${row.room}`;
      rooms.set(row.room, id);
      project.rooms.push({ id, name: row.room });
    }
  }

  project.students = [
    {
      id: 'year:imported',
      name: 'Imported',
      groups: [...groups.entries()].map(([name, id]) => ({
        id,
        name,
        subgroups: [],
      })),
    },
  ];

  project.activities = rows.map((row, i) => ({
    id: `activity:${row.activityId ?? i + 1}`,
    teacherIds: row.teacher && teachers.get(row.teacher)
      ? [teachers.get(row.teacher)!]
      : [],
    subjectId: subjects.get(row.subject) ?? `subject:${row.subject}`,
    activityTagIds: [],
    studentSetIds:
      row.students && groups.get(row.students)
        ? [groups.get(row.students)!]
        : [],
    duration: row.duration,
    active: true,
  }));

  return project;
}
