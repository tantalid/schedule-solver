import { flattenStudentSets } from '@/domain/schema';
import type { Activity, Assignment, Project } from '@/domain/types';
import { countGaps } from '@/solver/gaps';

export function assignmentFitsDay(
  hourIndex: number,
  duration: number,
  hoursInDay: number,
): boolean {
  return (
    Number.isInteger(hourIndex) &&
    hourIndex >= 0 &&
    duration >= 1 &&
    hourIndex + duration <= hoursInDay
  );
}

export type TimetableConflictKind =
  | 'teacherOverlap'
  | 'studentsOverlap'
  | 'roomOverlap'
  | 'break'
  | 'teacherUnavailable'
  | 'studentsUnavailable'
  | 'roomUnavailable'
  | 'teacherMaxHoursDaily'
  | 'studentsMaxHoursDaily'
  | 'teacherMinHoursDaily'
  | 'studentsMinHoursDaily'
  | 'teacherMaxGapsPerWeek'
  | 'studentsMaxGapsPerDay';

export interface TimetableConflict {
  kind: TimetableConflictKind;
  activityIds: string[];
  dayIndex: number;
  hourIndex: number;
  resourceId?: string;
}

interface OccupiedCell {
  dayIndex: number;
  hourIndex: number;
  activityId: string;
  teacherIds: string[];
  studentSetIds: string[];
  roomId?: string;
}

function isHard(weight: number): boolean {
  return weight >= 100;
}

function occupiedCells(project: Project): OccupiedCell[] {
  const hours = project.hours.length;
  const byId = new Map(project.activities.map((a: Activity) => [a.id, a]));
  const cells: OccupiedCell[] = [];
  for (const asg of project.timetable) {
    const activity = byId.get(asg.activityId);
    if (!activity?.active) continue;
    const duration = Math.max(1, activity.duration);
    for (let d = 0; d < duration; d++) {
      const hourIndex = asg.hourIndex + d;
      if (hourIndex >= hours) continue;
      cells.push({
        dayIndex: asg.dayIndex,
        hourIndex,
        activityId: activity.id,
        teacherIds: activity.teacherIds,
        studentSetIds: activity.studentSetIds,
        roomId: asg.roomId,
      });
    }
  }
  return cells;
}

function studentTargets(project: Project, studentsSetId?: string): string[] {
  const flat = flattenStudentSets(project.students);
  if (!studentsSetId) return flat.map((s) => s.id);
  const hit = flat.find((s) => s.id === studentsSetId);
  if (!hit) return [studentsSetId];
  if (hit.kind === 'year') {
    return flat.filter((s) => s.yearId === hit.id).map((s) => s.id);
  }
  if (hit.kind === 'group') {
    return flat
      .filter((s) => s.id === hit.id || s.groupId === hit.id)
      .map((s) => s.id);
  }
  return [hit.id];
}

function slotIndex(dayIndex: number, hourIndex: number, hours: number): number {
  return dayIndex * hours + hourIndex;
}

function slotLookup(project: Project): {
  breakSlots: Set<number>;
  teacherUnavailable: Map<string, Set<number>>;
  studentsUnavailable: Map<string, Set<number>>;
  roomUnavailable: Map<string, Set<number>>;
} {
  const hours = project.hours.length;
  const dayIdToIndex = new Map(project.days.map((d, i) => [d.id, i]));
  const hourIdToIndex = new Map(project.hours.map((h, i) => [h.id, i]));
  const toSlot = (dayId: string, hourId: string): number | null => {
    const di = dayIdToIndex.get(dayId);
    const hi = hourIdToIndex.get(hourId);
    if (di == null || hi == null) return null;
    return slotIndex(di, hi, hours);
  };

  const breakSlots = new Set<number>();
  const teacherUnavailable = new Map<string, Set<number>>();
  const studentsUnavailable = new Map<string, Set<number>>();
  const roomUnavailable = new Map<string, Set<number>>();

  const addSlots = (
    map: Map<string, Set<number>>,
    id: string,
    slots: { dayId: string; hourId: string }[],
  ) => {
    let set = map.get(id);
    if (!set) {
      set = new Set();
      map.set(id, set);
    }
    for (const s of slots) {
      const idx = toSlot(s.dayId, s.hourId);
      if (idx != null) set.add(idx);
    }
  };

  for (const c of project.timeConstraints) {
    if (!c.active) continue;
    if (c.type === 'breakTimes') {
      for (const s of c.slots) {
        const idx = toSlot(s.dayId, s.hourId);
        if (idx != null) breakSlots.add(idx);
      }
    }
    if (c.type === 'teacherNotAvailable') {
      addSlots(teacherUnavailable, c.teacherId, c.slots);
    }
    if (c.type === 'studentsNotAvailable') {
      addSlots(studentsUnavailable, c.studentsSetId, c.slots);
    }
  }
  for (const c of project.spaceConstraints) {
    if (!c.active) continue;
    if (c.type === 'roomNotAvailable') {
      addSlots(roomUnavailable, c.roomId, c.slots);
    }
  }

  return {
    breakSlots,
    teacherUnavailable,
    studentsUnavailable,
    roomUnavailable,
  };
}

function pushOverlap(
  out: TimetableConflict[],
  kind: TimetableConflictKind,
  cell: OccupiedCell,
  activityIds: string[],
  resourceId: string,
): void {
  const unique = [...new Set(activityIds)].sort();
  if (unique.length < 2) return;
  out.push({
    kind,
    activityIds: unique,
    dayIndex: cell.dayIndex,
    hourIndex: cell.hourIndex,
    resourceId,
  });
}

function countableOccupied(
  dayIndex: number,
  hours: number,
  occupiedHours: Set<number>,
  breakSlots: Set<number>,
  unavailable?: Set<number>,
): boolean[] {
  const flags: boolean[] = [];
  for (let hourIndex = 0; hourIndex < hours; hourIndex++) {
    const slot = slotIndex(dayIndex, hourIndex, hours);
    if (breakSlots.has(slot)) continue;
    if (unavailable?.has(slot)) continue;
    flags.push(occupiedHours.has(hourIndex));
  }
  return flags;
}

function uniqueIds(ids: string[]): string[] {
  return [...new Set(ids)];
}

export function collectTimetableConflicts(
  project: Project,
): TimetableConflict[] {
  const hours = project.hours.length;
  const days = project.days.length;
  if (hours === 0 || days === 0) return [];

  const cells = occupiedCells(project);
  const {
    breakSlots,
    teacherUnavailable,
    studentsUnavailable,
    roomUnavailable,
  } = slotLookup(project);
  const out: TimetableConflict[] = [];

  const teacherBuckets = new Map<string, OccupiedCell[]>();
  const studentBuckets = new Map<string, OccupiedCell[]>();
  const roomBuckets = new Map<string, OccupiedCell[]>();
  const teacherDayHours = new Map<string, Set<number>>();
  const studentDayHours = new Map<string, Set<number>>();
  const dayHourKey = (id: string, dayIndex: number) => `${id}:${dayIndex}`;

  for (const cell of cells) {
    const slot = slotIndex(cell.dayIndex, cell.hourIndex, hours);
    if (breakSlots.has(slot)) {
      out.push({
        kind: 'break',
        activityIds: [cell.activityId],
        dayIndex: cell.dayIndex,
        hourIndex: cell.hourIndex,
      });
    }
    for (const teacherId of cell.teacherIds) {
      const key = `${teacherId}:${cell.dayIndex}:${cell.hourIndex}`;
      const list = teacherBuckets.get(key) ?? [];
      list.push(cell);
      teacherBuckets.set(key, list);
      if (teacherUnavailable.get(teacherId)?.has(slot)) {
        out.push({
          kind: 'teacherUnavailable',
          activityIds: [cell.activityId],
          dayIndex: cell.dayIndex,
          hourIndex: cell.hourIndex,
          resourceId: teacherId,
        });
      }
      const dh = dayHourKey(teacherId, cell.dayIndex);
      let set = teacherDayHours.get(dh);
      if (!set) {
        set = new Set();
        teacherDayHours.set(dh, set);
      }
      set.add(cell.hourIndex);
    }
    for (const setId of cell.studentSetIds) {
      const key = `${setId}:${cell.dayIndex}:${cell.hourIndex}`;
      const list = studentBuckets.get(key) ?? [];
      list.push(cell);
      studentBuckets.set(key, list);
      if (studentsUnavailable.get(setId)?.has(slot)) {
        out.push({
          kind: 'studentsUnavailable',
          activityIds: [cell.activityId],
          dayIndex: cell.dayIndex,
          hourIndex: cell.hourIndex,
          resourceId: setId,
        });
      }
      const dh = dayHourKey(setId, cell.dayIndex);
      let occ = studentDayHours.get(dh);
      if (!occ) {
        occ = new Set();
        studentDayHours.set(dh, occ);
      }
      occ.add(cell.hourIndex);
    }
    if (cell.roomId) {
      const key = `${cell.roomId}:${cell.dayIndex}:${cell.hourIndex}`;
      const list = roomBuckets.get(key) ?? [];
      list.push(cell);
      roomBuckets.set(key, list);
      if (roomUnavailable.get(cell.roomId)?.has(slot)) {
        out.push({
          kind: 'roomUnavailable',
          activityIds: [cell.activityId],
          dayIndex: cell.dayIndex,
          hourIndex: cell.hourIndex,
          resourceId: cell.roomId,
        });
      }
    }
  }

  for (const [, group] of teacherBuckets) {
    const first = group[0]!;
    pushOverlap(
      out,
      'teacherOverlap',
      first,
      group.map((c) => c.activityId),
      first.teacherIds[0] ?? '',
    );
  }
  for (const [key, group] of studentBuckets) {
    pushOverlap(
      out,
      'studentsOverlap',
      group[0]!,
      group.map((c) => c.activityId),
      key.split(':')[0]!,
    );
  }
  for (const [key, group] of roomBuckets) {
    pushOverlap(
      out,
      'roomOverlap',
      group[0]!,
      group.map((c) => c.activityId),
      key.split(':')[0]!,
    );
  }

  for (const c of project.timeConstraints) {
    if (!c.active || !isHard(c.weight)) continue;
    if (c.type === 'teacherMaxHoursDaily') {
      const teachers = c.teacherId
        ? [c.teacherId]
        : project.teachers.map((t) => t.id);
      for (const teacherId of teachers) {
        for (let dayIndex = 0; dayIndex < days; dayIndex++) {
          const occupied =
            teacherDayHours.get(dayHourKey(teacherId, dayIndex)) ?? new Set();
          if (occupied.size > c.maxHours) {
            out.push({
              kind: 'teacherMaxHoursDaily',
              activityIds: uniqueIds(
                cells
                  .filter(
                    (cell) =>
                      cell.dayIndex === dayIndex &&
                      cell.teacherIds.includes(teacherId),
                  )
                  .map((cell) => cell.activityId),
              ),
              dayIndex,
              hourIndex: 0,
              resourceId: teacherId,
            });
          }
        }
      }
    }
    if (c.type === 'studentsMaxHoursDaily') {
      for (const setId of studentTargets(project, c.studentsSetId)) {
        for (let dayIndex = 0; dayIndex < days; dayIndex++) {
          const occupied =
            studentDayHours.get(dayHourKey(setId, dayIndex)) ?? new Set();
          if (occupied.size > c.maxHours) {
            out.push({
              kind: 'studentsMaxHoursDaily',
              activityIds: uniqueIds(
                cells
                  .filter(
                    (cell) =>
                      cell.dayIndex === dayIndex &&
                      cell.studentSetIds.includes(setId),
                  )
                  .map((cell) => cell.activityId),
              ),
              dayIndex,
              hourIndex: 0,
              resourceId: setId,
            });
          }
        }
      }
    }
    if (c.type === 'teacherMinHoursDaily') {
      const teachers = c.teacherId
        ? [c.teacherId]
        : project.teachers.map((t) => t.id);
      for (const teacherId of teachers) {
        for (let dayIndex = 0; dayIndex < days; dayIndex++) {
          const occupied =
            teacherDayHours.get(dayHourKey(teacherId, dayIndex)) ?? new Set();
          if (
            occupied.size < c.minHours &&
            !(c.allowEmptyDays && occupied.size === 0)
          ) {
            out.push({
              kind: 'teacherMinHoursDaily',
              activityIds: uniqueIds(
                cells
                  .filter(
                    (cell) =>
                      cell.dayIndex === dayIndex &&
                      cell.teacherIds.includes(teacherId),
                  )
                  .map((cell) => cell.activityId),
              ),
              dayIndex,
              hourIndex: 0,
              resourceId: teacherId,
            });
          }
        }
      }
    }
    if (c.type === 'studentsMinHoursDaily') {
      for (const setId of studentTargets(project, c.studentsSetId)) {
        for (let dayIndex = 0; dayIndex < days; dayIndex++) {
          const occupied =
            studentDayHours.get(dayHourKey(setId, dayIndex)) ?? new Set();
          if (
            occupied.size < c.minHours &&
            !(c.allowEmptyDays && occupied.size === 0)
          ) {
            out.push({
              kind: 'studentsMinHoursDaily',
              activityIds: uniqueIds(
                cells
                  .filter(
                    (cell) =>
                      cell.dayIndex === dayIndex &&
                      cell.studentSetIds.includes(setId),
                  )
                  .map((cell) => cell.activityId),
              ),
              dayIndex,
              hourIndex: 0,
              resourceId: setId,
            });
          }
        }
      }
    }
    if (c.type === 'studentsMaxGapsPerDay') {
      for (const setId of studentTargets(project, c.studentsSetId)) {
        for (let dayIndex = 0; dayIndex < days; dayIndex++) {
          const occupied =
            studentDayHours.get(dayHourKey(setId, dayIndex)) ?? new Set();
          const flags = countableOccupied(
            dayIndex,
            hours,
            occupied,
            breakSlots,
            studentsUnavailable.get(setId),
          );
          if (countGaps(flags) > c.maxGaps) {
            out.push({
              kind: 'studentsMaxGapsPerDay',
              activityIds: uniqueIds(
                cells
                  .filter(
                    (cell) =>
                      cell.dayIndex === dayIndex &&
                      cell.studentSetIds.includes(setId),
                  )
                  .map((cell) => cell.activityId),
              ),
              dayIndex,
              hourIndex: 0,
              resourceId: setId,
            });
          }
        }
      }
    }
    if (c.type === 'teacherMaxGapsPerWeek') {
      const teachers = c.teacherId
        ? [c.teacherId]
        : project.teachers.map((t) => t.id);
      for (const teacherId of teachers) {
        let week = 0;
        for (let dayIndex = 0; dayIndex < days; dayIndex++) {
          const occupied =
            teacherDayHours.get(dayHourKey(teacherId, dayIndex)) ?? new Set();
          week += countGaps(
            countableOccupied(
              dayIndex,
              hours,
              occupied,
              breakSlots,
              teacherUnavailable.get(teacherId),
            ),
          );
        }
        if (week > c.maxGaps) {
          out.push({
            kind: 'teacherMaxGapsPerWeek',
            activityIds: uniqueIds(
              cells
                .filter((cell) => cell.teacherIds.includes(teacherId))
                .map((cell) => cell.activityId),
            ),
            dayIndex: 0,
            hourIndex: 0,
            resourceId: teacherId,
          });
        }
      }
    }
  }

  const seen = new Set<string>();
  return out.filter((c) => {
    const key = `${c.kind}|${c.resourceId ?? ''}|${c.dayIndex}|${c.hourIndex}|${[...c.activityIds].sort().join(',')}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function isActivityLocked(project: Project, activityId: string): boolean {
  return project.locks.some((l) => l.activityId === activityId);
}

export function durationOf(
  project: Project,
  activityId: string,
): number {
  const activity = project.activities.find((a) => a.id === activityId);
  return Math.max(1, activity?.duration ?? 1);
}

export function cloneTimetable(timetable: Assignment[]): Assignment[] {
  return timetable.map((a) => ({ ...a }));
}
