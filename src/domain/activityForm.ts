import type { Activity, Project } from './types';
import { getFlatClassOptions } from './crud';

export interface ActivityFormInput {
  subjectIds: string[];
  teacherIds: string[];
  classIds: string[];
  duration: number;
  count: number;
  active: boolean;
}

export function emptyActivityFormInput(): ActivityFormInput {
  return {
    subjectIds: [],
    teacherIds: [],
    classIds: [],
    duration: 1,
    count: 1,
    active: true,
  };
}

function newId(prefix: string): string {
  return `${prefix}:${crypto.randomUUID().slice(0, 8)}`;
}

function uniqueIds(ids: string[]): string[] {
  return [...new Set(ids.filter(Boolean))];
}

function clampPositiveInt(n: number, fallback: number): number {
  if (!Number.isFinite(n) || n < 1) return fallback;
  return Math.floor(n);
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

export function findSiblingsForActivity(
  project: Project,
  seed: Activity,
): Activity[] {
  if (seed.activityGroupId) {
    return project.activities.filter(
      (a) => a.activityGroupId === seed.activityGroupId,
    );
  }
  const key = activityGroupKey(seed);
  return project.activities.filter(
    (a) => !a.activityGroupId && activityGroupKey(a) === key,
  );
}

/** Resolve spreadsheet row → sibling activities of that group. */
export function findActivityGroupByGridRow(
  project: Project,
  row: {
    subjectId: string;
    teacherId: string;
    classId: string;
    duration: string;
  },
): Activity[] {
  const duration = clampPositiveInt(Number(row.duration), 1);
  const seed = project.activities.find(
    (a) =>
      a.subjectId === row.subjectId &&
      (a.teacherIds[0] ?? '') === row.teacherId &&
      (a.studentSetIds[0] ?? '') === row.classId &&
      a.duration === duration,
  );
  if (!seed) return [];
  return findSiblingsForActivity(project, seed);
}

export function activityGroupToFormInput(
  siblings: Activity[],
): ActivityFormInput {
  if (siblings.length === 0) return emptyActivityFormInput();
  const head = siblings[0]!;
  return {
    subjectIds: head.subjectId ? [head.subjectId] : [],
    teacherIds: [...head.teacherIds],
    classIds: [...head.studentSetIds],
    duration: head.duration,
    count: Math.max(1, siblings.length),
    active: siblings.some((s) => s.active),
  };
}

function validateInput(
  project: Project,
  input: ActivityFormInput,
): string | undefined {
  const subjectIds = uniqueIds(input.subjectIds);
  const classIds = uniqueIds(input.classIds);
  if (subjectIds.length === 0) return 'subjectRequired';
  if (classIds.length === 0) return 'classRequired';

  const validSubject = new Set(project.subjects.map((s) => s.id));
  const validTeacher = new Set(project.teachers.map((t) => t.id));
  const validClass = new Set(getFlatClassOptions(project).map((c) => c.id));

  if (subjectIds.some((id) => !validSubject.has(id))) return 'subjectRequired';
  if (classIds.some((id) => !validClass.has(id))) return 'classRequired';
  if (uniqueIds(input.teacherIds).some((id) => !validTeacher.has(id))) {
    return 'teacherRequired';
  }
  return undefined;
}

/** Build new activity entities (subjects × classes), does not mutate project. */
export function buildActivitiesFromForm(
  project: Project,
  input: ActivityFormInput,
): { activities: Activity[]; error?: string } {
  const error = validateInput(project, input);
  if (error) return { activities: [], error };

  const subjectIds = uniqueIds(input.subjectIds);
  const classIds = uniqueIds(input.classIds);
  const teacherIds = uniqueIds(input.teacherIds);
  const duration = clampPositiveInt(input.duration, 1);
  const count = clampPositiveInt(input.count, 1);
  const { active } = input;

  const activities: Activity[] = [];
  for (const subjectId of subjectIds) {
    for (const classId of classIds) {
      const groupId = newId('ag');
      for (let i = 0; i < count; i++) {
        activities.push({
          id: newId('activity'),
          subjectId,
          teacherIds: [...teacherIds],
          activityTagIds: [],
          studentSetIds: [classId],
          duration,
          totalDuration: duration * count,
          activityGroupId: groupId,
          active,
        });
      }
    }
  }
  return { activities };
}

export function appendActivitiesFromForm(
  project: Project,
  input: ActivityFormInput,
): { project: Project; error?: string } {
  const built = buildActivitiesFromForm(project, input);
  if (built.error) return { project, error: built.error };
  return {
    project: {
      ...project,
      activities: [...project.activities, ...built.activities],
    },
  };
}

/**
 * Remove previous siblings and insert rebuilt activities from the form.
 * Timetable / locks for removed activity ids are dropped.
 */
export function replaceActivityGroup(
  project: Project,
  previousSiblings: Activity[],
  input: ActivityFormInput,
): { project: Project; error?: string } {
  const built = buildActivitiesFromForm(project, input);
  if (built.error) return { project, error: built.error };

  const removeIds = new Set(previousSiblings.map((a) => a.id));
  const remaining = project.activities.filter((a) => !removeIds.has(a.id));
  const activities = [...remaining, ...built.activities];
  const keepIds = new Set(activities.map((a) => a.id));

  return {
    project: {
      ...project,
      activities,
      timetable: project.timetable.filter((a) => keepIds.has(a.activityId)),
      locks: project.locks.filter((l) => keepIds.has(l.activityId)),
    },
  };
}
