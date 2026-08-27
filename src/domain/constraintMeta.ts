import type { SpaceConstraint, TimeConstraint } from './types';

export type ConstraintType =
  | TimeConstraint['type']
  | SpaceConstraint['type'];

export type ConstraintBucket = 'time' | 'space';

export type ConstraintField =
  | 'teacher'
  | 'class'
  | 'subject'
  | 'room'
  | 'activity'
  | 'day'
  | 'hour'
  | 'startMode'
  | 'allowEmptyDays'
  | 'value';

export type ConstraintValueKind = 'maxHours' | 'minHours' | 'maxGaps' | 'minDays';

export interface ConstraintTypeMeta {
  type: ConstraintType;
  bucket: ConstraintBucket;
  /** Fields shown in the add/edit form for this type. */
  fields: ConstraintField[];
  /**
   * Among `fields`, which entity fields support multi-select bulk add
   * (one constraint per selected id, unless `mergeRooms` is set).
   */
  multiFields?: Array<'teacher' | 'class' | 'subject' | 'room' | 'activity'>;
  /**
   * When true, multiple selected rooms become one *PreferredRooms constraint
   * instead of N PreferredRoom rows.
   */
  mergeRooms?: boolean;
  /** Meaning of the numeric `value` field. */
  valueKind?: ConstraintValueKind;
  /** Empty entity selection means “applies to all”. */
  emptyEntityMeansAll?: boolean;
  alwaysHard?: boolean;
}

export const CONSTRAINT_TYPES: ConstraintTypeMeta[] = [
  {
    type: 'basicCompulsoryTime',
    bucket: 'time',
    fields: [],
    alwaysHard: true,
  },
  {
    type: 'basicCompulsorySpace',
    bucket: 'space',
    fields: [],
    alwaysHard: true,
  },
  {
    type: 'breakTimes',
    bucket: 'time',
    fields: ['day', 'hour'],
    alwaysHard: true,
  },
  {
    type: 'teacherNotAvailable',
    bucket: 'time',
    fields: ['teacher', 'day', 'hour'],
    multiFields: ['teacher'],
    alwaysHard: true,
  },
  {
    type: 'studentsNotAvailable',
    bucket: 'time',
    fields: ['class', 'day', 'hour'],
    multiFields: ['class'],
    alwaysHard: true,
  },
  {
    type: 'roomNotAvailable',
    bucket: 'space',
    fields: ['room', 'day', 'hour'],
    multiFields: ['room'],
    alwaysHard: true,
  },
  {
    type: 'teacherMaxHoursDaily',
    bucket: 'time',
    fields: ['teacher', 'value'],
    multiFields: ['teacher'],
    valueKind: 'maxHours',
    emptyEntityMeansAll: true,
  },
  {
    type: 'studentsMaxHoursDaily',
    bucket: 'time',
    fields: ['class', 'value'],
    multiFields: ['class'],
    valueKind: 'maxHours',
    emptyEntityMeansAll: true,
  },
  {
    type: 'teacherMinHoursDaily',
    bucket: 'time',
    fields: ['teacher', 'value', 'allowEmptyDays'],
    multiFields: ['teacher'],
    valueKind: 'minHours',
    emptyEntityMeansAll: true,
  },
  {
    type: 'studentsMinHoursDaily',
    bucket: 'time',
    fields: ['class', 'value', 'allowEmptyDays'],
    multiFields: ['class'],
    valueKind: 'minHours',
    emptyEntityMeansAll: true,
  },
  {
    type: 'teacherMaxGapsPerWeek',
    bucket: 'time',
    fields: ['teacher', 'value'],
    multiFields: ['teacher'],
    valueKind: 'maxGaps',
    emptyEntityMeansAll: true,
  },
  {
    type: 'studentsMaxGapsPerDay',
    bucket: 'time',
    fields: ['class', 'value'],
    multiFields: ['class'],
    valueKind: 'maxGaps',
    emptyEntityMeansAll: true,
  },
  {
    type: 'minDaysBetweenActivities',
    bucket: 'time',
    fields: ['activity', 'value'],
    multiFields: ['activity'],
    valueKind: 'minDays',
  },
  {
    type: 'activityPreferredStartingTime',
    bucket: 'time',
    fields: ['activity', 'day', 'hour'],
    multiFields: ['activity'],
  },
  {
    type: 'studentsPreferredStartingHour',
    bucket: 'time',
    fields: ['class', 'hour', 'startMode'],
    multiFields: ['class'],
    emptyEntityMeansAll: true,
  },
  {
    type: 'subjectPreferredRoom',
    bucket: 'space',
    fields: ['subject', 'room'],
    multiFields: ['subject', 'room'],
  },
  {
    type: 'subjectPreferredRooms',
    bucket: 'space',
    fields: ['subject', 'room'],
    multiFields: ['subject'],
    mergeRooms: true,
  },
  {
    type: 'activityPreferredRoom',
    bucket: 'space',
    fields: ['activity', 'room'],
    multiFields: ['activity', 'room'],
  },
  {
    type: 'activityPreferredRooms',
    bucket: 'space',
    fields: ['activity', 'room'],
    multiFields: ['activity'],
    mergeRooms: true,
  },
];

export const CONSTRAINT_TYPE_BY_ID = new Map(
  CONSTRAINT_TYPES.map((m) => [m.type, m]),
);

export function isConstraintType(value: string): value is ConstraintType {
  return CONSTRAINT_TYPE_BY_ID.has(value as ConstraintType);
}
