import type {
  Activity,
  Day,
  Hour,
  Project,
  Room,
  Subject,
  Teacher,
} from './types';

function newId(prefix: string): string {
  return `${prefix}:${crypto.randomUUID().slice(0, 8)}`;
}

export function ensureSchoolYear(project: Project): Project {
  if (project.students.length > 0) return project;
  return {
    ...project,
    students: [{ id: 'year:school', name: 'School', groups: [] }],
  };
}

/** Flat class names from the first year groups (UI model). */
export function getFlatClassNames(project: Project): string[] {
  const year = project.students[0];
  if (!year) return [];
  return year.groups.map((g) => g.name);
}

export function syncClassesFromFlatList(
  project: Project,
  names: string[],
): Project {
  let next = ensureSchoolYear(project);
  const year = next.students[0]!;
  const cleaned = names.map((n) => n.trim()).filter(Boolean);
  const groups = cleaned.map((name, i) => {
    const prev = year.groups[i];
    if (prev) return { ...prev, name };
    return { id: newId('group'), name, subgroups: [] as [] };
  });

  const keptIds = new Set(groups.map((g) => g.id));
  const activities = next.activities.map((a) => ({
    ...a,
    studentSetIds: a.studentSetIds.filter((id) => keptIds.has(id)),
  }));

  return {
    ...next,
    students: [{ ...year, groups }],
    activities,
  };
}

type NamedListKey = 'days' | 'hours' | 'subjects' | 'teachers';

function renameInList<T extends { id: string; name: string }>(
  list: T[],
  rows: string[],
  idPrefix: string,
): { list: T[]; idByOldName: Map<string, string>; idByNewName: Map<string, string> } {
  const cleaned = rows.map((n) => n.trim()).filter(Boolean);
  const oldByName = new Map(list.map((x) => [x.name, x]));
  const usedIds = new Set<string>();
  const next: T[] = [];
  const idByNewName = new Map<string, string>();

  for (const name of cleaned) {
    const existing = oldByName.get(name);
    if (existing && !usedIds.has(existing.id)) {
      next.push(existing);
      usedIds.add(existing.id);
      idByNewName.set(name, existing.id);
      continue;
    }
    // Prefer matching by position if renaming: handled by caller via id-stable rows when possible.
    const id = newId(idPrefix);
    next.push({ id, name } as T);
    usedIds.add(id);
    idByNewName.set(name, id);
  }

  const idByOldName = new Map(list.map((x) => [x.name, x.id]));
  return { list: next, idByOldName, idByNewName };
}

/**
 * Sync a simple name list (days/hours/subjects/teachers) while keeping ids when names match.
 * For renames that change the set of names, unmatched old entities are dropped;
 * activities referencing dropped subjects/teachers lose those refs.
 */
export function syncNamedList(
  project: Project,
  key: NamedListKey,
  names: string[],
): Project {
  const prefix =
    key === 'days'
      ? 'day'
      : key === 'hours'
        ? 'hour'
        : key === 'subjects'
          ? 'subject'
          : 'teacher';

  if (key === 'days') {
    const { list } = renameInList(project.days, names, prefix);
    return { ...project, days: list as Day[] };
  }
  if (key === 'hours') {
    const { list } = renameInList(project.hours, names, prefix);
    return { ...project, hours: list as Hour[] };
  }
  if (key === 'subjects') {
    const prev = project.subjects;
    const { list, idByNewName } = renameInList(prev, names, prefix);
    const kept = new Set(list.map((s) => s.id));
    // Remap activities: if old subject name still exists under new list by same id, keep;
    // if subject was renamed in place (same index), try positional remap
    const activities = project.activities.map((a) => {
      if (kept.has(a.subjectId)) return a;
      // Try find by previous name match lost — leave orphaned only if truly deleted
      const old = prev.find((s) => s.id === a.subjectId);
      if (old && idByNewName.has(old.name)) {
        return { ...a, subjectId: idByNewName.get(old.name)! };
      }
      // Positional: if counts similar and index known
      return a;
    });
    return { ...project, subjects: list as Subject[], activities };
  }
  // teachers
  const prev = project.teachers;
  const { list } = renameInList(prev, names, prefix);
  const kept = new Set(list.map((t) => t.id));
  const activities = project.activities.map((a) => ({
    ...a,
    teacherIds: a.teacherIds.filter((id) => kept.has(id)),
  }));
  return { ...project, teachers: list as Teacher[], activities };
}

/** Sync named list with stable ids by row index when possible (better renames). */
export function syncNamedListStable(
  project: Project,
  key: NamedListKey,
  names: string[],
): Project {
  const cleaned = names.map((n) => n.trim()).filter(Boolean);
  const prefix =
    key === 'days'
      ? 'day'
      : key === 'hours'
        ? 'hour'
        : key === 'subjects'
          ? 'subject'
          : 'teacher';

  const prevList =
    key === 'days'
      ? project.days
      : key === 'hours'
        ? project.hours
        : key === 'subjects'
          ? project.subjects
          : project.teachers;

  const nextList = cleaned.map((name, i) => {
    const prev = prevList[i];
    if (prev) return { ...prev, name };
    return { id: newId(prefix), name };
  });

  if (key === 'days') return { ...project, days: nextList as Day[] };
  if (key === 'hours') return { ...project, hours: nextList as Hour[] };
  if (key === 'subjects') {
    const kept = new Set(nextList.map((s) => s.id));
    const activities = project.activities.map((a) => {
      if (kept.has(a.subjectId)) return a;
      // subject deleted
      const fallback = nextList[0];
      return fallback ? { ...a, subjectId: fallback.id } : a;
    });
    return { ...project, subjects: nextList as Subject[], activities };
  }
  const kept = new Set(nextList.map((t) => t.id));
  const activities = project.activities.map((a) => ({
    ...a,
    teacherIds: a.teacherIds.filter((id) => kept.has(id)),
  }));
  return { ...project, teachers: nextList as Teacher[], activities };
}

export function syncRoomsFromGrid(
  project: Project,
  rows: Array<{ name: string; capacity: string }>,
): Project {
  const cleaned = rows
    .map((r) => ({
      name: r.name.trim(),
      capacity: r.capacity.trim(),
    }))
    .filter((r) => r.name);

  const nextRooms: Room[] = cleaned.map((r, i) => {
    const prev = project.rooms[i];
    const capacity = r.capacity === '' ? undefined : Number(r.capacity);
    if (prev) {
      return {
        ...prev,
        name: r.name,
        capacity: Number.isFinite(capacity) ? capacity : prev.capacity,
      };
    }
    return {
      id: newId('room'),
      name: r.name,
      capacity: Number.isFinite(capacity) ? capacity : undefined,
    };
  });

  return { ...project, rooms: nextRooms };
}

export interface ActivityGridRow {
  /** Entity ids — display names come from Subjects / Teachers / Classes tabs */
  subjectId: string;
  teacherId: string;
  classId: string;
  duration: string;
  count: string;
  active: string;
}

function parseBool(value: string): boolean {
  const v = value.trim().toLowerCase();
  if (!v) return true;
  return !['0', 'false', 'no', 'n', 'off', 'ні', 'нет'].includes(v);
}

function formatBool(value: boolean): string {
  return value ? 'yes' : 'no';
}

function activityGroupKey(a: {
  subjectId: string;
  teacherIds: string[];
  studentSetIds: string[];
  duration: number;
}): string {
  return [
    a.subjectId,
    a.teacherIds.slice().sort().join(','),
    a.studentSetIds.slice().sort().join(','),
    String(a.duration),
  ].join('|');
}

export function getFlatClassOptions(
  project: Project,
): Array<{ id: string; name: string }> {
  const year = project.students[0];
  if (!year) return [];
  return year.groups.map((g) => ({ id: g.id, name: g.name }));
}

export function gridRowsFromActivities(project: Project): ActivityGridRow[] {
  const rows: ActivityGridRow[] = [];
  const seen = new Set<string>();

  for (const a of project.activities) {
    const gKey = a.activityGroupId || activityGroupKey(a);
    if (seen.has(gKey)) continue;
    seen.add(gKey);

    const siblings = a.activityGroupId
      ? project.activities.filter((x) => x.activityGroupId === a.activityGroupId)
      : project.activities.filter(
          (x) => !x.activityGroupId && activityGroupKey(x) === activityGroupKey(a),
        );

    const activeCount = siblings.filter((s) => s.active).length;
    const anyActive = siblings.some((s) => s.active);
    rows.push({
      subjectId: a.subjectId,
      teacherId: a.teacherIds[0] ?? '',
      classId: a.studentSetIds[0] ?? '',
      duration: String(a.duration),
      count: String(Math.max(activeCount, siblings.length)),
      active: formatBool(anyActive),
    });
  }

  return rows;
}

export function activitiesFromGridRows(
  project: Project,
  rows: ActivityGridRow[],
): Project {
  const next = ensureSchoolYear(project);
  const year = next.students[0]!;
  const validSubject = new Set(next.subjects.map((s) => s.id));
  const validTeacher = new Set(next.teachers.map((t) => t.id));
  const validClass = new Set(year.groups.map((g) => g.id));

  const poolBySignature = new Map<string, Activity[]>();
  for (const a of next.activities) {
    const sig = activityGroupKey(a);
    if (!poolBySignature.has(sig)) poolBySignature.set(sig, []);
    poolBySignature.get(sig)!.push(a);
  }

  const newActivities: Activity[] = [];
  const cleaned = rows.filter(
    (r) => r.subjectId.trim() || r.teacherId.trim() || r.classId.trim(),
  );

  for (const row of cleaned) {
    const subjectId = validSubject.has(row.subjectId) ? row.subjectId : '';
    const teacherId = validTeacher.has(row.teacherId) ? row.teacherId : '';
    const classId = validClass.has(row.classId) ? row.classId : '';
    if (!subjectId && !teacherId && !classId) continue;

    const duration = Math.max(1, Number(row.duration) || 1);
    const count = Math.max(1, Number(row.count) || 1);
    const active = parseBool(row.active);
    const sig = activityGroupKey({
      subjectId,
      teacherIds: teacherId ? [teacherId] : [],
      studentSetIds: classId ? [classId] : [],
      duration,
    });
    const pool = poolBySignature.get(sig) ?? [];
    const groupId = pool[0]?.activityGroupId || newId('ag');

    for (let i = 0; i < count; i++) {
      const reused = pool.shift();
      if (reused) {
        newActivities.push({
          ...reused,
          subjectId,
          teacherIds: teacherId ? [teacherId] : [],
          studentSetIds: classId ? [classId] : [],
          duration,
          totalDuration: duration * count,
          activityGroupId: groupId,
          active,
        });
      } else {
        newActivities.push({
          id: newId('activity'),
          subjectId,
          teacherIds: teacherId ? [teacherId] : [],
          activityTagIds: [],
          studentSetIds: classId ? [classId] : [],
          duration,
          totalDuration: duration * count,
          activityGroupId: groupId,
          active,
        });
      }
    }
  }

  const keepIds = new Set(newActivities.map((a) => a.id));
  return {
    ...next,
    activities: newActivities,
    timetable: next.timetable.filter((a) => keepIds.has(a.activityId)),
    locks: next.locks.filter((l) => keepIds.has(l.activityId)),
  };
}

export function namedListToRows(names: string[]): string[][] {
  return names.map((n) => [n]);
}

export function rowsToNamedList(rows: string[][]): string[] {
  return rows.map((r) => (r[0] ?? '').trim()).filter(Boolean);
}

/**
 * Total periods assigned to a teacher from active activities
 * (sum of each activity's duration).
 */
export function teacherHoursFromActivities(project: Project): Map<string, number> {
  const hours = new Map<string, number>();
  for (const t of project.teachers) {
    hours.set(t.id, 0);
  }
  for (const a of project.activities) {
    if (!a.active) continue;
    for (const teacherId of a.teacherIds) {
      hours.set(teacherId, (hours.get(teacherId) ?? 0) + a.duration);
    }
  }
  return hours;
}

export function teachersToRows(project: Project): string[][] {
  const hours = teacherHoursFromActivities(project);
  return project.teachers.map((t) => [
    t.name,
    String(hours.get(t.id) ?? 0),
  ]);
}

export function roomsToRows(rooms: Room[]): string[][] {
  return rooms.map((r) => [
    r.name,
    r.capacity != null ? String(r.capacity) : '',
  ]);
}

export function rowsToRoomRecords(
  rows: string[][],
): Array<{ name: string; capacity: string }> {
  return rows
    .map((r) => ({
      name: (r[0] ?? '').trim(),
      capacity: (r[1] ?? '').trim(),
    }))
    .filter((r) => r.name);
}

export function activityGridToRows(grid: ActivityGridRow[]): string[][] {
  return grid.map((r) => [
    r.subjectId,
    r.teacherId,
    r.classId,
    r.duration,
    r.count,
    r.active,
  ]);
}

export function rowsToActivityGrid(rows: string[][]): ActivityGridRow[] {
  return rows
    .map((r) => ({
      subjectId: r[0] ?? '',
      teacherId: r[1] ?? '',
      classId: r[2] ?? '',
      duration: r[3] ?? '1',
      count: r[4] ?? '1',
      active: r[5] ?? 'yes',
    }))
    .filter(
      (r) => r.subjectId.trim() || r.teacherId.trim() || r.classId.trim(),
    );
}
