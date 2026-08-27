import {
  CONSTRAINT_TYPE_BY_ID,
  isConstraintType,
  type ConstraintType,
} from './constraintMeta';
import type {
  PreferredStartMode,
  Project,
  SpaceConstraint,
  TimeConstraint,
  TimeSlotRef,
} from './types';
import { PREFERRED_START_MODES } from './types';

/** Unified editor row (one spreadsheet line). */
export interface ConstraintGridRow {
  type: string;
  weight: string;
  active: string;
  teacherId: string;
  classId: string;
  subjectId: string;
  roomId: string;
  activityId: string;
  dayId: string;
  hourId: string;
  value: string;
  allowEmptyDays: string;
}

export const CONSTRAINT_GRID_HEADERS = [
  'type',
  'weight',
  'active',
  'teacherId',
  'classId',
  'subjectId',
  'roomId',
  'activityId',
  'dayId',
  'hourId',
  'value',
  'allowEmptyDays',
] as const;

const EMPTY_ROW: ConstraintGridRow = {
  type: '',
  weight: '100',
  active: 'yes',
  teacherId: '',
  classId: '',
  subjectId: '',
  roomId: '',
  activityId: '',
  dayId: '',
  hourId: '',
  value: '',
  allowEmptyDays: '',
};

function formatBool(v: boolean): string {
  return v ? 'yes' : 'no';
}

function parseBool(v: string, fallback = true): boolean {
  const s = v.trim().toLowerCase();
  if (!s) return fallback;
  return s === 'yes' || s === 'true' || s === '1' || s === 'так';
}

function parseWeight(raw: string, alwaysHard?: boolean): number {
  if (alwaysHard) return 100;
  const n = Number(raw);
  if (!Number.isFinite(n)) return 100;
  return Math.max(0, Math.min(100, Math.round(n)));
}

function parsePositiveInt(raw: string, fallback: number): number {
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 0) return fallback;
  return Math.floor(n);
}

function parseStartMode(raw: string): PreferredStartMode {
  const s = raw.trim();
  if ((PREFERRED_START_MODES as readonly string[]).includes(s)) {
    return s as PreferredStartMode;
  }
  return 'exactly';
}

function baseRow(
  type: ConstraintType,
  weight: number,
  active: boolean,
): ConstraintGridRow {
  return {
    ...EMPTY_ROW,
    type,
    weight: String(weight),
    active: formatBool(active),
  };
}

function slotRows(
  type: ConstraintType,
  weight: number,
  active: boolean,
  slots: TimeSlotRef[],
  extra: Partial<ConstraintGridRow> = {},
): ConstraintGridRow[] {
  if (slots.length === 0) {
    return [{ ...baseRow(type, weight, active), ...extra }];
  }
  return slots.map((s) => ({
    ...baseRow(type, weight, active),
    ...extra,
    dayId: s.dayId,
    hourId: s.hourId,
  }));
}

function preferredRoomRows(
  type: 'subjectPreferredRooms' | 'activityPreferredRooms',
  weight: number,
  active: boolean,
  roomIds: string[],
  extra: Partial<ConstraintGridRow>,
): ConstraintGridRow[] {
  if (roomIds.length === 0) {
    return [{ ...baseRow(type, weight, active), ...extra }];
  }
  return roomIds.map((roomId) => ({
    ...baseRow(type, weight, active),
    ...extra,
    roomId,
  }));
}

/** Activity dropdown value: group:<id> or activity:<id>. */
export function activityRefValue(
  kind: 'group' | 'activity',
  id: string,
): string {
  return `${kind}:${id}`;
}

export function parseActivityRef(
  raw: string,
): { kind: 'group' | 'activity'; id: string } | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('group:')) {
    return { kind: 'group', id: trimmed.slice(6) };
  }
  if (trimmed.startsWith('activity:')) {
    return { kind: 'activity', id: trimmed.slice(9) };
  }
  // Legacy / paste: treat as activity id
  return { kind: 'activity', id: trimmed };
}

export function activityIdsForRef(project: Project, raw: string): string[] {
  const ref = parseActivityRef(raw);
  if (!ref) return [];
  if (ref.kind === 'group') {
    return project.activities
      .filter((a) => a.activityGroupId === ref.id)
      .map((a) => a.id);
  }
  return project.activities.some((a) => a.id === ref.id) ? [ref.id] : [];
}

export function activityRefFromIds(project: Project, activityIds: string[]): string {
  if (activityIds.length === 0) return '';
  const activities = activityIds
    .map((id) => project.activities.find((a) => a.id === id))
    .filter(Boolean);
  const groupId = activities[0]?.activityGroupId;
  if (
    groupId &&
    activities.every((a) => a!.activityGroupId === groupId) &&
    project.activities.filter((a) => a.activityGroupId === groupId).length ===
      activities.length
  ) {
    return activityRefValue('group', groupId);
  }
  return activityRefValue('activity', activityIds[0]!);
}

export function constraintsToGridRows(project: Project): ConstraintGridRow[] {
  const rows: ConstraintGridRow[] = [];

  for (const c of project.timeConstraints) {
    switch (c.type) {
      case 'basicCompulsoryTime':
        rows.push(baseRow(c.type, c.weight, c.active));
        break;
      case 'breakTimes':
        rows.push(...slotRows(c.type, c.weight, c.active, c.slots));
        break;
      case 'teacherNotAvailable':
        rows.push(
          ...slotRows(c.type, c.weight, c.active, c.slots, {
            teacherId: c.teacherId,
          }),
        );
        break;
      case 'studentsNotAvailable':
        rows.push(
          ...slotRows(c.type, c.weight, c.active, c.slots, {
            classId: c.studentsSetId,
          }),
        );
        break;
      case 'teacherMaxHoursDaily':
        rows.push({
          ...baseRow(c.type, c.weight, c.active),
          teacherId: c.teacherId ?? '',
          value: String(c.maxHours),
        });
        break;
      case 'studentsMaxHoursDaily':
        rows.push({
          ...baseRow(c.type, c.weight, c.active),
          classId: c.studentsSetId ?? '',
          value: String(c.maxHours),
        });
        break;
      case 'teacherMinHoursDaily':
        rows.push({
          ...baseRow(c.type, c.weight, c.active),
          teacherId: c.teacherId ?? '',
          value: String(c.minHours),
          allowEmptyDays: formatBool(c.allowEmptyDays),
        });
        break;
      case 'studentsMinHoursDaily':
        rows.push({
          ...baseRow(c.type, c.weight, c.active),
          classId: c.studentsSetId ?? '',
          value: String(c.minHours),
          allowEmptyDays: formatBool(c.allowEmptyDays),
        });
        break;
      case 'teacherMaxGapsPerWeek':
        rows.push({
          ...baseRow(c.type, c.weight, c.active),
          teacherId: c.teacherId ?? '',
          value: String(c.maxGaps),
        });
        break;
      case 'studentsMaxGapsPerDay':
        rows.push({
          ...baseRow(c.type, c.weight, c.active),
          classId: c.studentsSetId ?? '',
          value: String(c.maxGaps),
        });
        break;
      case 'minDaysBetweenActivities':
        rows.push({
          ...baseRow(c.type, c.weight, c.active),
          activityId: activityRefFromIds(project, c.activityIds),
          value: String(c.minDays),
        });
        break;
      case 'activityPreferredStartingTime':
        rows.push({
          ...baseRow(c.type, c.weight, c.active),
          activityId: activityRefValue('activity', c.activityId),
          dayId: c.dayId,
          hourId: c.hourId,
        });
        break;
      case 'studentsPreferredStartingHour':
        rows.push({
          ...baseRow(c.type, c.weight, c.active),
          classId: c.studentsSetId ?? '',
          hourId: c.hourId,
          value: c.mode,
        });
        break;
    }
  }

  for (const c of project.spaceConstraints) {
    switch (c.type) {
      case 'basicCompulsorySpace':
        rows.push(baseRow(c.type, c.weight, c.active));
        break;
      case 'roomNotAvailable':
        rows.push(
          ...slotRows(c.type, c.weight, c.active, c.slots, {
            roomId: c.roomId,
          }),
        );
        break;
      case 'subjectPreferredRoom':
        rows.push({
          ...baseRow(c.type, c.weight, c.active),
          subjectId: c.subjectId,
          roomId: c.roomId,
        });
        break;
      case 'subjectPreferredRooms':
        rows.push(
          ...preferredRoomRows(c.type, c.weight, c.active, c.roomIds, {
            subjectId: c.subjectId,
          }),
        );
        break;
      case 'activityPreferredRoom':
        rows.push({
          ...baseRow(c.type, c.weight, c.active),
          activityId: activityRefValue('activity', c.activityId),
          roomId: c.roomId,
        });
        break;
      case 'activityPreferredRooms':
        rows.push(
          ...preferredRoomRows(c.type, c.weight, c.active, c.roomIds, {
            activityId: activityRefValue('activity', c.activityId),
          }),
        );
        break;
    }
  }

  return rows;
}

function mergeKey(row: ConstraintGridRow): string | null {
  if (!isConstraintType(row.type)) return null;
  const meta = CONSTRAINT_TYPE_BY_ID.get(row.type)!;
  if (
    row.type === 'breakTimes' ||
    row.type === 'teacherNotAvailable' ||
    row.type === 'studentsNotAvailable' ||
    row.type === 'roomNotAvailable'
  ) {
    return [
      row.type,
      row.weight,
      row.active,
      row.teacherId,
      row.classId,
      row.roomId,
    ].join('|');
  }
  if (
    row.type === 'subjectPreferredRooms' ||
    row.type === 'activityPreferredRooms'
  ) {
    return [
      row.type,
      row.weight,
      row.active,
      row.subjectId,
      row.activityId,
    ].join('|');
  }
  void meta;
  return null;
}

function rowToSlot(row: ConstraintGridRow): TimeSlotRef | null {
  if (!row.dayId || !row.hourId) return null;
  return { dayId: row.dayId, hourId: row.hourId };
}

function buildConstraintFromGroup(
  project: Project,
  type: ConstraintType,
  rows: ConstraintGridRow[],
): TimeConstraint | SpaceConstraint | null {
  const head = rows[0]!;
  const meta = CONSTRAINT_TYPE_BY_ID.get(type)!;
  const weight = parseWeight(head.weight, meta.alwaysHard);
  const active = parseBool(head.active);

  switch (type) {
    case 'basicCompulsoryTime':
      return { type, weight, active };
    case 'basicCompulsorySpace':
      return { type, weight, active };
    case 'breakTimes': {
      const slots = rows
        .map(rowToSlot)
        .filter((s): s is TimeSlotRef => s != null);
      return { type, weight, active, slots };
    }
    case 'teacherNotAvailable': {
      if (!head.teacherId) return null;
      const slots = rows
        .map(rowToSlot)
        .filter((s): s is TimeSlotRef => s != null);
      return {
        type,
        weight,
        active,
        teacherId: head.teacherId,
        slots,
      };
    }
    case 'studentsNotAvailable': {
      if (!head.classId) return null;
      const slots = rows
        .map(rowToSlot)
        .filter((s): s is TimeSlotRef => s != null);
      return {
        type,
        weight,
        active,
        studentsSetId: head.classId,
        slots,
      };
    }
    case 'roomNotAvailable': {
      if (!head.roomId) return null;
      const slots = rows
        .map(rowToSlot)
        .filter((s): s is TimeSlotRef => s != null);
      return { type, weight, active, roomId: head.roomId, slots };
    }
    case 'teacherMaxHoursDaily':
      return {
        type,
        weight,
        active,
        teacherId: head.teacherId || undefined,
        maxHours: parsePositiveInt(head.value, 1),
      };
    case 'studentsMaxHoursDaily':
      return {
        type,
        weight,
        active,
        studentsSetId: head.classId || undefined,
        maxHours: parsePositiveInt(head.value, 1),
      };
    case 'teacherMinHoursDaily':
      return {
        type,
        weight,
        active,
        teacherId: head.teacherId || undefined,
        minHours: parsePositiveInt(head.value, 1),
        allowEmptyDays: parseBool(head.allowEmptyDays, false),
      };
    case 'studentsMinHoursDaily':
      return {
        type,
        weight,
        active,
        studentsSetId: head.classId || undefined,
        minHours: parsePositiveInt(head.value, 1),
        allowEmptyDays: parseBool(head.allowEmptyDays, false),
      };
    case 'teacherMaxGapsPerWeek':
      return {
        type,
        weight,
        active,
        teacherId: head.teacherId || undefined,
        maxGaps: parsePositiveInt(head.value, 0),
      };
    case 'studentsMaxGapsPerDay':
      return {
        type,
        weight,
        active,
        studentsSetId: head.classId || undefined,
        maxGaps: parsePositiveInt(head.value, 0),
      };
    case 'minDaysBetweenActivities': {
      const activityIds = activityIdsForRef(project, head.activityId);
      if (activityIds.length === 0) return null;
      return {
        type,
        weight,
        active,
        activityIds,
        minDays: parsePositiveInt(head.value, 1),
        consecutiveIfSameDay: true,
      };
    }
    case 'activityPreferredStartingTime': {
      const ids = activityIdsForRef(project, head.activityId);
      const activityId = ids[0];
      if (!activityId || !head.dayId || !head.hourId) return null;
      return {
        type,
        weight,
        active,
        activityId,
        dayId: head.dayId,
        hourId: head.hourId,
      };
    }
    case 'studentsPreferredStartingHour': {
      if (!head.hourId) return null;
      return {
        type,
        weight,
        active,
        studentsSetId: head.classId || undefined,
        hourId: head.hourId,
        mode: parseStartMode(head.value),
      };
    }
    case 'subjectPreferredRoom': {
      if (!head.subjectId || !head.roomId) return null;
      return {
        type,
        weight,
        active,
        subjectId: head.subjectId,
        roomId: head.roomId,
      };
    }
    case 'subjectPreferredRooms': {
      if (!head.subjectId) return null;
      const roomIds = [
        ...new Set(rows.map((r) => r.roomId).filter(Boolean)),
      ];
      if (roomIds.length === 0) return null;
      return { type, weight, active, subjectId: head.subjectId, roomIds };
    }
    case 'activityPreferredRoom': {
      const ids = activityIdsForRef(project, head.activityId);
      const activityId = ids[0];
      if (!activityId || !head.roomId) return null;
      return { type, weight, active, activityId, roomId: head.roomId };
    }
    case 'activityPreferredRooms': {
      const ids = activityIdsForRef(project, head.activityId);
      const activityId = ids[0];
      if (!activityId) return null;
      const roomIds = [
        ...new Set(rows.map((r) => r.roomId).filter(Boolean)),
      ];
      if (roomIds.length === 0) return null;
      return { type, weight, active, activityId, roomIds };
    }
  }
}

export function gridRowsToConstraints(
  project: Project,
  rows: ConstraintGridRow[],
): Pick<Project, 'timeConstraints' | 'spaceConstraints'> {
  const timeConstraints: TimeConstraint[] = [];
  const spaceConstraints: SpaceConstraint[] = [];

  const cleaned = rows.filter((r) => r.type.trim());
  const consumed = new Set<number>();

  for (let i = 0; i < cleaned.length; i++) {
    if (consumed.has(i)) continue;
    const row = cleaned[i]!;
    if (!isConstraintType(row.type)) continue;
    const meta = CONSTRAINT_TYPE_BY_ID.get(row.type)!;
    const key = mergeKey(row);
    const group = [row];
    consumed.add(i);
    if (key) {
      for (let j = i + 1; j < cleaned.length; j++) {
        if (consumed.has(j)) continue;
        const other = cleaned[j]!;
        if (mergeKey(other) === key) {
          group.push(other);
          consumed.add(j);
        }
      }
    }

    const built = buildConstraintFromGroup(project, row.type, group);
    if (!built) continue;
    if (meta.bucket === 'time') {
      timeConstraints.push(built as TimeConstraint);
    } else {
      spaceConstraints.push(built as SpaceConstraint);
    }
  }

  return { timeConstraints, spaceConstraints };
}

export function applyConstraintGrid(
  project: Project,
  rows: ConstraintGridRow[],
): Project {
  const { timeConstraints, spaceConstraints } = gridRowsToConstraints(
    project,
    rows,
  );
  return { ...project, timeConstraints, spaceConstraints };
}

export function constraintGridToRows(rows: ConstraintGridRow[]): string[][] {
  return rows.map((r) => [
    r.type,
    r.weight,
    r.active,
    r.teacherId,
    r.classId,
    r.subjectId,
    r.roomId,
    r.activityId,
    r.dayId,
    r.hourId,
    r.value,
    r.allowEmptyDays,
  ]);
}

export function rowsToConstraintGrid(rows: string[][]): ConstraintGridRow[] {
  return rows
    .map((r) => ({
      type: (r[0] ?? '').trim(),
      weight: (r[1] ?? '').trim() || '100',
      active: (r[2] ?? '').trim() || 'yes',
      teacherId: (r[3] ?? '').trim(),
      classId: (r[4] ?? '').trim(),
      subjectId: (r[5] ?? '').trim(),
      roomId: (r[6] ?? '').trim(),
      activityId: (r[7] ?? '').trim(),
      dayId: (r[8] ?? '').trim(),
      hourId: (r[9] ?? '').trim(),
      value: (r[10] ?? '').trim(),
      allowEmptyDays: (r[11] ?? '').trim(),
    }))
    .filter((r) => r.type);
}

export function activityRefOptions(
  project: Project,
): Array<{ value: string; label: string }> {
  const options: Array<{ value: string; label: string }> = [];
  const seenGroups = new Set<string>();
  const subjectName = (id: string) =>
    project.subjects.find((s) => s.id === id)?.name ?? id;
  const teacherName = (id: string) =>
    project.teachers.find((t) => t.id === id)?.name ?? id;
  const className = (id: string) => {
    for (const y of project.students) {
      for (const g of y.groups) {
        if (g.id === id) return g.name;
        for (const sg of g.subgroups) {
          if (sg.id === id) return sg.name;
        }
      }
      if (y.id === id) return y.name;
    }
    return id;
  };

  for (const a of project.activities) {
    if (a.activityGroupId) {
      if (seenGroups.has(a.activityGroupId)) continue;
      seenGroups.add(a.activityGroupId);
      const siblings = project.activities.filter(
        (x) => x.activityGroupId === a.activityGroupId,
      );
      const label = `${subjectName(a.subjectId)} / ${teacherName(a.teacherIds[0] ?? '')} / ${className(a.studentSetIds[0] ?? '')} ×${siblings.length}`;
      options.push({
        value: activityRefValue('group', a.activityGroupId),
        label,
      });
      continue;
    }
    options.push({
      value: activityRefValue('activity', a.id),
      label: `${subjectName(a.subjectId)} / ${teacherName(a.teacherIds[0] ?? '')} / ${className(a.studentSetIds[0] ?? '')}`,
    });
  }

  return options;
}
