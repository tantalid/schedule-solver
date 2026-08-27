import { describe, expect, it } from 'vitest';
import { createSampleProject } from '@/domain/sampleProject';
import { applyTimetableDrop } from '@/domain/timetableMove';
import { collectTimetableConflicts } from '@/domain/timetableConflicts';

describe('applyTimetableDrop', () => {
  it('moves a lesson onto an empty cell', () => {
    const project = createSampleProject();
    project.timetable = [
      { activityId: 'a1', dayIndex: 0, hourIndex: 1, roomId: 'r1' },
    ];
    const result = applyTimetableDrop(project, 'a1', 1, 0);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.action).toBe('move');
    expect(result.timetable).toEqual([
      { activityId: 'a1', dayIndex: 1, hourIndex: 0, roomId: 'r1' },
    ]);
  });

  it('swaps two unlocked lessons', () => {
    const project = createSampleProject();
    project.timetable = [
      { activityId: 'a1', dayIndex: 0, hourIndex: 0, roomId: 'r1' },
      { activityId: 'a3', dayIndex: 1, hourIndex: 2, roomId: 'r2' },
    ];
    const result = applyTimetableDrop(project, 'a1', 1, 2);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.action).toBe('swap');
    expect(
      result.timetable.find((a) => a.activityId === 'a1'),
    ).toMatchObject({ dayIndex: 1, hourIndex: 2 });
    expect(
      result.timetable.find((a) => a.activityId === 'a3'),
    ).toMatchObject({ dayIndex: 0, hourIndex: 0 });
  });

  it('refuses a locked source or locked occupant', () => {
    const project = createSampleProject();
    project.timetable = [
      { activityId: 'a1', dayIndex: 0, hourIndex: 0 },
      { activityId: 'a3', dayIndex: 0, hourIndex: 1 },
    ];
    project.locks = [
      { activityId: 'a1', dayIndex: 0, hourIndex: 0 },
    ];
    expect(applyTimetableDrop(project, 'a1', 1, 0).ok).toBe(false);
    project.locks = [{ activityId: 'a3', dayIndex: 0, hourIndex: 1 }];
    expect(applyTimetableDrop(project, 'a1', 0, 1)).toEqual({
      ok: false,
      reason: 'locked',
    });
  });

  it('refuses a drop that does not fit the day', () => {
    const project = createSampleProject();
    project.activities = project.activities.map((a) =>
      a.id === 'a1' ? { ...a, duration: 2 } : a,
    );
    project.timetable = [{ activityId: 'a1', dayIndex: 0, hourIndex: 0 }];
    expect(applyTimetableDrop(project, 'a1', 0, 3)).toEqual({
      ok: false,
      reason: 'doesNotFit',
    });
    expect(project.timetable[0]?.hourIndex).toBe(0);
  });

  it('sets roomId when provided (room view)', () => {
    const project = createSampleProject();
    project.timetable = [
      { activityId: 'a1', dayIndex: 0, hourIndex: 0, roomId: 'r1' },
    ];
    const result = applyTimetableDrop(project, 'a1', 0, 2, 'r2');
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.timetable[0]).toMatchObject({
      dayIndex: 0,
      hourIndex: 2,
      roomId: 'r2',
    });
  });

  it('keeps overlapping drops so the validator can report them', () => {
    const project = createSampleProject();
    project.activities = project.activities.map((a) =>
      a.id === 'a1' ? { ...a, duration: 2 } : a,
    );
    project.timetable = [
      { activityId: 'a1', dayIndex: 0, hourIndex: 0, roomId: 'r1' },
      { activityId: 'a2', dayIndex: 1, hourIndex: 0, roomId: 'r2' },
    ];
    const result = applyTimetableDrop(project, 'a2', 0, 1);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.action).toBe('move');
    const next = { ...project, timetable: result.timetable };
    expect(
      collectTimetableConflicts(next).some((c) => c.kind === 'teacherOverlap'),
    ).toBe(true);
  });
});
