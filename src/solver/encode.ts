import type { Activity, Project, TimeConstraint } from '@/domain/types';

export interface StartVarMeta {
  key: string;
  activityId: string;
  slot: number;
  dayIndex: number;
  hourIndex: number;
  roomId?: string;
}

export interface SoftPenalty {
  startKey: string;
  weight: number;
}

export interface EncodingPlan {
  days: number;
  hours: number;
  numSlots: number;
  starts: StartVarMeta[];
  exactlyOneGroups: string[][];
  atMostOneGroups: string[][];
  softPenalties: SoftPenalty[];
  /** Activity ids that were skipped (inactive / no feasible starts). */
  skippedActivityIds: string[];
  warnings: string[];
}

function slotIndex(dayIndex: number, hourIndex: number, hours: number): number {
  return dayIndex * hours + hourIndex;
}

function dayOf(slot: number, hours: number): number {
  return Math.floor(slot / hours);
}

function hourOf(slot: number, hours: number): number {
  return slot % hours;
}

function preferredRoomsForActivity(
  project: Project,
  activity: Activity,
): string[] | null {
  const rooms = new Set<string>();
  let hasPreference = false;
  for (const c of project.spaceConstraints) {
    if (!c.active) continue;
    if (c.type === 'activityPreferredRoom' && c.activityId === activity.id) {
      hasPreference = true;
      rooms.add(c.roomId);
    }
    if (c.type === 'activityPreferredRooms' && c.activityId === activity.id) {
      hasPreference = true;
      c.roomIds.forEach((r) => rooms.add(r));
    }
    if (c.type === 'subjectPreferredRoom' && c.subjectId === activity.subjectId) {
      hasPreference = true;
      rooms.add(c.roomId);
    }
    if (
      c.type === 'subjectPreferredRooms' &&
      c.subjectId === activity.subjectId
    ) {
      hasPreference = true;
      c.roomIds.forEach((r) => rooms.add(r));
    }
  }
  if (!hasPreference) return null;
  return [...rooms];
}

function collectUnavailable(
  project: Project,
): {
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

function preferredStartConstraint(
  constraints: TimeConstraint[],
  activityId: string,
  dayIdToIndex: Map<string, number>,
  hourIdToIndex: Map<string, number>,
): { dayIndex: number; hourIndex: number; weight: number } | null {
  for (const c of constraints) {
    if (!c.active || c.type !== 'activityPreferredStartingTime') continue;
    if (c.activityId !== activityId) continue;
    const dayIndex = dayIdToIndex.get(c.dayId);
    const hourIndex = hourIdToIndex.get(c.hourId);
    if (dayIndex == null || hourIndex == null) continue;
    return { dayIndex, hourIndex, weight: c.weight };
  }
  return null;
}

function isHard(weight: number): boolean {
  return weight >= 100;
}

/**
 * Pure TS encoding: build start variable metadata + ExactlyOne / AtMostOne groups.
 * Soft preferences become penalty entries (applied in the worker when optimizing).
 */
export function encodeProject(
  project: Project,
  options?: { preferFeasibleFirst?: boolean },
): EncodingPlan {
  const days = project.days.length;
  const hours = project.hours.length;
  const numSlots = days * hours;
  const warnings: string[] = [];
  const skippedActivityIds: string[] = [];

  if (days === 0 || hours === 0) {
    return {
      days,
      hours,
      numSlots,
      starts: [],
      exactlyOneGroups: [],
      atMostOneGroups: [],
      softPenalties: [],
      skippedActivityIds: project.activities.map((a) => a.id),
      warnings: ['Project has no days or hours'],
    };
  }

  const dayIdToIndex = new Map(project.days.map((d, i) => [d.id, i]));
  const hourIdToIndex = new Map(project.hours.map((h, i) => [h.id, i]));
  const {
    breakSlots,
    teacherUnavailable,
    studentsUnavailable,
    roomUnavailable,
  } = collectUnavailable(project);

  const lockByActivity = new Map(
    project.locks.map((l) => [l.activityId, l] as const),
  );

  const starts: StartVarMeta[] = [];
  const exactlyOneGroups: string[][] = [];
  const softPenalties: SoftPenalty[] = [];

  /** resourceKey#slot -> start keys covering that slot */
  const conflictBuckets = new Map<string, string[]>();

  const pushConflict = (resourceKey: string, slot: number, startKey: string) => {
    const k = `${resourceKey}#${slot}`;
    let list = conflictBuckets.get(k);
    if (!list) {
      list = [];
      conflictBuckets.set(k, list);
    }
    list.push(startKey);
  };

  const activeActivities = project.activities.filter((a) => a.active);

  for (const activity of activeActivities) {
    const duration = Math.max(1, activity.duration);
    const preferredRooms = preferredRoomsForActivity(project, activity);
    const roomChoices =
      preferredRooms && preferredRooms.length > 0
        ? preferredRooms
        : [undefined];

    const preferred = preferredStartConstraint(
      project.timeConstraints,
      activity.id,
      dayIdToIndex,
      hourIdToIndex,
    );
    const lock = lockByActivity.get(activity.id);

    const groupKeys: string[] = [];

    for (let t = 0; t < numSlots; t++) {
      const dayIndex = dayOf(t, hours);
      const hourIndex = hourOf(t, hours);
      if (hourIndex + duration > hours) continue;

      if (lock) {
        if (dayIndex !== lock.dayIndex || hourIndex !== lock.hourIndex) continue;
      } else if (preferred && isHard(preferred.weight)) {
        if (
          dayIndex !== preferred.dayIndex ||
          hourIndex !== preferred.hourIndex
        ) {
          continue;
        }
      }

      let blocked = false;
      for (let d = 0; d < duration; d++) {
        const covered = t + d;
        if (breakSlots.has(covered)) blocked = true;
        for (const teacherId of activity.teacherIds) {
          if (teacherUnavailable.get(teacherId)?.has(covered)) blocked = true;
        }
        for (const setId of activity.studentSetIds) {
          if (studentsUnavailable.get(setId)?.has(covered)) blocked = true;
        }
      }
      if (blocked) continue;

      for (const roomId of roomChoices) {
        if (roomId) {
          let roomBlocked = false;
          for (let d = 0; d < duration; d++) {
            if (roomUnavailable.get(roomId)?.has(t + d)) roomBlocked = true;
          }
          if (roomBlocked) continue;
          if (lock?.roomId && lock.roomId !== roomId) continue;
        }

        const key = roomId
          ? `${activity.id}@${t}@${roomId}`
          : `${activity.id}@${t}`;
        const meta: StartVarMeta = {
          key,
          activityId: activity.id,
          slot: t,
          dayIndex,
          hourIndex,
          roomId,
        };
        starts.push(meta);
        groupKeys.push(key);

        for (let d = 0; d < duration; d++) {
          const covered = t + d;
          for (const teacherId of activity.teacherIds) {
            pushConflict(`teacher:${teacherId}`, covered, key);
          }
          for (const setId of activity.studentSetIds) {
            pushConflict(`students:${setId}`, covered, key);
          }
          if (roomId) {
            pushConflict(`room:${roomId}`, covered, key);
          }
        }

        if (
          preferred &&
          !isHard(preferred.weight) &&
          !options?.preferFeasibleFirst &&
          (dayIndex !== preferred.dayIndex || hourIndex !== preferred.hourIndex)
        ) {
          softPenalties.push({
            startKey: key,
            weight: 100 - preferred.weight,
          });
        }
      }
    }

    if (groupKeys.length === 0) {
      skippedActivityIds.push(activity.id);
      warnings.push(`No feasible starts for activity ${activity.id}`);
      continue;
    }
    exactlyOneGroups.push(groupKeys);
  }

  // Soft gap / late-ish heuristics: lightly penalize late hours when not preferFeasibleFirst
  if (!options?.preferFeasibleFirst) {
    for (const c of project.timeConstraints) {
      if (!c.active || isHard(c.weight)) continue;
      if (
        c.type === 'teacherMaxGapsPerWeek' ||
        c.type === 'studentsMaxGapsPerDay'
      ) {
        // Approximate: prefer earlier starts (soft)
        for (const s of starts) {
          if (s.hourIndex >= Math.max(0, hours - 2)) {
            softPenalties.push({
              startKey: s.key,
              weight: Math.max(1, 100 - c.weight),
            });
          }
        }
      }
    }

    // Min days between: soft pairwise same-day penalties
    for (const c of project.timeConstraints) {
      if (!c.active || c.type !== 'minDaysBetweenActivities') continue;
      if (isHard(c.weight) || options?.preferFeasibleFirst) continue;
      // Soft handling deferred to hard pairwise when weight===100 below;
      // for soft, penalize same-day pairs via objective on co-starts is expensive;
      // approximate by leaving to hard section only when weight>=100.
    }
  }

  // Hard min-days: forbid pairs of starts on days closer than minDays
  for (const c of project.timeConstraints) {
    if (!c.active || c.type !== 'minDaysBetweenActivities') continue;
    if (!isHard(c.weight)) continue;
    const ids = new Set(c.activityIds);
    const byActivity = new Map<string, StartVarMeta[]>();
    for (const s of starts) {
      if (!ids.has(s.activityId)) continue;
      let list = byActivity.get(s.activityId);
      if (!list) {
        list = [];
        byActivity.set(s.activityId, list);
      }
      list.push(s);
    }
    const activityIds = [...byActivity.keys()];
    for (let i = 0; i < activityIds.length; i++) {
      for (let j = i + 1; j < activityIds.length; j++) {
        const aStarts = byActivity.get(activityIds[i]!)!;
        const bStarts = byActivity.get(activityIds[j]!)!;
        for (const sa of aStarts) {
          for (const sb of bStarts) {
            const diff = Math.abs(sa.dayIndex - sb.dayIndex);
            if (diff < c.minDays) {
              // At most one of the conflicting pair — encode as AtMostOne of two
              conflictBuckets.set(`mindays:${sa.key}|${sb.key}`, [
                sa.key,
                sb.key,
              ]);
            }
          }
        }
      }
    }
  }

  // Soft min-days: add soft penalties for same-day-ish pairs via individual late? skip for MVP feasibility

  // Max hours daily hard constraints → AtMostOne style via limiting starts per day
  // Implemented as: for each (resource, day), collect starts covering any hour that day;
  // if more than maxHours could be selected, we need cardinality — approximate with
  // not encoding full linear for MVP; only apply when maxHours is small via AtMostOne
  // on overlapping? Better: skip complex cardinality in plan and document warning.
  for (const c of project.timeConstraints) {
    if (!c.active) continue;
    if (
      (c.type === 'teacherMaxHoursDaily' ||
        c.type === 'studentsMaxHoursDaily') &&
      isHard(c.weight)
    ) {
      warnings.push(
        `${c.type} hard constraint is partially enforced (availability / conflicts only in MVP encode)`,
      );
    }
  }

  const atMostOneGroups = [...conflictBuckets.values()].filter(
    (g) => g.length > 1,
  );

  return {
    days,
    hours,
    numSlots,
    starts,
    exactlyOneGroups,
    atMostOneGroups,
    softPenalties: options?.preferFeasibleFirst ? [] : softPenalties,
    skippedActivityIds,
    warnings,
  };
}
