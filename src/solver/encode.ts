import { flattenStudentSets } from '@/domain/schema';
import type {
  Activity,
  PreferredStartMode,
  Project,
  TimeConstraint,
} from '@/domain/types';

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

export interface OccupiedGroup {
  key: string;
  startKeys: string[];
}

export interface MaxHoursConstraint {
  occupiedKeys: string[];
  maxHours: number;
  weight: number;
}

export interface MinHoursConstraint {
  occupiedKeys: string[];
  minHours: number;
  allowEmptyDays: boolean;
  weight: number;
}

export interface GapConstraint {
  days: { occupiedKeys: string[] }[];
  maxGaps: number;
  weight: number;
}

export interface PreferredStartConstraint {
  occupiedKeys: string[];
  chosenKey?: string;
  beforeKeys: string[];
  atOrBeforeKeys: string[];
  mode: PreferredStartMode;
  weight: number;
}

export interface EncodingPlan {
  days: number;
  hours: number;
  numSlots: number;
  starts: StartVarMeta[];
  exactlyOneGroups: string[][];
  atMostOneGroups: string[][];
  occupiedGroups: OccupiedGroup[];
  maxHoursConstraints: MaxHoursConstraint[];
  minHoursConstraints: MinHoursConstraint[];
  gapConstraints: GapConstraint[];
  preferredStartConstraints: PreferredStartConstraint[];
  softPenalties: SoftPenalty[];
  /** Activity ids that were skipped (inactive / no feasible starts). */
  skippedActivityIds: string[];
  warnings: string[];
}

export function occupancyKey(
  kind: 'teacher' | 'students',
  id: string,
  dayIndex: number,
  hourIndex: number,
): string {
  return `occ:${kind}:${id}:${dayIndex}:${hourIndex}`;
}

export function hoursGapsLogLine(counts: {
  hardMaxHours: number;
  skippedSoftMaxHours: number;
  hardMinHours?: number;
  skippedSoftMinHours?: number;
  hardGaps: number;
  skippedSoftGaps: number;
  hardPreferredStart: number;
  skippedSoftPreferredStart: number;
}): string {
  return `Encoded ${counts.hardMaxHours} hard max-hours, ${counts.skippedSoftMaxHours} skipped-soft max-hours, ${counts.hardMinHours ?? 0} hard min-hours, ${counts.skippedSoftMinHours ?? 0} skipped-soft min-hours, ${counts.hardGaps} hard gaps, ${counts.skippedSoftGaps} skipped-soft gaps, ${counts.hardPreferredStart} hard preferred-start, ${counts.skippedSoftPreferredStart} skipped-soft preferred-start`;
}

const emptyHoursGaps = {
  occupiedGroups: [] as OccupiedGroup[],
  maxHoursConstraints: [] as MaxHoursConstraint[],
  minHoursConstraints: [] as MinHoursConstraint[],
  gapConstraints: [] as GapConstraint[],
  preferredStartConstraints: [] as PreferredStartConstraint[],
};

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

function teacherTargets(project: Project, teacherId?: string): string[] {
  if (teacherId) return [teacherId];
  return project.teachers.map((t) => t.id);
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

function parseResourceSlotBucket(
  bucket: string,
): { kind: 'teacher' | 'students'; id: string; slot: number } | null {
  const hash = bucket.lastIndexOf('#');
  if (hash < 0) return null;
  const prefix = bucket.slice(0, hash);
  const slot = Number(bucket.slice(hash + 1));
  if (!Number.isInteger(slot)) return null;
  if (prefix.startsWith('teacher:')) {
    return { kind: 'teacher', id: prefix.slice('teacher:'.length), slot };
  }
  if (prefix.startsWith('students:')) {
    return { kind: 'students', id: prefix.slice('students:'.length), slot };
  }
  return null;
}

function countableHourIndexes(
  dayIndex: number,
  hours: number,
  breakSlots: Set<number>,
  unavailable?: Set<number>,
): number[] {
  const result: number[] = [];
  for (let hourIndex = 0; hourIndex < hours; hourIndex++) {
    const slot = slotIndex(dayIndex, hourIndex, hours);
    if (breakSlots.has(slot)) continue;
    if (unavailable?.has(slot)) continue;
    result.push(hourIndex);
  }
  return result;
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
      ...emptyHoursGaps,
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

  // Soft min-days: add soft penalties for same-day-ish pairs via individual late? skip for MVP feasibility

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

  const occupiedGroups: OccupiedGroup[] = [];
  const occupiedIndex = new Map<string, OccupiedGroup>();
  const ensureOccupied = (
    kind: 'teacher' | 'students',
    id: string,
    dayIndex: number,
    hourIndex: number,
    startKeys: string[],
  ): string => {
    const key = occupancyKey(kind, id, dayIndex, hourIndex);
    let group = occupiedIndex.get(key);
    if (!group) {
      group = { key, startKeys: [...startKeys] };
      occupiedIndex.set(key, group);
      occupiedGroups.push(group);
    } else {
      for (const startKey of startKeys) {
        if (!group.startKeys.includes(startKey)) group.startKeys.push(startKey);
      }
    }
    return key;
  };

  for (const [bucket, startKeys] of conflictBuckets) {
    const parsed = parseResourceSlotBucket(bucket);
    if (!parsed) continue;
    const dayIndex = dayOf(parsed.slot, hours);
    const hourIndex = hourOf(parsed.slot, hours);
    ensureOccupied(parsed.kind, parsed.id, dayIndex, hourIndex, startKeys);
  }

  const preferFeasibleFirst = options?.preferFeasibleFirst ?? false;
  const maxHoursConstraints: MaxHoursConstraint[] = [];
  const minHoursConstraints: MinHoursConstraint[] = [];
  const gapConstraints: GapConstraint[] = [];
  const preferredStartConstraints: PreferredStartConstraint[] = [];
  let hardMaxHours = 0;
  let skippedSoftMaxHours = 0;
  let hardMinHours = 0;
  let skippedSoftMinHours = 0;
  let hardGaps = 0;
  let skippedSoftGaps = 0;
  let hardPreferredStart = 0;
  let skippedSoftPreferredStart = 0;

  const shouldEncode = (weight: number): 'hard' | 'soft' | 'skip-soft' => {
    if (isHard(weight)) return 'hard';
    return preferFeasibleFirst ? 'skip-soft' : 'soft';
  };

  const occupiedKeysForDay = (
    kind: 'teacher' | 'students',
    id: string,
    dayIndex: number,
  ): string[] => {
    const keys: string[] = [];
    for (let hourIndex = 0; hourIndex < hours; hourIndex++) {
      const key = occupancyKey(kind, id, dayIndex, hourIndex);
      if (occupiedIndex.has(key)) keys.push(key);
    }
    return keys;
  };

  const gapDayOccupiedKeys = (
    kind: 'teacher' | 'students',
    id: string,
    dayIndex: number,
    unavailable?: Set<number>,
  ): string[] => {
    const hourIndexes = countableHourIndexes(
      dayIndex,
      hours,
      breakSlots,
      unavailable,
    );
    return hourIndexes.map((hourIndex) =>
      ensureOccupied(kind, id, dayIndex, hourIndex, []),
    );
  };

  for (const c of project.timeConstraints) {
    if (!c.active) continue;
    if (c.type === 'teacherMaxHoursDaily') {
      const mode = shouldEncode(c.weight);
      const targets = teacherTargets(project, c.teacherId);
      for (const teacherId of targets) {
        for (let dayIndex = 0; dayIndex < days; dayIndex++) {
          if (mode === 'skip-soft') {
            skippedSoftMaxHours += 1;
            continue;
          }
          maxHoursConstraints.push({
            occupiedKeys: occupiedKeysForDay('teacher', teacherId, dayIndex),
            maxHours: c.maxHours,
            weight: c.weight,
          });
          if (mode === 'hard') hardMaxHours += 1;
        }
      }
    }
    if (c.type === 'studentsMaxHoursDaily') {
      const mode = shouldEncode(c.weight);
      const targets = studentTargets(project, c.studentsSetId);
      for (const setId of targets) {
        for (let dayIndex = 0; dayIndex < days; dayIndex++) {
          if (mode === 'skip-soft') {
            skippedSoftMaxHours += 1;
            continue;
          }
          maxHoursConstraints.push({
            occupiedKeys: occupiedKeysForDay('students', setId, dayIndex),
            maxHours: c.maxHours,
            weight: c.weight,
          });
          if (mode === 'hard') hardMaxHours += 1;
        }
      }
    }
    if (c.type === 'teacherMinHoursDaily') {
      const mode = shouldEncode(c.weight);
      const targets = teacherTargets(project, c.teacherId);
      for (const teacherId of targets) {
        for (let dayIndex = 0; dayIndex < days; dayIndex++) {
          if (mode === 'skip-soft') {
            skippedSoftMinHours += 1;
            continue;
          }
          minHoursConstraints.push({
            occupiedKeys: occupiedKeysForDay('teacher', teacherId, dayIndex),
            minHours: c.minHours,
            allowEmptyDays: c.allowEmptyDays,
            weight: c.weight,
          });
          if (mode === 'hard') hardMinHours += 1;
        }
      }
    }
    if (c.type === 'studentsMinHoursDaily') {
      const mode = shouldEncode(c.weight);
      const targets = studentTargets(project, c.studentsSetId);
      for (const setId of targets) {
        for (let dayIndex = 0; dayIndex < days; dayIndex++) {
          if (mode === 'skip-soft') {
            skippedSoftMinHours += 1;
            continue;
          }
          minHoursConstraints.push({
            occupiedKeys: occupiedKeysForDay('students', setId, dayIndex),
            minHours: c.minHours,
            allowEmptyDays: c.allowEmptyDays,
            weight: c.weight,
          });
          if (mode === 'hard') hardMinHours += 1;
        }
      }
    }
    if (c.type === 'studentsMaxGapsPerDay') {
      const mode = shouldEncode(c.weight);
      const targets = studentTargets(project, c.studentsSetId);
      for (const setId of targets) {
        for (let dayIndex = 0; dayIndex < days; dayIndex++) {
          if (mode === 'skip-soft') {
            skippedSoftGaps += 1;
            continue;
          }
          gapConstraints.push({
            days: [
              {
                occupiedKeys: gapDayOccupiedKeys(
                  'students',
                  setId,
                  dayIndex,
                  studentsUnavailable.get(setId),
                ),
              },
            ],
            maxGaps: c.maxGaps,
            weight: c.weight,
          });
          if (mode === 'hard') hardGaps += 1;
        }
      }
    }
    if (c.type === 'teacherMaxGapsPerWeek') {
      const mode = shouldEncode(c.weight);
      const targets = teacherTargets(project, c.teacherId);
      for (const teacherId of targets) {
        if (mode === 'skip-soft') {
          skippedSoftGaps += 1;
          continue;
        }
        const weekDays = [];
        for (let dayIndex = 0; dayIndex < days; dayIndex++) {
          weekDays.push({
            occupiedKeys: gapDayOccupiedKeys(
              'teacher',
              teacherId,
              dayIndex,
              teacherUnavailable.get(teacherId),
            ),
          });
        }
        gapConstraints.push({
          days: weekDays,
          maxGaps: c.maxGaps,
          weight: c.weight,
        });
        if (mode === 'hard') hardGaps += 1;
      }
    }
    if (c.type === 'studentsPreferredStartingHour') {
      const encodeKind = shouldEncode(c.weight);
      const chosenHourIndex = hourIdToIndex.get(c.hourId);
      if (chosenHourIndex == null) {
        warnings.push(
          `studentsPreferredStartingHour: unknown hour ${c.hourId}`,
        );
        continue;
      }
      const targets = studentTargets(project, c.studentsSetId);
      for (const setId of targets) {
        for (let dayIndex = 0; dayIndex < days; dayIndex++) {
          if (encodeKind === 'skip-soft') {
            skippedSoftPreferredStart += 1;
            continue;
          }
          const hourIndexes = countableHourIndexes(
            dayIndex,
            hours,
            breakSlots,
            studentsUnavailable.get(setId),
          );
          const occupiedKeys = hourIndexes.map((hourIndex) =>
            ensureOccupied('students', setId, dayIndex, hourIndex, []),
          );
          const chosenCountable = hourIndexes.includes(chosenHourIndex);
          if (!chosenCountable) {
            warnings.push(
              `studentsPreferredStartingHour: hour ${c.hourId} is not countable for ${setId} day ${dayIndex}`,
            );
          }
          const keyAt = (hourIndex: number) =>
            occupancyKey('students', setId, dayIndex, hourIndex);
          preferredStartConstraints.push({
            occupiedKeys,
            chosenKey: chosenCountable ? keyAt(chosenHourIndex) : undefined,
            beforeKeys: hourIndexes
              .filter((h) => h < chosenHourIndex)
              .map(keyAt),
            atOrBeforeKeys: hourIndexes
              .filter((h) => h <= chosenHourIndex)
              .map(keyAt),
            mode: c.mode,
            weight: c.weight,
          });
          if (encodeKind === 'hard') hardPreferredStart += 1;
        }
      }
    }
  }

  warnings.push(
    hoursGapsLogLine({
      hardMaxHours,
      skippedSoftMaxHours,
      hardMinHours,
      skippedSoftMinHours,
      hardGaps,
      skippedSoftGaps,
      hardPreferredStart,
      skippedSoftPreferredStart,
    }),
  );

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
    occupiedGroups,
    maxHoursConstraints,
    minHoursConstraints,
    gapConstraints,
    preferredStartConstraints,
    softPenalties: options?.preferFeasibleFirst ? [] : softPenalties,
    skippedActivityIds,
    warnings,
  };
}
