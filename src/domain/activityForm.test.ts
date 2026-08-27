import { describe, expect, it } from 'vitest';
import {
  activityGroupToFormInput,
  appendActivitiesFromForm,
  buildActivitiesFromForm,
  findActivityGroupByGridRow,
  replaceActivityGroup,
} from './activityForm';
import { createEmptyProject } from './schema';
import {
  getFlatClassOptions,
  gridRowsFromActivities,
  syncClassesFromFlatList,
  syncNamedListStable,
} from './crud';

function seededProject() {
  let project = createEmptyProject('t');
  project = syncNamedListStable(project, 'subjects', ['Math', 'English']);
  project = syncNamedListStable(project, 'teachers', ['Alice', 'Bob']);
  project = syncClassesFromFlatList(project, ['5-A', '5-B']);
  return project;
}

describe('buildActivitiesFromForm', () => {
  it('creates one group per class with shared count', () => {
    const project = seededProject();
    const math = project.subjects[0]!.id;
    const alice = project.teachers[0]!.id;
    const [cA, cB] = getFlatClassOptions(project).map((c) => c.id);

    const built = buildActivitiesFromForm(project, {
      subjectIds: [math],
      teacherIds: [alice],
      classIds: [cA!, cB!],
      duration: 1,
      count: 4,
      active: true,
    });
    expect(built.error).toBeUndefined();
    expect(built.activities).toHaveLength(8);
    const groups = new Set(built.activities.map((a) => a.activityGroupId));
    expect(groups.size).toBe(2);
    expect(
      built.activities.every(
        (a) =>
          a.subjectId === math &&
          a.teacherIds[0] === alice &&
          a.duration === 1 &&
          a.active,
      ),
    ).toBe(true);
    expect(
      built.activities.filter((a) => a.studentSetIds[0] === cA),
    ).toHaveLength(4);
    expect(
      built.activities.filter((a) => a.studentSetIds[0] === cB),
    ).toHaveLength(4);
  });

  it('expands multiple subjects', () => {
    const project = seededProject();
    const [math, eng] = project.subjects.map((s) => s.id);
    const alice = project.teachers[0]!.id;
    const classId = getFlatClassOptions(project)[0]!.id;

    const built = buildActivitiesFromForm(project, {
      subjectIds: [math!, eng!],
      teacherIds: [alice],
      classIds: [classId],
      duration: 1,
      count: 1,
      active: true,
    });
    expect(built.activities).toHaveLength(2);
    expect(new Set(built.activities.map((a) => a.subjectId))).toEqual(
      new Set([math, eng]),
    );
  });

  it('attaches all teachers as co-teachers', () => {
    const project = seededProject();
    const math = project.subjects[0]!.id;
    const teachers = project.teachers.map((t) => t.id);
    const classId = getFlatClassOptions(project)[0]!.id;

    const built = buildActivitiesFromForm(project, {
      subjectIds: [math],
      teacherIds: teachers,
      classIds: [classId],
      duration: 2,
      count: 1,
      active: true,
    });
    expect(built.activities).toHaveLength(1);
    expect(built.activities[0]!.teacherIds).toEqual(teachers);
  });

  it('requires subject and class', () => {
    const project = seededProject();
    expect(
      buildActivitiesFromForm(project, {
        subjectIds: [],
        teacherIds: [project.teachers[0]!.id],
        classIds: [getFlatClassOptions(project)[0]!.id],
        duration: 1,
        count: 1,
        active: true,
      }).error,
    ).toBe('subjectRequired');
    expect(
      buildActivitiesFromForm(project, {
        subjectIds: [project.subjects[0]!.id],
        teacherIds: [],
        classIds: [],
        duration: 1,
        count: 1,
        active: true,
      }).error,
    ).toBe('classRequired');
  });
});

describe('replaceActivityGroup', () => {
  it('changes count from 3 to 5 for one group only', () => {
    let project = seededProject();
    const math = project.subjects[0]!.id;
    const eng = project.subjects[1]!.id;
    const alice = project.teachers[0]!.id;
    const classId = getFlatClassOptions(project)[0]!.id;

    project = appendActivitiesFromForm(project, {
      subjectIds: [math],
      teacherIds: [alice],
      classIds: [classId],
      duration: 1,
      count: 3,
      active: true,
    }).project;
    project = appendActivitiesFromForm(project, {
      subjectIds: [eng],
      teacherIds: [alice],
      classIds: [classId],
      duration: 1,
      count: 2,
      active: true,
    }).project;

    const grid = gridRowsFromActivities(project);
    const mathRow = grid.find((r) => r.subjectId === math)!;
    const siblings = findActivityGroupByGridRow(project, mathRow);
    expect(siblings).toHaveLength(3);

    const next = replaceActivityGroup(project, siblings, {
      ...activityGroupToFormInput(siblings),
      count: 5,
    });
    expect(next.error).toBeUndefined();
    expect(
      next.project.activities.filter((a) => a.subjectId === math),
    ).toHaveLength(5);
    expect(
      next.project.activities.filter((a) => a.subjectId === eng),
    ).toHaveLength(2);
  });
});
