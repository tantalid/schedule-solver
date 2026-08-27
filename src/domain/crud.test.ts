import { describe, expect, it } from 'vitest';
import { createEmptyProject } from './schema';
import {
  activitiesFromGridRows,
  getFlatClassNames,
  getFlatClassOptions,
  gridRowsFromActivities,
  syncClassesFromFlatList,
  syncNamedListStable,
  teacherHoursFromActivities,
  teachersToRows,
} from './crud';
import {
  applyPasteToRows,
  parseClipboard,
} from '@/components/data/SpreadsheetTable';

describe('domain crud', () => {
  it('syncs teachers by stable index (rename keeps id)', () => {
    let project = createEmptyProject('t');
    project = syncNamedListStable(project, 'teachers', ['Alice', 'Bob']);
    const idAlice = project.teachers[0]!.id;
    project = syncNamedListStable(project, 'teachers', ['Alicia', 'Bob']);
    expect(project.teachers[0]!.id).toBe(idAlice);
    expect(project.teachers[0]!.name).toBe('Alicia');
  });

  it('maps flat classes to school year groups', () => {
    let project = createEmptyProject('t');
    project = syncClassesFromFlatList(project, ['5-А', '6-А']);
    expect(getFlatClassNames(project)).toEqual(['5-А', '6-А']);
    expect(project.students[0]?.name).toBe('School');
  });

  it('links activities by id so teacher rename does not break refs', () => {
    let project = createEmptyProject('t');
    project = syncNamedListStable(project, 'subjects', ['Math']);
    project = syncNamedListStable(project, 'teachers', ['T1']);
    project = syncClassesFromFlatList(project, ['5-A']);
    const subjectId = project.subjects[0]!.id;
    const teacherId = project.teachers[0]!.id;
    const classId = getFlatClassOptions(project)[0]!.id;

    project = activitiesFromGridRows(project, [
      {
        subjectId,
        teacherId,
        classId,
        duration: '1',
        count: '3',
        active: 'yes',
      },
    ]);
    expect(project.activities).toHaveLength(3);
    expect(project.activities.every((a) => a.teacherIds[0] === teacherId)).toBe(
      true,
    );

    project = syncNamedListStable(project, 'teachers', ['Teacher One']);
    expect(project.teachers[0]!.id).toBe(teacherId);
    expect(project.activities.every((a) => a.teacherIds[0] === teacherId)).toBe(
      true,
    );

    const grid = gridRowsFromActivities(project);
    expect(grid).toHaveLength(1);
    expect(grid[0]!.teacherId).toBe(teacherId);
    expect(grid[0]!.count).toBe('3');

    const keepId = project.activities[0]!.id;
    project = {
      ...project,
      timetable: [{ activityId: keepId, dayIndex: 0, hourIndex: 0 }],
    };
    project = activitiesFromGridRows(project, [
      {
        subjectId,
        teacherId,
        classId,
        duration: '1',
        count: '2',
        active: 'yes',
      },
    ]);
    expect(project.activities).toHaveLength(2);
    expect(project.timetable.some((a) => a.activityId === keepId)).toBe(true);
  });

  it('counts teacher hours from active activities', () => {
    let project = createEmptyProject('t');
    project = syncNamedListStable(project, 'subjects', ['Math']);
    project = syncNamedListStable(project, 'teachers', ['T1', 'T2']);
    project = syncClassesFromFlatList(project, ['5-A']);
    const subjectId = project.subjects[0]!.id;
    const t1 = project.teachers[0]!.id;
    const t2 = project.teachers[1]!.id;
    const classId = getFlatClassOptions(project)[0]!.id;

    project = activitiesFromGridRows(project, [
      {
        subjectId,
        teacherId: t1,
        classId,
        duration: '2',
        count: '3',
        active: 'yes',
      },
      {
        subjectId,
        teacherId: t2,
        classId,
        duration: '1',
        count: '1',
        active: 'no',
      },
    ]);

    const hours = teacherHoursFromActivities(project);
    expect(hours.get(t1)).toBe(6);
    expect(hours.get(t2)).toBe(0);
    expect(teachersToRows(project)[0]).toEqual([
      project.teachers[0]!.name,
      '6',
    ]);
  });
});

describe('spreadsheet paste helpers', () => {
  it('parses TSV clipboard', () => {
    expect(parseClipboard('a\tb\nc\td')).toEqual([
      ['a', 'b'],
      ['c', 'd'],
    ]);
  });

  it('applies paste block into rows', () => {
    const next = applyPasteToRows([['x', 'y']], 2, 0, 0, [
      ['1', '2'],
      ['3', '4'],
    ]);
    expect(next).toEqual([
      ['1', '2'],
      ['3', '4'],
    ]);
  });
});
