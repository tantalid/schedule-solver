/** FET constraint tag names supported by MVP import. */
export const SUPPORTED_TIME_CONSTRAINT_TAGS = [
  'ConstraintBasicCompulsoryTime',
  'ConstraintBreakTimes',
  'ConstraintTeacherNotAvailableTimes',
  'ConstraintStudentsSetNotAvailableTimes',
  'ConstraintStudentsNotAvailableTimes',
  'ConstraintTeacherMaxHoursDaily',
  'ConstraintTeachersMaxHoursDaily',
  'ConstraintStudentsSetMaxHoursDaily',
  'ConstraintStudentsMaxHoursDaily',
  'ConstraintTeacherMinHoursDaily',
  'ConstraintTeachersMinHoursDaily',
  'ConstraintStudentsSetMinHoursDaily',
  'ConstraintStudentsMinHoursDaily',
  'ConstraintTeacherMaxGapsPerWeek',
  'ConstraintTeachersMaxGapsPerWeek',
  'ConstraintStudentsSetMaxGapsPerDay',
  'ConstraintStudentsMaxGapsPerDay',
  'ConstraintMinDaysBetweenActivities',
  'ConstraintActivityPreferredStartingTime',
] as const;

export const SUPPORTED_SPACE_CONSTRAINT_TAGS = [
  'ConstraintBasicCompulsorySpace',
  'ConstraintRoomNotAvailableTimes',
  'ConstraintSubjectPreferredRoom',
  'ConstraintSubjectPreferredRooms',
  'ConstraintActivityPreferredRoom',
  'ConstraintActivityPreferredRooms',
] as const;

export const SUPPORTED_CONSTRAINT_TAGS = new Set<string>([
  ...SUPPORTED_TIME_CONSTRAINT_TAGS,
  ...SUPPORTED_SPACE_CONSTRAINT_TAGS,
]);

export type SupportedConstraintTag =
  | (typeof SUPPORTED_TIME_CONSTRAINT_TAGS)[number]
  | (typeof SUPPORTED_SPACE_CONSTRAINT_TAGS)[number];
