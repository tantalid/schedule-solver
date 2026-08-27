import {
  activityIdsForRef,
  activityRefFromIds,
  activityRefOptions,
  activityRefValue,
  parseActivityRef,
} from './constraintCrud';
import {
  CONSTRAINT_TYPE_BY_ID,
  type ConstraintBucket,
  type ConstraintType,
} from './constraintMeta';
import type {
  PreferredStartMode,
  Project,
  SpaceConstraint,
  TimeConstraint,
  TimeSlotRef,
} from './types';

export type AnyConstraint = TimeConstraint | SpaceConstraint;

export interface ConstraintListItem {
  key: string;
  bucket: ConstraintBucket;
  index: number;
  constraint: AnyConstraint;
}

export interface ConstraintFormInput {
  type: ConstraintType;
  weight: number;
  active: boolean;
  teacherIds: string[];
  classIds: string[];
  subjectIds: string[];
  roomIds: string[];
  /** Activity dropdown values (`group:…` / `activity:…`). */
  activityRefs: string[];
  dayIds: string[];
  hourIds: string[];
  value: number;
  startMode?: PreferredStartMode;
  allowEmptyDays?: boolean;
  /**
   * When set (edit of slot constraints), used instead of day×hour cartesian
   * until the user changes days/hours.
   */
  slotsOverride?: TimeSlotRef[];
}

function emptyFormFields(): Omit<ConstraintFormInput, 'type'> {
  return {
    weight: 100,
    active: true,
    teacherIds: [],
    classIds: [],
    subjectIds: [],
    roomIds: [],
    activityRefs: [],
    dayIds: [],
    hourIds: [],
    value: 1,
    startMode: 'exactly',
    allowEmptyDays: false,
  };
}

function uniqueIds(ids: string[]): string[] {
  return [...new Set(ids.filter(Boolean))];
}

function slotsToDayHour(slots: TimeSlotRef[]): {
  dayIds: string[];
  hourIds: string[];
} {
  return {
    dayIds: uniqueIds(slots.map((s) => s.dayId)),
    hourIds: uniqueIds(slots.map((s) => s.hourId)),
  };
}

/** Prefill add/edit form from an existing constraint. */
export function constraintToFormInput(
  project: Project,
  c: AnyConstraint,
): ConstraintFormInput {
  const base = {
    ...emptyFormFields(),
    type: c.type,
    weight: c.weight,
    active: c.active,
  };

  switch (c.type) {
    case 'basicCompulsoryTime':
    case 'basicCompulsorySpace':
      return base;
    case 'breakTimes': {
      const { dayIds, hourIds } = slotsToDayHour(c.slots);
      return { ...base, dayIds, hourIds, slotsOverride: [...c.slots] };
    }
    case 'teacherNotAvailable': {
      const { dayIds, hourIds } = slotsToDayHour(c.slots);
      return {
        ...base,
        teacherIds: [c.teacherId],
        dayIds,
        hourIds,
        slotsOverride: [...c.slots],
      };
    }
    case 'studentsNotAvailable': {
      const { dayIds, hourIds } = slotsToDayHour(c.slots);
      return {
        ...base,
        classIds: [c.studentsSetId],
        dayIds,
        hourIds,
        slotsOverride: [...c.slots],
      };
    }
    case 'roomNotAvailable': {
      const { dayIds, hourIds } = slotsToDayHour(c.slots);
      return {
        ...base,
        roomIds: [c.roomId],
        dayIds,
        hourIds,
        slotsOverride: [...c.slots],
      };
    }
    case 'teacherMaxHoursDaily':
      return {
        ...base,
        teacherIds: c.teacherId ? [c.teacherId] : [],
        value: c.maxHours,
      };
    case 'studentsMaxHoursDaily':
      return {
        ...base,
        classIds: c.studentsSetId ? [c.studentsSetId] : [],
        value: c.maxHours,
      };
    case 'teacherMinHoursDaily':
      return {
        ...base,
        teacherIds: c.teacherId ? [c.teacherId] : [],
        value: c.minHours,
        allowEmptyDays: c.allowEmptyDays,
      };
    case 'studentsMinHoursDaily':
      return {
        ...base,
        classIds: c.studentsSetId ? [c.studentsSetId] : [],
        value: c.minHours,
        allowEmptyDays: c.allowEmptyDays,
      };
    case 'teacherMaxGapsPerWeek':
      return {
        ...base,
        teacherIds: c.teacherId ? [c.teacherId] : [],
        value: c.maxGaps,
      };
    case 'studentsMaxGapsPerDay':
      return {
        ...base,
        classIds: c.studentsSetId ? [c.studentsSetId] : [],
        value: c.maxGaps,
      };
    case 'minDaysBetweenActivities':
      return {
        ...base,
        activityRefs: [activityRefFromIds(project, c.activityIds)].filter(
          Boolean,
        ),
        value: c.minDays,
      };
    case 'activityPreferredStartingTime':
      return {
        ...base,
        activityRefs: [activityRefValue('activity', c.activityId)],
        dayIds: [c.dayId],
        hourIds: [c.hourId],
      };
    case 'studentsPreferredStartingHour':
      return {
        ...base,
        classIds: c.studentsSetId ? [c.studentsSetId] : [],
        hourIds: [c.hourId],
        startMode: c.mode,
      };
    case 'subjectPreferredRoom':
      return {
        ...base,
        subjectIds: [c.subjectId],
        roomIds: [c.roomId],
      };
    case 'subjectPreferredRooms':
      return {
        ...base,
        subjectIds: [c.subjectId],
        roomIds: [...c.roomIds],
      };
    case 'activityPreferredRoom':
      return {
        ...base,
        activityRefs: [activityRefValue('activity', c.activityId)],
        roomIds: [c.roomId],
      };
    case 'activityPreferredRooms':
      return {
        ...base,
        activityRefs: [activityRefValue('activity', c.activityId)],
        roomIds: [...c.roomIds],
      };
  }
}

/**
 * Constraints that share this key are edited together (merged into one form).
 * Same type + weight (+ active, value / preferred slot when relevant).
 */
export function editGroupKey(c: AnyConstraint): string {
  const base = `${c.type}|w:${c.weight}|a:${c.active ? 1 : 0}`;
  switch (c.type) {
    case 'basicCompulsoryTime':
    case 'basicCompulsorySpace':
    case 'breakTimes':
    case 'teacherNotAvailable':
    case 'studentsNotAvailable':
    case 'roomNotAvailable':
    case 'subjectPreferredRoom':
    case 'activityPreferredRoom':
      return base;
    case 'teacherMaxHoursDaily':
    case 'studentsMaxHoursDaily':
      return `${base}|v:${c.maxHours}`;
    case 'teacherMinHoursDaily':
    case 'studentsMinHoursDaily':
      return `${base}|v:${c.minHours}|e:${c.allowEmptyDays ? 1 : 0}`;
    case 'teacherMaxGapsPerWeek':
    case 'studentsMaxGapsPerDay':
      return `${base}|v:${c.maxGaps}`;
    case 'minDaysBetweenActivities':
      // Same type + weight: merge all activity refs (user edit UX).
      return base;
    case 'activityPreferredStartingTime':
      return `${base}|slot:${c.dayId}:${c.hourId}`;
    case 'studentsPreferredStartingHour':
      return `${base}|h:${c.hourId}|m:${c.mode}`;
    case 'subjectPreferredRooms':
      return `${base}|sub:${c.subjectId}`;
    case 'activityPreferredRooms':
      return `${base}|act:${c.activityId}`;
  }
}

function uniqueSlots(slots: TimeSlotRef[]): TimeSlotRef[] {
  const seen = new Set<string>();
  const out: TimeSlotRef[] = [];
  for (const s of slots) {
    const k = `${s.dayId}|${s.hourId}`;
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(s);
  }
  return out;
}

/** All list items that should be edited together with `focus`. */
export function findEditGroupItems(
  project: Project,
  focus: ConstraintListItem,
): ConstraintListItem[] {
  const key = editGroupKey(focus.constraint);
  return listConstraintItems(project).filter(
    (item) => editGroupKey(item.constraint) === key,
  );
}

/** Merge sibling constraints of the same edit group into one form. */
export function mergeConstraintsToFormInput(
  project: Project,
  constraints: AnyConstraint[],
): ConstraintFormInput {
  if (constraints.length === 0) {
    throw new Error('mergeConstraintsToFormInput: empty list');
  }
  if (constraints.length === 1) {
    return constraintToFormInput(project, constraints[0]!);
  }

  const forms = constraints.map((c) => constraintToFormInput(project, c));
  const head = forms[0]!;
  const slots = uniqueSlots(forms.flatMap((f) => f.slotsOverride ?? []));
  const dayIds = uniqueIds([
    ...forms.flatMap((f) => f.dayIds),
    ...slots.map((s) => s.dayId),
  ]);
  const hourIds = uniqueIds([
    ...forms.flatMap((f) => f.hourIds),
    ...slots.map((s) => s.hourId),
  ]);

  return {
    ...head,
    teacherIds: uniqueIds(forms.flatMap((f) => f.teacherIds)),
    classIds: uniqueIds(forms.flatMap((f) => f.classIds)),
    subjectIds: uniqueIds(forms.flatMap((f) => f.subjectIds)),
    roomIds: uniqueIds(forms.flatMap((f) => f.roomIds)),
    activityRefs: uniqueIds(forms.flatMap((f) => f.activityRefs)),
    dayIds,
    hourIds,
    slotsOverride: slots.length > 0 ? slots : undefined,
  };
}

function clampWeight(n: number, alwaysHard?: boolean): number {
  if (alwaysHard) return 100;
  if (!Number.isFinite(n)) return 100;
  return Math.max(0, Math.min(100, Math.round(n)));
}

function cartesianSlots(dayIds: string[], hourIds: string[]): TimeSlotRef[] {
  const slots: TimeSlotRef[] = [];
  for (const dayId of dayIds) {
    for (const hourId of hourIds) {
      slots.push({ dayId, hourId });
    }
  }
  return slots;
}

function resolveSlots(input: ConstraintFormInput): TimeSlotRef[] {
  if (input.slotsOverride && input.slotsOverride.length > 0) {
    return input.slotsOverride;
  }
  return cartesianSlots(input.dayIds, input.hourIds);
}

function expandOrAll(ids: string[]): Array<string | undefined> {
  return ids.length === 0 ? [undefined] : ids;
}

/** Build one or many constraints from the add-form (supports bulk). */
export function buildConstraintsFromForm(
  project: Project,
  input: ConstraintFormInput,
): { time: TimeConstraint[]; space: SpaceConstraint[]; error?: string } {
  const meta = CONSTRAINT_TYPE_BY_ID.get(input.type);
  if (!meta) return { time: [], space: [], error: 'unknownType' };

  const weight = clampWeight(input.weight, meta.alwaysHard);
  const { active } = input;
  const time: TimeConstraint[] = [];
  const space: SpaceConstraint[] = [];
  const pushTime = (c: TimeConstraint) => time.push(c);
  const pushSpace = (c: SpaceConstraint) => space.push(c);

  const slots = resolveSlots(input);
  const needsSlots = meta.fields.includes('day') && meta.fields.includes('hour');
  if (needsSlots && slots.length === 0) {
    return { time: [], space: [], error: 'slotsRequired' };
  }

  switch (input.type) {
    case 'basicCompulsoryTime':
      pushTime({ type: input.type, weight, active });
      break;
    case 'basicCompulsorySpace':
      pushSpace({ type: input.type, weight, active });
      break;
    case 'breakTimes':
      pushTime({ type: input.type, weight, active, slots });
      break;
    case 'teacherNotAvailable': {
      if (input.teacherIds.length === 0) {
        return { time: [], space: [], error: 'teacherRequired' };
      }
      for (const teacherId of input.teacherIds) {
        pushTime({
          type: input.type,
          weight,
          active,
          teacherId,
          slots,
        });
      }
      break;
    }
    case 'studentsNotAvailable': {
      if (input.classIds.length === 0) {
        return { time: [], space: [], error: 'classRequired' };
      }
      for (const studentsSetId of input.classIds) {
        pushTime({
          type: input.type,
          weight,
          active,
          studentsSetId,
          slots,
        });
      }
      break;
    }
    case 'roomNotAvailable': {
      if (input.roomIds.length === 0) {
        return { time: [], space: [], error: 'roomRequired' };
      }
      for (const roomId of input.roomIds) {
        pushSpace({ type: input.type, weight, active, roomId, slots });
      }
      break;
    }
    case 'teacherMaxHoursDaily': {
      for (const teacherId of expandOrAll(input.teacherIds)) {
        pushTime({
          type: input.type,
          weight,
          active,
          teacherId,
          maxHours: input.value,
        });
      }
      break;
    }
    case 'studentsMaxHoursDaily': {
      for (const studentsSetId of expandOrAll(input.classIds)) {
        pushTime({
          type: input.type,
          weight,
          active,
          studentsSetId,
          maxHours: input.value,
        });
      }
      break;
    }
    case 'teacherMinHoursDaily': {
      for (const teacherId of expandOrAll(input.teacherIds)) {
        pushTime({
          type: input.type,
          weight,
          active,
          teacherId,
          minHours: input.value,
          allowEmptyDays: input.allowEmptyDays ?? false,
        });
      }
      break;
    }
    case 'studentsMinHoursDaily': {
      for (const studentsSetId of expandOrAll(input.classIds)) {
        pushTime({
          type: input.type,
          weight,
          active,
          studentsSetId,
          minHours: input.value,
          allowEmptyDays: input.allowEmptyDays ?? false,
        });
      }
      break;
    }
    case 'teacherMaxGapsPerWeek': {
      for (const teacherId of expandOrAll(input.teacherIds)) {
        pushTime({
          type: input.type,
          weight,
          active,
          teacherId,
          maxGaps: input.value,
        });
      }
      break;
    }
    case 'studentsMaxGapsPerDay': {
      for (const studentsSetId of expandOrAll(input.classIds)) {
        pushTime({
          type: input.type,
          weight,
          active,
          studentsSetId,
          maxGaps: input.value,
        });
      }
      break;
    }
    case 'minDaysBetweenActivities': {
      if (input.activityRefs.length === 0) {
        return { time: [], space: [], error: 'activityRequired' };
      }
      for (const ref of input.activityRefs) {
        const activityIds = activityIdsForRef(project, ref);
        if (activityIds.length === 0) continue;
        pushTime({
          type: input.type,
          weight,
          active,
          activityIds,
          minDays: input.value,
          consecutiveIfSameDay: true,
        });
      }
      if (time.length === 0) {
        return { time: [], space: [], error: 'activityRequired' };
      }
      break;
    }
    case 'studentsPreferredStartingHour': {
      const hourId = input.hourIds[0];
      if (!hourId || input.hourIds.length !== 1) {
        return { time: [], space: [], error: 'hourRequired' };
      }
      const startMode = input.startMode ?? 'exactly';
      for (const studentsSetId of expandOrAll(input.classIds)) {
        pushTime({
          type: input.type,
          weight,
          active,
          studentsSetId,
          hourId,
          mode: startMode,
        });
      }
      break;
    }
    case 'activityPreferredStartingTime': {
      if (input.activityRefs.length === 0 || slots.length === 0) {
        return { time: [], space: [], error: 'activitySlotRequired' };
      }
      for (const ref of input.activityRefs) {
        const ids = activityIdsForRef(project, ref);
        const activityId = ids[0];
        if (!activityId) continue;
        for (const slot of slots) {
          pushTime({
            type: input.type,
            weight,
            active,
            activityId,
            dayId: slot.dayId,
            hourId: slot.hourId,
          });
        }
      }
      if (time.length === 0) {
        return { time: [], space: [], error: 'activityRequired' };
      }
      break;
    }
    case 'subjectPreferredRoom': {
      if (input.subjectIds.length === 0 || input.roomIds.length === 0) {
        return { time: [], space: [], error: 'subjectRoomRequired' };
      }
      for (const subjectId of input.subjectIds) {
        for (const roomId of input.roomIds) {
          pushSpace({
            type: input.type,
            weight,
            active,
            subjectId,
            roomId,
          });
        }
      }
      break;
    }
    case 'subjectPreferredRooms': {
      if (input.subjectIds.length === 0 || input.roomIds.length === 0) {
        return { time: [], space: [], error: 'subjectRoomRequired' };
      }
      for (const subjectId of input.subjectIds) {
        pushSpace({
          type: input.type,
          weight,
          active,
          subjectId,
          roomIds: [...input.roomIds],
        });
      }
      break;
    }
    case 'activityPreferredRoom': {
      if (input.activityRefs.length === 0 || input.roomIds.length === 0) {
        return { time: [], space: [], error: 'activityRoomRequired' };
      }
      for (const ref of input.activityRefs) {
        const activityId = activityIdsForRef(project, ref)[0];
        if (!activityId) continue;
        for (const roomId of input.roomIds) {
          pushSpace({
            type: input.type,
            weight,
            active,
            activityId,
            roomId,
          });
        }
      }
      if (space.length === 0) {
        return { time: [], space: [], error: 'activityRequired' };
      }
      break;
    }
    case 'activityPreferredRooms': {
      if (input.activityRefs.length === 0 || input.roomIds.length === 0) {
        return { time: [], space: [], error: 'activityRoomRequired' };
      }
      for (const ref of input.activityRefs) {
        const activityId = activityIdsForRef(project, ref)[0];
        if (!activityId) continue;
        pushSpace({
          type: input.type,
          weight,
          active,
          activityId,
          roomIds: [...input.roomIds],
        });
      }
      if (space.length === 0) {
        return { time: [], space: [], error: 'activityRequired' };
      }
      break;
    }
  }

  return { time, space };
}

export function appendConstraints(
  project: Project,
  built: { time: TimeConstraint[]; space: SpaceConstraint[] },
): Project {
  return {
    ...project,
    timeConstraints: [...project.timeConstraints, ...built.time],
    spaceConstraints: [...project.spaceConstraints, ...built.space],
  };
}

/**
 * Replace one list row with the rebuilt constraint(s).
 * Extra entities in the form become additional rows inserted at the same index.
 * If the type moves to the other bucket, leftovers are appended there.
 */
export function replaceConstraintItem(
  project: Project,
  item: ConstraintListItem,
  built: { time: TimeConstraint[]; space: SpaceConstraint[] },
): Project {
  return replaceConstraintGroup(project, [item], built);
}

/**
 * Remove an edit group and insert rebuilt constraints at the group's
 * earliest index (per bucket).
 */
export function replaceConstraintGroup(
  project: Project,
  group: ConstraintListItem[],
  built: { time: TimeConstraint[]; space: SpaceConstraint[] },
): Project {
  if (group.length === 0) return project;

  const timeDrop = new Set(
    group.filter((g) => g.bucket === 'time').map((g) => g.index),
  );
  const spaceDrop = new Set(
    group.filter((g) => g.bucket === 'space').map((g) => g.index),
  );

  const insertIndex = (drop: Set<number>, length: number): number => {
    if (drop.size === 0) return length;
    const min = Math.min(...drop);
    let at = 0;
    for (let i = 0; i < min; i++) {
      if (!drop.has(i)) at++;
    }
    return at;
  };

  const timeRemaining = project.timeConstraints.filter((_, i) => !timeDrop.has(i));
  const timeConstraints = [...timeRemaining];
  timeConstraints.splice(
    insertIndex(timeDrop, timeRemaining.length),
    0,
    ...built.time,
  );

  const spaceRemaining = project.spaceConstraints.filter(
    (_, i) => !spaceDrop.has(i),
  );
  const spaceConstraints = [...spaceRemaining];
  spaceConstraints.splice(
    insertIndex(spaceDrop, spaceRemaining.length),
    0,
    ...built.space,
  );

  return { ...project, timeConstraints, spaceConstraints };
}

export function listConstraintItems(project: Project): ConstraintListItem[] {
  return [
    ...project.timeConstraints.map((constraint, index) => ({
      key: `time:${index}`,
      bucket: 'time' as const,
      index,
      constraint,
    })),
    ...project.spaceConstraints.map((constraint, index) => ({
      key: `space:${index}`,
      bucket: 'space' as const,
      index,
      constraint,
    })),
  ];
}

export function removeConstraintItems(
  project: Project,
  keys: Set<string>,
): Project {
  const dropTime = new Set<number>();
  const dropSpace = new Set<number>();
  for (const key of keys) {
    const [bucket, raw] = key.split(':');
    const index = Number(raw);
    if (!Number.isFinite(index)) continue;
    if (bucket === 'time') dropTime.add(index);
    if (bucket === 'space') dropSpace.add(index);
  }
  return {
    ...project,
    timeConstraints: project.timeConstraints.filter((_, i) => !dropTime.has(i)),
    spaceConstraints: project.spaceConstraints.filter(
      (_, i) => !dropSpace.has(i),
    ),
  };
}

export function updateConstraintItem(
  project: Project,
  item: ConstraintListItem,
  patch: Partial<Pick<AnyConstraint, 'weight' | 'active'>>,
): Project {
  if (item.bucket === 'time') {
    const timeConstraints = project.timeConstraints.map((c, i) =>
      i === item.index ? ({ ...c, ...patch } as TimeConstraint) : c,
    );
    return { ...project, timeConstraints };
  }
  const spaceConstraints = project.spaceConstraints.map((c, i) =>
    i === item.index ? ({ ...c, ...patch } as SpaceConstraint) : c,
  );
  return { ...project, spaceConstraints };
}

function nameById(
  list: Array<{ id: string; name: string }>,
  id: string | undefined,
): string {
  if (!id) return '';
  return list.find((x) => x.id === id)?.name ?? id;
}

function className(project: Project, id: string | undefined): string {
  if (!id) return '';
  for (const y of project.students) {
    if (y.id === id) return y.name;
    for (const g of y.groups) {
      if (g.id === id) return g.name;
      for (const sg of g.subgroups) {
        if (sg.id === id) return sg.name;
      }
    }
  }
  return id;
}

function activityLabel(project: Project, activityId: string): string {
  const a = project.activities.find((x) => x.id === activityId);
  if (!a) return activityId;
  const sub = nameById(project.subjects, a.subjectId);
  const teacher = nameById(project.teachers, a.teacherIds[0]);
  const cls = className(project, a.studentSetIds[0]);
  return [sub, teacher, cls].filter(Boolean).join(' / ');
}

function slotLabel(project: Project, slot: TimeSlotRef): string {
  const day = nameById(project.days, slot.dayId);
  const hour = nameById(project.hours, slot.hourId);
  return `${day} ${hour}`.trim();
}

/** Compact human-readable details for the constraints list. */
export function summarizeConstraint(
  project: Project,
  c: AnyConstraint,
  allLabel: string,
): string {
  const parts: string[] = [];

  switch (c.type) {
    case 'basicCompulsoryTime':
    case 'basicCompulsorySpace':
      break;
    case 'breakTimes':
      parts.push(c.slots.map((s) => slotLabel(project, s)).join(', '));
      break;
    case 'teacherNotAvailable':
      parts.push(nameById(project.teachers, c.teacherId));
      parts.push(c.slots.map((s) => slotLabel(project, s)).join(', '));
      break;
    case 'studentsNotAvailable':
      parts.push(className(project, c.studentsSetId));
      parts.push(c.slots.map((s) => slotLabel(project, s)).join(', '));
      break;
    case 'roomNotAvailable':
      parts.push(nameById(project.rooms, c.roomId));
      parts.push(c.slots.map((s) => slotLabel(project, s)).join(', '));
      break;
    case 'teacherMaxHoursDaily':
      parts.push(
        c.teacherId ? nameById(project.teachers, c.teacherId) : allLabel,
      );
      parts.push(String(c.maxHours));
      break;
    case 'studentsMaxHoursDaily':
      parts.push(
        c.studentsSetId ? className(project, c.studentsSetId) : allLabel,
      );
      parts.push(String(c.maxHours));
      break;
    case 'teacherMinHoursDaily':
      parts.push(
        c.teacherId ? nameById(project.teachers, c.teacherId) : allLabel,
      );
      parts.push(String(c.minHours));
      if (c.allowEmptyDays) parts.push('empty');
      break;
    case 'studentsMinHoursDaily':
      parts.push(
        c.studentsSetId ? className(project, c.studentsSetId) : allLabel,
      );
      parts.push(String(c.minHours));
      if (c.allowEmptyDays) parts.push('empty');
      break;
    case 'teacherMaxGapsPerWeek':
      parts.push(
        c.teacherId ? nameById(project.teachers, c.teacherId) : allLabel,
      );
      parts.push(String(c.maxGaps));
      break;
    case 'studentsMaxGapsPerDay':
      parts.push(
        c.studentsSetId ? className(project, c.studentsSetId) : allLabel,
      );
      parts.push(String(c.maxGaps));
      break;
    case 'minDaysBetweenActivities': {
      const labels = c.activityIds.map((id) => activityLabel(project, id));
      parts.push(labels.join('; '));
      parts.push(String(c.minDays));
      break;
    }
    case 'activityPreferredStartingTime':
      parts.push(activityLabel(project, c.activityId));
      parts.push(slotLabel(project, { dayId: c.dayId, hourId: c.hourId }));
      break;
    case 'studentsPreferredStartingHour':
      parts.push(
        c.studentsSetId ? className(project, c.studentsSetId) : allLabel,
      );
      parts.push(nameById(project.hours, c.hourId));
      parts.push(c.mode);
      break;
    case 'subjectPreferredRoom':
      parts.push(nameById(project.subjects, c.subjectId));
      parts.push(nameById(project.rooms, c.roomId));
      break;
    case 'subjectPreferredRooms':
      parts.push(nameById(project.subjects, c.subjectId));
      parts.push(
        c.roomIds.map((id) => nameById(project.rooms, id)).join(', '),
      );
      break;
    case 'activityPreferredRoom':
      parts.push(activityLabel(project, c.activityId));
      parts.push(nameById(project.rooms, c.roomId));
      break;
    case 'activityPreferredRooms':
      parts.push(activityLabel(project, c.activityId));
      parts.push(
        c.roomIds.map((id) => nameById(project.rooms, id)).join(', '),
      );
      break;
  }

  return parts.filter(Boolean).join(' · ');
}

export function searchBlobForConstraint(
  project: Project,
  item: ConstraintListItem,
  typeLabel: string,
  allLabel: string,
): string {
  return [
    typeLabel,
    item.constraint.type,
    summarizeConstraint(project, item.constraint, allLabel),
    String(item.constraint.weight),
    item.constraint.active ? 'yes' : 'no',
  ]
    .join(' ')
    .toLowerCase();
}

/** Prefill helpers for activity options reuse. */
export { activityRefOptions, activityRefValue, parseActivityRef };
