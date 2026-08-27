import type { Assignment, Project } from '@/domain/types';
import {
  assignmentFitsDay,
  cloneTimetable,
  durationOf,
  isActivityLocked,
} from '@/domain/timetableConflicts';

export type DropFailReason = 'notFound' | 'locked' | 'doesNotFit';

export type DropResult =
  | { ok: true; timetable: Assignment[]; action: 'move' | 'swap' }
  | { ok: false; reason: DropFailReason };

function patchAssignment(
  timetable: Assignment[],
  activityId: string,
  patch: Partial<Assignment>,
): Assignment[] {
  return timetable.map((a) =>
    a.activityId === activityId ? { ...a, ...patch } : a,
  );
}

export function applyTimetableDrop(
  project: Project,
  sourceActivityId: string,
  dayIndex: number,
  hourIndex: number,
  roomId?: string,
): DropResult {
  const source = project.timetable.find((a) => a.activityId === sourceActivityId);
  if (!source) return { ok: false, reason: 'notFound' };
  if (isActivityLocked(project, sourceActivityId)) {
    return { ok: false, reason: 'locked' };
  }
  if (
    !assignmentFitsDay(hourIndex, durationOf(project, sourceActivityId), project.hours.length)
  ) {
    return { ok: false, reason: 'doesNotFit' };
  }

  const occupant = project.timetable.find(
    (a) =>
      a.activityId !== sourceActivityId &&
      a.dayIndex === dayIndex &&
      a.hourIndex === hourIndex,
  );

  if (!occupant) {
    const timetable = patchAssignment(cloneTimetable(project.timetable), sourceActivityId, {
      dayIndex,
      hourIndex,
      roomId: roomId ?? source.roomId,
    });
    return { ok: true, timetable, action: 'move' };
  }

  if (isActivityLocked(project, occupant.activityId)) {
    return { ok: false, reason: 'locked' };
  }
  if (
    !assignmentFitsDay(
      source.hourIndex,
      durationOf(project, occupant.activityId),
      project.hours.length,
    )
  ) {
    return { ok: false, reason: 'doesNotFit' };
  }

  let timetable = cloneTimetable(project.timetable);
  timetable = patchAssignment(timetable, sourceActivityId, {
    dayIndex: occupant.dayIndex,
    hourIndex: occupant.hourIndex,
    roomId: roomId ?? source.roomId,
  });
  timetable = patchAssignment(timetable, occupant.activityId, {
    dayIndex: source.dayIndex,
    hourIndex: source.hourIndex,
  });
  return { ok: true, timetable, action: 'swap' };
}
