import { describe, expect, it } from 'vitest';
import {
  appendConstraints,
  buildConstraintsFromForm,
  constraintToFormInput,
  findEditGroupItems,
  listConstraintItems,
  mergeConstraintsToFormInput,
  removeConstraintItems,
  replaceConstraintGroup,
  replaceConstraintItem,
} from './constraintForm';
import { CONSTRAINT_TYPES } from './constraintMeta';
import { createSampleProject } from './sampleProject';

describe('constraintForm bulk add', () => {
  it('registers studentsPreferredStartingHour in CONSTRAINT_TYPES', () => {
    const meta = CONSTRAINT_TYPES.find(
      (m) => m.type === 'studentsPreferredStartingHour',
    );
    expect(meta).toMatchObject({
      fields: ['class', 'hour', 'startMode'],
      multiFields: ['class'],
      emptyEntityMeansAll: true,
    });
  });

  it('creates one studentsMaxGapsPerDay per selected class', () => {
    const project = createSampleProject();
    const built = buildConstraintsFromForm(project, {
      type: 'studentsMaxGapsPerDay',
      weight: 90,
      active: true,
      teacherIds: [],
      classIds: ['g1a', 'g1b'],
      subjectIds: [],
      roomIds: [],
      activityRefs: [],
      dayIds: [],
      hourIds: [],
      value: 1,
    });
    expect(built.error).toBeUndefined();
    expect(built.time).toHaveLength(2);
    expect(built.time).toEqual([
      {
        type: 'studentsMaxGapsPerDay',
        weight: 90,
        active: true,
        studentsSetId: 'g1a',
        maxGaps: 1,
      },
      {
        type: 'studentsMaxGapsPerDay',
        weight: 90,
        active: true,
        studentsSetId: 'g1b',
        maxGaps: 1,
      },
    ]);
  });

  it('applies to all classes when none selected', () => {
    const project = createSampleProject();
    const built = buildConstraintsFromForm(project, {
      type: 'studentsMaxGapsPerDay',
      weight: 100,
      active: true,
      teacherIds: [],
      classIds: [],
      subjectIds: [],
      roomIds: [],
      activityRefs: [],
      dayIds: [],
      hourIds: [],
      value: 0,
    });
    expect(built.time).toEqual([
      {
        type: 'studentsMaxGapsPerDay',
        weight: 100,
        active: true,
        studentsSetId: undefined,
        maxGaps: 0,
      },
    ]);
  });

  it('creates one studentsPreferredStartingHour per selected class', () => {
    const project = createSampleProject();
    const built = buildConstraintsFromForm(project, {
      type: 'studentsPreferredStartingHour',
      weight: 100,
      active: true,
      teacherIds: [],
      classIds: ['g1a', 'g1b'],
      subjectIds: [],
      roomIds: [],
      activityRefs: [],
      dayIds: [],
      hourIds: ['h5'],
      value: 0,
      startMode: 'notBefore',
    });
    expect(built.error).toBeUndefined();
    expect(built.time).toEqual([
      {
        type: 'studentsPreferredStartingHour',
        weight: 100,
        active: true,
        studentsSetId: 'g1a',
        hourId: 'h5',
        mode: 'notBefore',
      },
      {
        type: 'studentsPreferredStartingHour',
        weight: 100,
        active: true,
        studentsSetId: 'g1b',
        hourId: 'h5',
        mode: 'notBefore',
      },
    ]);
  });

  it('builds all three preferred-start modes and empty class = all', () => {
    const project = createSampleProject();
    const modes = ['exactly', 'notBefore', 'notAfter'] as const;
    for (const startMode of modes) {
      const built = buildConstraintsFromForm(project, {
        type: 'studentsPreferredStartingHour',
        weight: 100,
        active: true,
        teacherIds: [],
        classIds: [],
        subjectIds: [],
        roomIds: [],
        activityRefs: [],
        dayIds: [],
        hourIds: ['h1'],
        value: 0,
        startMode,
      });
      expect(built.time).toEqual([
        {
          type: 'studentsPreferredStartingHour',
          weight: 100,
          active: true,
          studentsSetId: undefined,
          hourId: 'h1',
          mode: startMode,
        },
      ]);
    }
  });

  it('requires exactly one hour for studentsPreferredStartingHour', () => {
    const project = createSampleProject();
    const missing = buildConstraintsFromForm(project, {
      type: 'studentsPreferredStartingHour',
      weight: 100,
      active: true,
      teacherIds: [],
      classIds: ['g1a'],
      subjectIds: [],
      roomIds: [],
      activityRefs: [],
      dayIds: [],
      hourIds: [],
      value: 0,
      startMode: 'exactly',
    });
    expect(missing.error).toBe('hourRequired');
    const tooMany = buildConstraintsFromForm(project, {
      type: 'studentsPreferredStartingHour',
      weight: 100,
      active: true,
      teacherIds: [],
      classIds: ['g1a'],
      subjectIds: [],
      roomIds: [],
      activityRefs: [],
      dayIds: [],
      hourIds: ['h1', 'h2'],
      value: 0,
      startMode: 'exactly',
    });
    expect(tooMany.error).toBe('hourRequired');
  });

  it('registers min-hours types in CONSTRAINT_TYPES', () => {
    expect(
      CONSTRAINT_TYPES.find((m) => m.type === 'studentsMinHoursDaily'),
    ).toMatchObject({
      fields: ['class', 'value', 'allowEmptyDays'],
      multiFields: ['class'],
      valueKind: 'minHours',
      emptyEntityMeansAll: true,
    });
    expect(
      CONSTRAINT_TYPES.find((m) => m.type === 'teacherMinHoursDaily'),
    ).toMatchObject({
      fields: ['teacher', 'value', 'allowEmptyDays'],
      multiFields: ['teacher'],
      valueKind: 'minHours',
      emptyEntityMeansAll: true,
    });
  });

  it('creates one studentsMinHoursDaily per selected class', () => {
    const project = createSampleProject();
    const built = buildConstraintsFromForm(project, {
      type: 'studentsMinHoursDaily',
      weight: 100,
      active: true,
      teacherIds: [],
      classIds: ['g1a', 'g1b'],
      subjectIds: [],
      roomIds: [],
      activityRefs: [],
      dayIds: [],
      hourIds: [],
      value: 6,
      allowEmptyDays: false,
    });
    expect(built.error).toBeUndefined();
    expect(built.time).toEqual([
      {
        type: 'studentsMinHoursDaily',
        weight: 100,
        active: true,
        studentsSetId: 'g1a',
        minHours: 6,
        allowEmptyDays: false,
      },
      {
        type: 'studentsMinHoursDaily',
        weight: 100,
        active: true,
        studentsSetId: 'g1b',
        minHours: 6,
        allowEmptyDays: false,
      },
    ]);
  });

  it('creates teacherMinHoursDaily with empty days and empty target = all', () => {
    const project = createSampleProject();
    const allTeachers = buildConstraintsFromForm(project, {
      type: 'teacherMinHoursDaily',
      weight: 100,
      active: true,
      teacherIds: [],
      classIds: [],
      subjectIds: [],
      roomIds: [],
      activityRefs: [],
      dayIds: [],
      hourIds: [],
      value: 3,
      allowEmptyDays: true,
    });
    expect(allTeachers.time).toEqual([
      {
        type: 'teacherMinHoursDaily',
        weight: 100,
        active: true,
        teacherId: undefined,
        minHours: 3,
        allowEmptyDays: true,
      },
    ]);
    const named = buildConstraintsFromForm(project, {
      type: 'teacherMinHoursDaily',
      weight: 100,
      active: true,
      teacherIds: ['t-alice'],
      classIds: [],
      subjectIds: [],
      roomIds: [],
      activityRefs: [],
      dayIds: [],
      hourIds: [],
      value: 2,
      allowEmptyDays: false,
    });
    expect(named.time).toEqual([
      {
        type: 'teacherMinHoursDaily',
        weight: 100,
        active: true,
        teacherId: 't-alice',
        minHours: 2,
        allowEmptyDays: false,
      },
    ]);
  });

  it('defaults allowEmptyDays to false for studentsMinHoursDaily', () => {
    const project = createSampleProject();
    const built = buildConstraintsFromForm(project, {
      type: 'studentsMinHoursDaily',
      weight: 100,
      active: true,
      teacherIds: [],
      classIds: [],
      subjectIds: [],
      roomIds: [],
      activityRefs: [],
      dayIds: [],
      hourIds: [],
      value: 4,
    });
    expect(built.time).toEqual([
      {
        type: 'studentsMinHoursDaily',
        weight: 100,
        active: true,
        studentsSetId: undefined,
        minHours: 4,
        allowEmptyDays: false,
      },
    ]);
  });

  it('merges rooms for subjectPreferredRooms', () => {
    const project = createSampleProject();
    const built = buildConstraintsFromForm(project, {
      type: 'subjectPreferredRooms',
      weight: 100,
      active: true,
      teacherIds: [],
      classIds: [],
      subjectIds: ['sub-math'],
      roomIds: ['r1', 'r2'],
      activityRefs: [],
      dayIds: [],
      hourIds: [],
      value: 0,
    });
    expect(built.space).toEqual([
      {
        type: 'subjectPreferredRooms',
        weight: 100,
        active: true,
        subjectId: 'sub-math',
        roomIds: ['r1', 'r2'],
      },
    ]);
  });

  it('appends and removes list items', () => {
    const project = createSampleProject();
    const built = buildConstraintsFromForm(project, {
      type: 'breakTimes',
      weight: 100,
      active: true,
      teacherIds: [],
      classIds: [],
      subjectIds: [],
      roomIds: [],
      activityRefs: [],
      dayIds: ['day-mon'],
      hourIds: ['h1', 'h2'],
      value: 0,
    });
    const next = appendConstraints(project, built);
    const items = listConstraintItems(next);
    const breakItem = items.find((i) => i.constraint.type === 'breakTimes');
    expect(breakItem).toBeTruthy();
    const without = removeConstraintItems(next, new Set([breakItem!.key]));
    expect(
      without.timeConstraints.some((c) => c.type === 'breakTimes'),
    ).toBe(false);
  });

  it('prefills form from existing constraint and replaces on edit', () => {
    const project = createSampleProject();
    const minDays = project.timeConstraints.find(
      (c) => c.type === 'minDaysBetweenActivities',
    )!;
    const form = constraintToFormInput(project, minDays);
    expect(form.type).toBe('minDaysBetweenActivities');
    expect(form.value).toBe(1);
    expect(form.activityRefs[0]).toContain('group:');

    const item = listConstraintItems(project).find(
      (i) => i.constraint.type === 'minDaysBetweenActivities',
    )!;
    const rebuilt = buildConstraintsFromForm(project, {
      ...form,
      value: 2,
    });
    const next = replaceConstraintItem(project, item, rebuilt);
    const updated = next.timeConstraints.find(
      (c) => c.type === 'minDaysBetweenActivities',
    );
    expect(updated).toMatchObject({ minDays: 2 });
    expect(
      next.timeConstraints.filter((c) => c.type === 'minDaysBetweenActivities'),
    ).toHaveLength(1);
  });

  it('merges sibling minDays rows by type and weight in edit form', () => {
    const project = createSampleProject();
    const withExtra = appendConstraints(project, {
      time: [
        {
          type: 'minDaysBetweenActivities',
          weight: 95,
          active: true,
          activityIds: ['a3'],
          minDays: 1,
          consecutiveIfSameDay: true,
        },
      ],
      space: [],
    });
    const focus = listConstraintItems(withExtra).find(
      (i) =>
        i.constraint.type === 'minDaysBetweenActivities' &&
        i.constraint.type === 'minDaysBetweenActivities' &&
        'activityIds' in i.constraint &&
        i.constraint.activityIds.includes('a1'),
    )!;
    const group = findEditGroupItems(withExtra, focus);
    expect(group.length).toBeGreaterThanOrEqual(2);
    const form = mergeConstraintsToFormInput(
      withExtra,
      group.map((g) => g.constraint),
    );
    expect(form.activityRefs.length).toBeGreaterThanOrEqual(2);

    const rebuilt = buildConstraintsFromForm(withExtra, form);
    const next = replaceConstraintGroup(withExtra, group, rebuilt);
    const minDaysRows = next.timeConstraints.filter(
      (c) => c.type === 'minDaysBetweenActivities',
    );
    expect(minDaysRows.length).toBe(form.activityRefs.length);
  });

  it('preserves sparse slots via slotsOverride when editing', () => {
    const project = createSampleProject();
    const withBreak = appendConstraints(project, {
      time: [
        {
          type: 'breakTimes',
          weight: 100,
          active: true,
          slots: [
            { dayId: 'day-mon', hourId: 'h1' },
            { dayId: 'day-tue', hourId: 'h2' },
          ],
        },
      ],
      space: [],
    });
    const c = withBreak.timeConstraints.find((x) => x.type === 'breakTimes')!;
    const form = constraintToFormInput(withBreak, c);
    expect(form.slotsOverride).toHaveLength(2);
    const rebuilt = buildConstraintsFromForm(withBreak, form);
    expect(rebuilt.time[0]).toMatchObject({
      type: 'breakTimes',
      slots: [
        { dayId: 'day-mon', hourId: 'h1' },
        { dayId: 'day-tue', hourId: 'h2' },
      ],
    });
  });
});

describe('studentsPreferredStartingHour i18n', () => {
  it('has Ukrainian and English type and mode labels', async () => {
    const i18n = (await import('@/i18n')).default;
    expect(
      i18n.t('constraints.types.studentsPreferredStartingHour.name', {
        lng: 'uk',
      }),
    ).toBe('Бажаний час початку занять класу');
    expect(
      i18n.t('constraints.types.studentsPreferredStartingHour.name', {
        lng: 'en',
      }),
    ).toBe('Class preferred starting hour');
    expect(i18n.t('constraints.startModeExactly', { lng: 'uk' })).toBe(
      'Саме в цей урок',
    );
    expect(i18n.t('constraints.startModeNotBefore', { lng: 'uk' })).toBe(
      'Не раніше',
    );
    expect(i18n.t('constraints.startModeNotAfter', { lng: 'uk' })).toBe(
      'Не пізніше',
    );
    expect(i18n.t('constraints.startModeExactly', { lng: 'en' })).toBe(
      'Exactly this period',
    );
    expect(i18n.t('constraints.startModeNotBefore', { lng: 'en' })).toBe(
      'Not before',
    );
    expect(i18n.t('constraints.startModeNotAfter', { lng: 'en' })).toBe(
      'Not after',
    );
  });
});

describe('min hours daily i18n', () => {
  it('has Ukrainian and English type names and empty-day label', async () => {
    const i18n = (await import('@/i18n')).default;
    expect(
      i18n.t('constraints.types.studentsMinHoursDaily.name', { lng: 'uk' }),
    ).toBe('Мін. годин класу на день');
    expect(
      i18n.t('constraints.types.teacherMinHoursDaily.name', { lng: 'uk' }),
    ).toBe('Мін. годин учителю на день');
    expect(i18n.t('constraints.allowEmptyDays', { lng: 'uk' })).toBe(
      'Дозволити порожній день',
    );
    expect(
      i18n.t('constraints.types.studentsMinHoursDaily.name', { lng: 'en' }),
    ).toBe('Class min hours daily');
    expect(
      i18n.t('constraints.types.teacherMinHoursDaily.name', { lng: 'en' }),
    ).toBe('Teacher min hours daily');
    expect(i18n.t('constraints.allowEmptyDays', { lng: 'en' })).toBe(
      'Allow empty days',
    );
  });
});
