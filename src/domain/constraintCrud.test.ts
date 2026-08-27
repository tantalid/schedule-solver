import { describe, expect, it } from 'vitest';
import {
  activityRefValue,
  applyConstraintGrid,
  constraintGridToRows,
  constraintsToGridRows,
  gridRowsToConstraints,
  rowsToConstraintGrid,
} from './constraintCrud';
import { createSampleProject } from './sampleProject';

describe('constraintCrud', () => {
  it('roundtrips sample constraints through the grid', () => {
    const project = createSampleProject();
    const rows = constraintsToGridRows(project);
    expect(rows.some((r) => r.type === 'basicCompulsoryTime')).toBe(true);
    expect(rows.some((r) => r.type === 'basicCompulsorySpace')).toBe(true);
    expect(rows.some((r) => r.type === 'minDaysBetweenActivities')).toBe(true);
    expect(rows.some((r) => r.type === 'subjectPreferredRooms')).toBe(true);

    const { timeConstraints, spaceConstraints } = gridRowsToConstraints(
      project,
      rows,
    );
    expect(timeConstraints).toEqual(project.timeConstraints);
    expect(spaceConstraints).toEqual(project.spaceConstraints);
  });

  it('merges breakTimes slots from multiple rows', () => {
    const project = createSampleProject();
    const grid = rowsToConstraintGrid([
      [
        'breakTimes',
        '100',
        'yes',
        '',
        '',
        '',
        '',
        '',
        'day-mon',
        'h1',
        '',
      ],
      [
        'breakTimes',
        '100',
        'yes',
        '',
        '',
        '',
        '',
        '',
        'day-tue',
        'h2',
        '',
      ],
    ]);
    const next = applyConstraintGrid(project, grid);
    const breaks = next.timeConstraints.filter((c) => c.type === 'breakTimes');
    expect(breaks).toHaveLength(1);
    if (breaks[0]?.type === 'breakTimes') {
      expect(breaks[0].slots).toEqual([
        { dayId: 'day-mon', hourId: 'h1' },
        { dayId: 'day-tue', hourId: 'h2' },
      ]);
    }
  });

  it('merges subjectPreferredRooms from multiple room rows', () => {
    const project = createSampleProject();
    const grid = rowsToConstraintGrid([
      [
        'subjectPreferredRooms',
        '100',
        'yes',
        '',
        '',
        'sub-math',
        'r1',
        '',
        '',
        '',
        '',
      ],
      [
        'subjectPreferredRooms',
        '100',
        'yes',
        '',
        '',
        'sub-math',
        'r2',
        '',
        '',
        '',
        '',
      ],
    ]);
    const next = applyConstraintGrid(project, grid);
    const prefs = next.spaceConstraints.filter(
      (c) => c.type === 'subjectPreferredRooms',
    );
    expect(prefs).toHaveLength(1);
    if (prefs[0]?.type === 'subjectPreferredRooms') {
      expect(prefs[0].roomIds).toEqual(['r1', 'r2']);
    }
  });

  it('resolves minDays activity group refs', () => {
    const project = createSampleProject();
    const grid = rowsToConstraintGrid([
      [
        'minDaysBetweenActivities',
        '95',
        'yes',
        '',
        '',
        '',
        '',
        activityRefValue('group', 'ag1'),
        '',
        '',
        '1',
      ],
    ]);
    const { timeConstraints } = gridRowsToConstraints(project, grid);
    const minDays = timeConstraints.find(
      (c) => c.type === 'minDaysBetweenActivities',
    );
    expect(minDays).toMatchObject({
      type: 'minDaysBetweenActivities',
      activityIds: ['a1', 'a2'],
      minDays: 1,
    });
  });

  it('roundtrips studentsPreferredStartingHour through the grid', () => {
    const project = createSampleProject();
    const withStart = {
      ...project,
      timeConstraints: [
        ...project.timeConstraints,
        {
          type: 'studentsPreferredStartingHour' as const,
          weight: 100,
          active: true,
          studentsSetId: 'g1a',
          hourId: 'h1',
          mode: 'notAfter' as const,
        },
      ],
    };
    const rows = constraintsToGridRows(withStart);
    const { timeConstraints } = gridRowsToConstraints(withStart, rows);
    expect(
      timeConstraints.find((c) => c.type === 'studentsPreferredStartingHour'),
    ).toEqual({
      type: 'studentsPreferredStartingHour',
      weight: 100,
      active: true,
      studentsSetId: 'g1a',
      hourId: 'h1',
      mode: 'notAfter',
    });
  });

  it('roundtrips studentsMinHoursDaily through the grid', () => {
    const project = createSampleProject();
    const withMin = {
      ...project,
      timeConstraints: [
        ...project.timeConstraints,
        {
          type: 'studentsMinHoursDaily' as const,
          weight: 100,
          active: true,
          studentsSetId: 'g1a',
          minHours: 6,
          allowEmptyDays: false,
        },
      ],
    };
    const rows = constraintsToGridRows(withMin);
    const { timeConstraints } = gridRowsToConstraints(withMin, rows);
    expect(
      timeConstraints.find((c) => c.type === 'studentsMinHoursDaily'),
    ).toEqual({
      type: 'studentsMinHoursDaily',
      weight: 100,
      active: true,
      studentsSetId: 'g1a',
      minHours: 6,
      allowEmptyDays: false,
    });
  });

  it('string row conversion is stable', () => {
    const project = createSampleProject();
    const rows = constraintsToGridRows(project);
    const asStrings = constraintGridToRows(rows);
    expect(rowsToConstraintGrid(asStrings)).toEqual(rows);
  });
});
