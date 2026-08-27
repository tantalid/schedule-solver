import { describe, expect, it } from 'vitest';
import { createSampleProject } from '@/domain/sampleProject';
import type { Project } from '@/domain/types';
import {
  assignmentFitsDay,
  collectTimetableConflicts,
} from '@/domain/timetableConflicts';

function withTimetable(
  extra: Partial<Project> & { timetable: Project['timetable'] },
): Project {
  const project = createSampleProject();
  return { ...project, ...extra };
}

describe('assignmentFitsDay', () => {
  it('detects overflow without mutating the project', () => {
    const project = createSampleProject();
    const snapshot = JSON.stringify(project);
    expect(assignmentFitsDay(3, 2, 4)).toBe(false);
    expect(assignmentFitsDay(2, 2, 4)).toBe(true);
    expect(assignmentFitsDay(0, 1, 4)).toBe(true);
    expect(JSON.stringify(project)).toBe(snapshot);
  });
});

describe('collectTimetableConflicts', () => {
  it('reports teacher overlap', () => {
    const project = withTimetable({
      timetable: [
        { activityId: 'a1', dayIndex: 0, hourIndex: 0, roomId: 'r1' },
        { activityId: 'a2', dayIndex: 0, hourIndex: 0, roomId: 'r2' },
      ],
    });
    const conflicts = collectTimetableConflicts(project);
    expect(conflicts.some((c) => c.kind === 'teacherOverlap')).toBe(true);
  });

  it('reports no overlap after a clean move', () => {
    const project = withTimetable({
      timetable: [
        { activityId: 'a1', dayIndex: 0, hourIndex: 0, roomId: 'r1' },
        { activityId: 'a2', dayIndex: 1, hourIndex: 0, roomId: 'r2' },
      ],
    });
    expect(collectTimetableConflicts(project)).toEqual([]);
  });

  it('treats duration as occupying following hours', () => {
    const base = createSampleProject();
    const project: Project = {
      ...base,
      activities: base.activities.map((a) =>
        a.id === 'a1' ? { ...a, duration: 2 } : a,
      ),
      timetable: [
        { activityId: 'a1', dayIndex: 0, hourIndex: 0, roomId: 'r1' },
        { activityId: 'a5', dayIndex: 0, hourIndex: 1, roomId: 'r2' },
      ],
    };
    const conflicts = collectTimetableConflicts(project);
    expect(conflicts.some((c) => c.kind === 'teacherOverlap')).toBe(true);
  });

  it('flags a lesson covering a break', () => {
    const project = withTimetable({
      timeConstraints: [
        { type: 'basicCompulsoryTime', weight: 100, active: true },
        {
          type: 'breakTimes',
          weight: 100,
          active: true,
          slots: [{ dayId: 'day-mon', hourId: 'h2' }],
        },
      ],
      timetable: [{ activityId: 'a1', dayIndex: 0, hourIndex: 1, roomId: 'r1' }],
    });
    expect(
      collectTimetableConflicts(project).some((c) => c.kind === 'break'),
    ).toBe(true);
  });

  it('reports a hard students min-hours short day', () => {
    const base = createSampleProject();
    const project: Project = {
      ...base,
      timeConstraints: [
        {
          type: 'studentsMinHoursDaily',
          weight: 100,
          active: true,
          studentsSetId: 'g1a',
          minHours: 2,
          allowEmptyDays: false,
        },
      ],
      timetable: [
        { activityId: 'a1', dayIndex: 0, hourIndex: 0, roomId: 'r1' },
        { activityId: 'a2', dayIndex: 1, hourIndex: 0, roomId: 'r1' },
      ],
    };
    const conflicts = collectTimetableConflicts(project);
    expect(
      conflicts.some(
        (c) =>
          c.kind === 'studentsMinHoursDaily' &&
          c.resourceId === 'g1a' &&
          c.dayIndex === 0,
      ),
    ).toBe(true);
  });

  it('allows an empty day but reports a non-empty short day', () => {
    const base = createSampleProject();
    const project: Project = {
      ...base,
      timeConstraints: [
        {
          type: 'teacherMinHoursDaily',
          weight: 100,
          active: true,
          teacherId: 't-alice',
          minHours: 2,
          allowEmptyDays: true,
        },
      ],
      timetable: [
        { activityId: 'a1', dayIndex: 0, hourIndex: 0, roomId: 'r1' },
      ],
    };
    const conflicts = collectTimetableConflicts(project).filter(
      (c) => c.kind === 'teacherMinHoursDaily',
    );
    expect(conflicts).toHaveLength(1);
    expect(conflicts[0]?.dayIndex).toBe(0);
  });

  it('does not report soft min-hours rows', () => {
    const base = createSampleProject();
    const project: Project = {
      ...base,
      timeConstraints: [
        {
          type: 'studentsMinHoursDaily',
          weight: 90,
          active: true,
          studentsSetId: 'g1a',
          minHours: 4,
          allowEmptyDays: false,
        },
      ],
      timetable: [],
    };
    expect(
      collectTimetableConflicts(project).some(
        (c) => c.kind === 'studentsMinHoursDaily',
      ),
    ).toBe(false);
  });
});
