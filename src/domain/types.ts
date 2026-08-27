/** Core domain types for Schedule Solver MVP. */

export type Id = string;

export interface NamedEntity {
  id: Id;
  name: string;
  longName?: string;
  code?: string;
  comments?: string;
}

export interface Day extends NamedEntity {}

export interface Hour extends NamedEntity {}

export const PREFERRED_START_MODES = ['exactly', 'notBefore', 'notAfter'] as const;
export type PreferredStartMode = (typeof PREFERRED_START_MODES)[number];

export interface Subject extends NamedEntity {}

export interface ActivityTag extends NamedEntity {
  printable?: boolean;
}

export interface Teacher extends NamedEntity {
  targetNumberOfHours?: number;
  qualifiedSubjectIds?: Id[];
}

export interface StudentsSubgroup extends NamedEntity {
  numberOfStudents?: number;
}

export interface StudentsGroup extends NamedEntity {
  numberOfStudents?: number;
  subgroups: StudentsSubgroup[];
}

export interface StudentsYear extends NamedEntity {
  numberOfStudents?: number;
  groups: StudentsGroup[];
}

export interface Building extends NamedEntity {}

export interface Room extends NamedEntity {
  buildingId?: Id;
  capacity?: number;
  virtual?: boolean;
  realRoomIds?: Id[];
}

export interface Activity {
  id: Id;
  teacherIds: Id[];
  subjectId: Id;
  activityTagIds: Id[];
  /** Year, group, or subgroup ids referenced by the activity. */
  studentSetIds: Id[];
  duration: number;
  totalDuration?: number;
  activityGroupId?: Id;
  active: boolean;
  comments?: string;
}

export interface TimeSlotRef {
  dayId: Id;
  hourId: Id;
}

export type TimeConstraint =
  | {
      type: 'basicCompulsoryTime';
      weight: number;
      active: boolean;
    }
  | {
      type: 'breakTimes';
      weight: number;
      active: boolean;
      slots: TimeSlotRef[];
    }
  | {
      type: 'teacherNotAvailable';
      weight: number;
      active: boolean;
      teacherId: Id;
      slots: TimeSlotRef[];
    }
  | {
      type: 'studentsNotAvailable';
      weight: number;
      active: boolean;
      studentsSetId: Id;
      slots: TimeSlotRef[];
    }
  | {
      type: 'teacherMaxHoursDaily';
      weight: number;
      active: boolean;
      /** When omitted, applies to all teachers. */
      teacherId?: Id;
      maxHours: number;
    }
  | {
      type: 'studentsMaxHoursDaily';
      weight: number;
      active: boolean;
      studentsSetId?: Id;
      maxHours: number;
    }
  | {
      type: 'teacherMinHoursDaily';
      weight: number;
      active: boolean;
      /** When omitted, applies to all teachers. */
      teacherId?: Id;
      minHours: number;
      allowEmptyDays: boolean;
    }
  | {
      type: 'studentsMinHoursDaily';
      weight: number;
      active: boolean;
      studentsSetId?: Id;
      minHours: number;
      allowEmptyDays: boolean;
    }
  | {
      type: 'teacherMaxGapsPerWeek';
      weight: number;
      active: boolean;
      teacherId?: Id;
      maxGaps: number;
    }
  | {
      type: 'studentsMaxGapsPerDay';
      weight: number;
      active: boolean;
      studentsSetId?: Id;
      maxGaps: number;
    }
  | {
      type: 'minDaysBetweenActivities';
      weight: number;
      active: boolean;
      activityIds: Id[];
      minDays: number;
      consecutiveIfSameDay?: boolean;
    }
  | {
      type: 'activityPreferredStartingTime';
      weight: number;
      active: boolean;
      activityId: Id;
      dayId: Id;
      hourId: Id;
      permanentlyLocked?: boolean;
    }
  | {
      type: 'studentsPreferredStartingHour';
      weight: number;
      active: boolean;
      /** When omitted, applies to all students sets. */
      studentsSetId?: Id;
      hourId: Id;
      mode: PreferredStartMode;
    };

export type SpaceConstraint =
  | {
      type: 'basicCompulsorySpace';
      weight: number;
      active: boolean;
    }
  | {
      type: 'roomNotAvailable';
      weight: number;
      active: boolean;
      roomId: Id;
      slots: TimeSlotRef[];
    }
  | {
      type: 'subjectPreferredRoom';
      weight: number;
      active: boolean;
      subjectId: Id;
      roomId: Id;
    }
  | {
      type: 'subjectPreferredRooms';
      weight: number;
      active: boolean;
      subjectId: Id;
      roomIds: Id[];
    }
  | {
      type: 'activityPreferredRoom';
      weight: number;
      active: boolean;
      activityId: Id;
      roomId: Id;
    }
  | {
      type: 'activityPreferredRooms';
      weight: number;
      active: boolean;
      activityId: Id;
      roomIds: Id[];
    };

export interface Assignment {
  activityId: Id;
  dayIndex: number;
  hourIndex: number;
  roomId?: Id;
}

export interface Lock {
  activityId: Id;
  dayIndex: number;
  hourIndex: number;
  roomId?: Id;
  permanent?: boolean;
}

export interface ProjectMeta {
  name: string;
  institution?: string;
  comments?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Project {
  schemaVersion: 1;
  meta: ProjectMeta;
  days: Day[];
  hours: Hour[];
  subjects: Subject[];
  activityTags: ActivityTag[];
  teachers: Teacher[];
  students: StudentsYear[];
  activities: Activity[];
  buildings: Building[];
  rooms: Room[];
  timeConstraints: TimeConstraint[];
  spaceConstraints: SpaceConstraint[];
  timetable: Assignment[];
  locks: Lock[];
}

export interface FlatStudentSet {
  id: Id;
  name: string;
  kind: 'year' | 'group' | 'subgroup';
  yearId: Id;
  groupId?: Id;
}
