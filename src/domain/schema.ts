import { z } from 'zod';
import type { FlatStudentSet, Project } from './types';

const namedEntitySchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  longName: z.string().optional(),
  code: z.string().optional(),
  comments: z.string().optional(),
});

const timeSlotRefSchema = z.object({
  dayId: z.string().min(1),
  hourId: z.string().min(1),
});

const timeConstraintSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('basicCompulsoryTime'),
    weight: z.number(),
    active: z.boolean(),
  }),
  z.object({
    type: z.literal('breakTimes'),
    weight: z.number(),
    active: z.boolean(),
    slots: z.array(timeSlotRefSchema),
  }),
  z.object({
    type: z.literal('teacherNotAvailable'),
    weight: z.number(),
    active: z.boolean(),
    teacherId: z.string().min(1),
    slots: z.array(timeSlotRefSchema),
  }),
  z.object({
    type: z.literal('studentsNotAvailable'),
    weight: z.number(),
    active: z.boolean(),
    studentsSetId: z.string().min(1),
    slots: z.array(timeSlotRefSchema),
  }),
  z.object({
    type: z.literal('teacherMaxHoursDaily'),
    weight: z.number(),
    active: z.boolean(),
    teacherId: z.string().optional(),
    maxHours: z.number().int().nonnegative(),
  }),
  z.object({
    type: z.literal('studentsMaxHoursDaily'),
    weight: z.number(),
    active: z.boolean(),
    studentsSetId: z.string().optional(),
    maxHours: z.number().int().nonnegative(),
  }),
  z.object({
    type: z.literal('teacherMinHoursDaily'),
    weight: z.number(),
    active: z.boolean(),
    teacherId: z.string().optional(),
    minHours: z.number().int().nonnegative(),
    allowEmptyDays: z.boolean(),
  }),
  z.object({
    type: z.literal('studentsMinHoursDaily'),
    weight: z.number(),
    active: z.boolean(),
    studentsSetId: z.string().optional(),
    minHours: z.number().int().nonnegative(),
    allowEmptyDays: z.boolean(),
  }),
  z.object({
    type: z.literal('teacherMaxGapsPerWeek'),
    weight: z.number(),
    active: z.boolean(),
    teacherId: z.string().optional(),
    maxGaps: z.number().int().nonnegative(),
  }),
  z.object({
    type: z.literal('studentsMaxGapsPerDay'),
    weight: z.number(),
    active: z.boolean(),
    studentsSetId: z.string().optional(),
    maxGaps: z.number().int().nonnegative(),
  }),
  z.object({
    type: z.literal('minDaysBetweenActivities'),
    weight: z.number(),
    active: z.boolean(),
    activityIds: z.array(z.string().min(1)),
    minDays: z.number().int().nonnegative(),
    consecutiveIfSameDay: z.boolean().optional(),
  }),
  z.object({
    type: z.literal('activityPreferredStartingTime'),
    weight: z.number(),
    active: z.boolean(),
    activityId: z.string().min(1),
    dayId: z.string().min(1),
    hourId: z.string().min(1),
    permanentlyLocked: z.boolean().optional(),
  }),
  z.object({
    type: z.literal('studentsPreferredStartingHour'),
    weight: z.number(),
    active: z.boolean(),
    studentsSetId: z.string().optional(),
    hourId: z.string().min(1),
    mode: z.enum(['exactly', 'notBefore', 'notAfter']),
  }),
]);

const spaceConstraintSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('basicCompulsorySpace'),
    weight: z.number(),
    active: z.boolean(),
  }),
  z.object({
    type: z.literal('roomNotAvailable'),
    weight: z.number(),
    active: z.boolean(),
    roomId: z.string().min(1),
    slots: z.array(timeSlotRefSchema),
  }),
  z.object({
    type: z.literal('subjectPreferredRoom'),
    weight: z.number(),
    active: z.boolean(),
    subjectId: z.string().min(1),
    roomId: z.string().min(1),
  }),
  z.object({
    type: z.literal('subjectPreferredRooms'),
    weight: z.number(),
    active: z.boolean(),
    subjectId: z.string().min(1),
    roomIds: z.array(z.string().min(1)),
  }),
  z.object({
    type: z.literal('activityPreferredRoom'),
    weight: z.number(),
    active: z.boolean(),
    activityId: z.string().min(1),
    roomId: z.string().min(1),
  }),
  z.object({
    type: z.literal('activityPreferredRooms'),
    weight: z.number(),
    active: z.boolean(),
    activityId: z.string().min(1),
    roomIds: z.array(z.string().min(1)),
  }),
]);

export const projectSchema: z.ZodType<Project> = z.object({
  schemaVersion: z.literal(1),
  meta: z.object({
    name: z.string().min(1),
    institution: z.string().optional(),
    comments: z.string().optional(),
    createdAt: z.string(),
    updatedAt: z.string(),
  }),
  days: z.array(namedEntitySchema),
  hours: z.array(namedEntitySchema),
  subjects: z.array(namedEntitySchema),
  activityTags: z.array(
    namedEntitySchema.extend({
      printable: z.boolean().optional(),
    }),
  ),
  teachers: z.array(
    namedEntitySchema.extend({
      targetNumberOfHours: z.number().optional(),
      qualifiedSubjectIds: z.array(z.string()).optional(),
    }),
  ),
  students: z.array(
    namedEntitySchema.extend({
      numberOfStudents: z.number().optional(),
      groups: z.array(
        namedEntitySchema.extend({
          numberOfStudents: z.number().optional(),
          subgroups: z.array(
            namedEntitySchema.extend({
              numberOfStudents: z.number().optional(),
            }),
          ),
        }),
      ),
    }),
  ),
  activities: z.array(
    z.object({
      id: z.string().min(1),
      teacherIds: z.array(z.string()),
      subjectId: z.string().min(1),
      activityTagIds: z.array(z.string()),
      studentSetIds: z.array(z.string()),
      duration: z.number().int().positive(),
      totalDuration: z.number().optional(),
      activityGroupId: z.string().optional(),
      active: z.boolean(),
      comments: z.string().optional(),
    }),
  ),
  buildings: z.array(namedEntitySchema),
  rooms: z.array(
    namedEntitySchema.extend({
      buildingId: z.string().optional(),
      capacity: z.number().optional(),
      virtual: z.boolean().optional(),
      realRoomIds: z.array(z.string()).optional(),
    }),
  ),
  timeConstraints: z.array(timeConstraintSchema),
  spaceConstraints: z.array(spaceConstraintSchema),
  timetable: z.array(
    z.object({
      activityId: z.string().min(1),
      dayIndex: z.number().int().nonnegative(),
      hourIndex: z.number().int().nonnegative(),
      roomId: z.string().optional(),
    }),
  ),
  locks: z.array(
    z.object({
      activityId: z.string().min(1),
      dayIndex: z.number().int().nonnegative(),
      hourIndex: z.number().int().nonnegative(),
      roomId: z.string().optional(),
      permanent: z.boolean().optional(),
    }),
  ),
});

export function createEmptyProject(name = 'Untitled'): Project {
  const now = new Date().toISOString();
  return {
    schemaVersion: 1,
    meta: {
      name,
      createdAt: now,
      updatedAt: now,
    },
    days: [],
    hours: [],
    subjects: [],
    activityTags: [],
    teachers: [],
    students: [],
    activities: [],
    buildings: [],
    rooms: [],
    timeConstraints: [
      { type: 'basicCompulsoryTime', weight: 100, active: true },
    ],
    spaceConstraints: [
      { type: 'basicCompulsorySpace', weight: 100, active: true },
    ],
    timetable: [],
    locks: [],
  };
}

export function flattenStudentSets(
  years: Project['students'],
): FlatStudentSet[] {
  const result: FlatStudentSet[] = [];
  for (const year of years) {
    result.push({
      id: year.id,
      name: year.name,
      kind: 'year',
      yearId: year.id,
    });
    for (const group of year.groups) {
      result.push({
        id: group.id,
        name: group.name,
        kind: 'group',
        yearId: year.id,
        groupId: group.id,
      });
      for (const subgroup of group.subgroups) {
        result.push({
          id: subgroup.id,
          name: subgroup.name,
          kind: 'subgroup',
          yearId: year.id,
          groupId: group.id,
        });
      }
    }
  }
  return result;
}
