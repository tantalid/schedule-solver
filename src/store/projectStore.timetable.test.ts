import { beforeEach, describe, expect, it } from 'vitest';
import { createSampleProject } from '@/domain/sampleProject';
import { collectTimetableConflicts } from '@/domain/timetableConflicts';
import { useProjectStore } from '@/store/projectStore';

describe('projectStore timetable undo', () => {
  beforeEach(() => {
    const project = createSampleProject();
    project.timetable = [
      { activityId: 'a1', dayIndex: 0, hourIndex: 0, roomId: 'r1' },
      { activityId: 'a3', dayIndex: 1, hourIndex: 1, roomId: 'r2' },
    ];
    useProjectStore.setState({
      project,
      undoStack: [],
      lastValidTimetable: [...project.timetable],
      selectedActivityId: null,
      diagnostics: [],
      ready: true,
    });
  });

  it('undo restores the previous timetable after a drop', () => {
    expect(useProjectStore.getState().dropLesson('a1', 1, 0)).toBe('ok');
    expect(
      useProjectStore
        .getState()
        .project?.timetable.find((a) => a.activityId === 'a1')?.dayIndex,
    ).toBe(1);
    expect(useProjectStore.getState().undoTimetable()).toBe(true);
    expect(
      useProjectStore
        .getState()
        .project?.timetable.find((a) => a.activityId === 'a1'),
    ).toMatchObject({ dayIndex: 0, hourIndex: 0 });
  });

  it('restore last valid clears overlaps', () => {
    const project = useProjectStore.getState().project!;
    project.activities = project.activities.map((a) =>
      a.id === 'a1' ? { ...a, duration: 2 } : a,
    );
    useProjectStore.setState({
      project,
      lastValidTimetable: [...project.timetable],
    });
    expect(useProjectStore.getState().dropLesson('a3', 0, 1)).toBe('ok');
    const overlapping = useProjectStore.getState().project!;
    expect(collectTimetableConflicts(overlapping).length).toBeGreaterThan(0);
    expect(useProjectStore.getState().restoreLastValid()).toBe(true);
    const restored = useProjectStore.getState().project!;
    expect(collectTimetableConflicts(restored)).toEqual([]);
  });

  it('refuses locked drops without changing the timetable', () => {
    const project = useProjectStore.getState().project!;
    project.locks = [{ activityId: 'a1', dayIndex: 0, hourIndex: 0 }];
    useProjectStore.setState({ project });
    expect(useProjectStore.getState().dropLesson('a1', 1, 0)).toBe('locked');
    expect(
      useProjectStore
        .getState()
        .project?.timetable.find((a) => a.activityId === 'a1')?.dayIndex,
    ).toBe(0);
  });
});
