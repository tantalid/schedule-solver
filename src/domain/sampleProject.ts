import type { Project } from './types';

/** Small school instance so Solve finishes quickly in the UI. */
export function createSampleProject(): Project {
  const now = new Date().toISOString();
  return {
    schemaVersion: 1,
    meta: {
      name: 'Sample school',
      institution: 'Demo Lyceum',
      comments: 'Built-in sample for quick solve demos',
      createdAt: now,
      updatedAt: now,
    },
    days: [
      { id: 'day-mon', name: 'Monday' },
      { id: 'day-tue', name: 'Tuesday' },
    ],
    hours: [
      { id: 'h1', name: '08:00' },
      { id: 'h2', name: '09:00' },
      { id: 'h3', name: '10:00' },
      { id: 'h4', name: '11:00' },
    ],
    subjects: [
      { id: 'sub-math', name: 'Math' },
      { id: 'sub-eng', name: 'English' },
      { id: 'sub-hist', name: 'History' },
      { id: 'sub-pe', name: 'PE' },
    ],
    activityTags: [],
    teachers: [
      { id: 't-alice', name: 'Alice' },
      { id: 't-bob', name: 'Bob' },
    ],
    students: [
      {
        id: 'y1',
        name: 'Year 1',
        groups: [
          { id: 'g1a', name: '1A', subgroups: [] },
          { id: 'g1b', name: '1B', subgroups: [] },
        ],
      },
    ],
    activities: [
      {
        id: 'a1',
        teacherIds: ['t-alice'],
        subjectId: 'sub-math',
        activityTagIds: [],
        studentSetIds: ['g1a'],
        duration: 1,
        activityGroupId: 'ag1',
        active: true,
      },
      {
        id: 'a2',
        teacherIds: ['t-alice'],
        subjectId: 'sub-math',
        activityTagIds: [],
        studentSetIds: ['g1a'],
        duration: 1,
        activityGroupId: 'ag1',
        active: true,
      },
      {
        id: 'a3',
        teacherIds: ['t-bob'],
        subjectId: 'sub-eng',
        activityTagIds: [],
        studentSetIds: ['g1a'],
        duration: 1,
        active: true,
      },
      {
        id: 'a4',
        teacherIds: ['t-bob'],
        subjectId: 'sub-eng',
        activityTagIds: [],
        studentSetIds: ['g1b'],
        duration: 1,
        active: true,
      },
      {
        id: 'a5',
        teacherIds: ['t-alice'],
        subjectId: 'sub-hist',
        activityTagIds: [],
        studentSetIds: ['g1b'],
        duration: 1,
        active: true,
      },
      {
        id: 'a6',
        teacherIds: ['t-bob'],
        subjectId: 'sub-pe',
        activityTagIds: [],
        studentSetIds: ['g1b'],
        duration: 1,
        active: true,
      },
    ],
    buildings: [{ id: 'b1', name: 'Main' }],
    rooms: [
      { id: 'r1', name: 'Room 101', buildingId: 'b1', capacity: 30 },
      { id: 'r2', name: 'Room 102', buildingId: 'b1', capacity: 30 },
    ],
    timeConstraints: [
      { type: 'basicCompulsoryTime', weight: 100, active: true },
      {
        type: 'minDaysBetweenActivities',
        weight: 95,
        active: true,
        activityIds: ['a1', 'a2'],
        minDays: 1,
        consecutiveIfSameDay: true,
      },
    ],
    spaceConstraints: [
      { type: 'basicCompulsorySpace', weight: 100, active: true },
      {
        type: 'subjectPreferredRooms',
        weight: 100,
        active: true,
        subjectId: 'sub-math',
        roomIds: ['r1', 'r2'],
      },
    ],
    timetable: [],
    locks: [],
  };
}
