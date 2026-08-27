import { describe, expect, it } from 'vitest';
import { createSampleProject } from '@/domain/sampleProject';
import type { Project, TimeConstraint } from '@/domain/types';
import {
  encodeProject,
  hoursGapsLogLine,
  occupancyKey,
} from './encode';

function withConstraints(
  extra: TimeConstraint[],
  patch?: Partial<Project>,
): Project {
  const project = createSampleProject();
  return {
    ...project,
    ...patch,
    timeConstraints: [...project.timeConstraints, ...extra],
  };
}

describe('encodeProject', () => {
  it('produces start variables for the sample project', () => {
    const project = createSampleProject();
    const plan = encodeProject(project, { preferFeasibleFirst: true });

    expect(plan.days).toBe(2);
    expect(plan.hours).toBe(4);
    expect(plan.starts.length).toBeGreaterThan(0);
    expect(plan.exactlyOneGroups.length).toBe(
      project.activities.filter((a) => a.active).length,
    );
    for (const group of plan.exactlyOneGroups) {
      expect(group.length).toBeGreaterThan(0);
    }
    expect(plan.occupiedGroups).toBeDefined();
    expect(plan.maxHoursConstraints).toEqual([]);
    expect(plan.minHoursConstraints).toEqual([]);
    expect(plan.gapConstraints).toEqual([]);
    expect(plan.preferredStartConstraints).toEqual([]);
  });

  it('returns empty hours/gap arrays when the grid is missing', () => {
    const plan = encodeProject(
      { ...createSampleProject(), days: [], hours: [] },
      { preferFeasibleFirst: true },
    );
    expect(plan.occupiedGroups).toEqual([]);
    expect(plan.maxHoursConstraints).toEqual([]);
    expect(plan.minHoursConstraints).toEqual([]);
    expect(plan.gapConstraints).toEqual([]);
    expect(plan.preferredStartConstraints).toEqual([]);
  });
});

describe('occupancy groups', () => {
  it('marks duration-2 coverage on consecutive hours of the same day', () => {
    const base = createSampleProject();
    const project: Project = {
      ...base,
      activities: [
        {
          id: 'long',
          teacherIds: ['t-alice'],
          subjectId: 'sub-math',
          activityTagIds: [],
          studentSetIds: ['g1a'],
          duration: 2,
          active: true,
        },
      ],
      timeConstraints: [
        { type: 'basicCompulsoryTime', weight: 100, active: true },
      ],
      spaceConstraints: [],
    };
    const plan = encodeProject(project, { preferFeasibleFirst: true });
    const start = plan.starts.find((s) => s.hourIndex === 1 && s.dayIndex === 0);
    expect(start).toBeTruthy();
    const hour1 = plan.occupiedGroups.find(
      (g) => g.key === occupancyKey('teacher', 't-alice', 0, 1),
    );
    const hour2 = plan.occupiedGroups.find(
      (g) => g.key === occupancyKey('teacher', 't-alice', 0, 2),
    );
    expect(hour1?.startKeys).toContain(start!.key);
    expect(hour2?.startKeys).toContain(start!.key);
  });

  it('occupies every listed teacher', () => {
    const base = createSampleProject();
    const project: Project = {
      ...base,
      activities: [
        {
          id: 'pair',
          teacherIds: ['t-alice', 't-bob'],
          subjectId: 'sub-math',
          activityTagIds: [],
          studentSetIds: ['g1a'],
          duration: 1,
          active: true,
        },
      ],
      timeConstraints: [
        { type: 'basicCompulsoryTime', weight: 100, active: true },
      ],
      spaceConstraints: [],
    };
    const plan = encodeProject(project, { preferFeasibleFirst: true });
    const start = plan.starts.find((s) => s.dayIndex === 0 && s.hourIndex === 0);
    expect(start).toBeTruthy();
    expect(
      plan.occupiedGroups.find(
        (g) => g.key === occupancyKey('teacher', 't-alice', 0, 0),
      )?.startKeys,
    ).toContain(start!.key);
    expect(
      plan.occupiedGroups.find(
        (g) => g.key === occupancyKey('teacher', 't-bob', 0, 0),
      )?.startKeys,
    ).toContain(start!.key);
  });

  it('does not attach a subgroup lesson to the parent group occupancy', () => {
    const base = createSampleProject();
    const project: Project = {
      ...base,
      students: [
        {
          id: 'y5',
          name: '5',
          groups: [
            {
              id: 'g5a',
              name: '5-A',
              subgroups: [{ id: 'sg5a1', name: '5-A-1' }],
            },
          ],
        },
      ],
      activities: [
        {
          id: 'sub-lesson',
          teacherIds: ['t-alice'],
          subjectId: 'sub-math',
          activityTagIds: [],
          studentSetIds: ['sg5a1'],
          duration: 1,
          active: true,
        },
      ],
      timeConstraints: [
        { type: 'basicCompulsoryTime', weight: 100, active: true },
        {
          type: 'studentsMaxGapsPerDay',
          weight: 100,
          active: true,
          studentsSetId: 'g5a',
          maxGaps: 0,
        },
      ],
      spaceConstraints: [],
    };
    const plan = encodeProject(project, { preferFeasibleFirst: true });
    const parentCovered = plan.occupiedGroups.filter(
      (g) =>
        g.key.startsWith('occ:students:g5a:') && g.startKeys.length > 0,
    );
    const childCovered = plan.occupiedGroups.filter(
      (g) =>
        g.key.startsWith('occ:students:sg5a1:') && g.startKeys.length > 0,
    );
    expect(parentCovered).toEqual([]);
    expect(childCovered.length).toBeGreaterThan(0);
  });
});

describe('max hours daily', () => {
  it('encodes hard rows under preferFeasibleFirst', () => {
    const plan = encodeProject(
      withConstraints([
        {
          type: 'studentsMaxHoursDaily',
          weight: 100,
          active: true,
          studentsSetId: 'g1a',
          maxHours: 3,
        },
      ]),
      { preferFeasibleFirst: true },
    );
    expect(plan.maxHoursConstraints.length).toBe(plan.days);
    expect(plan.maxHoursConstraints.every((c) => c.maxHours === 3)).toBe(true);
    expect(plan.warnings.some((w) => /partially enforced/i.test(w))).toBe(false);
    expect(plan.warnings).toContain(
      hoursGapsLogLine({
        hardMaxHours: plan.days,
        skippedSoftMaxHours: 0,
        hardGaps: 0,
        skippedSoftGaps: 0,
        hardPreferredStart: 0,
        skippedSoftPreferredStart: 0,
      }),
    );
  });

  it('omits soft max-hours when preferFeasibleFirst and includes them otherwise', () => {
    const project = withConstraints([
      {
        type: 'teacherMaxHoursDaily',
        weight: 90,
        active: true,
        teacherId: 't-alice',
        maxHours: 2,
      },
    ]);
    const first = encodeProject(project, { preferFeasibleFirst: true });
    expect(first.maxHoursConstraints).toEqual([]);
    expect(first.warnings.some((w) => /skipped-soft max-hours/.test(w))).toBe(
      true,
    );

    const soft = encodeProject(project, { preferFeasibleFirst: false });
    expect(soft.maxHoursConstraints.length).toBe(project.days.length);
    expect(soft.maxHoursConstraints.every((c) => c.weight === 90)).toBe(true);
  });

  it('skips inactive max-hours rows', () => {
    const plan = encodeProject(
      withConstraints([
        {
          type: 'teacherMaxHoursDaily',
          weight: 100,
          active: false,
          teacherId: 't-alice',
          maxHours: 1,
        },
      ]),
      { preferFeasibleFirst: true },
    );
    expect(plan.maxHoursConstraints).toEqual([]);
  });
});

describe('min hours daily', () => {
  it('encodes hard class rows with no empty days', () => {
    const plan = encodeProject(
      withConstraints([
        {
          type: 'studentsMinHoursDaily',
          weight: 100,
          active: true,
          studentsSetId: 'g1a',
          minHours: 6,
          allowEmptyDays: false,
        },
      ]),
      { preferFeasibleFirst: true },
    );
    expect(plan.minHoursConstraints).toHaveLength(plan.days);
    expect(
      plan.minHoursConstraints.every(
        (c) => c.minHours === 6 && !c.allowEmptyDays,
      ),
    ).toBe(true);
    expect(plan.warnings).toContain(
      hoursGapsLogLine({
        hardMaxHours: 0,
        skippedSoftMaxHours: 0,
        hardMinHours: plan.days,
        skippedSoftMinHours: 0,
        hardGaps: 0,
        skippedSoftGaps: 0,
        hardPreferredStart: 0,
        skippedSoftPreferredStart: 0,
      }),
    );
  });

  it('preserves allow-empty semantics and expands omitted teacher target', () => {
    const project = withConstraints([
      {
        type: 'teacherMinHoursDaily',
        weight: 100,
        active: true,
        minHours: 3,
        allowEmptyDays: true,
      },
    ]);
    const plan = encodeProject(project, { preferFeasibleFirst: true });
    expect(plan.minHoursConstraints).toHaveLength(
      project.teachers.length * project.days.length,
    );
    expect(
      plan.minHoursConstraints.every(
        (c) => c.minHours === 3 && c.allowEmptyDays,
      ),
    ).toBe(true);
  });

  it('omits soft rows in feasibility-first and includes them otherwise', () => {
    const project = withConstraints([
      {
        type: 'studentsMinHoursDaily',
        weight: 90,
        active: true,
        studentsSetId: 'g1a',
        minHours: 2,
        allowEmptyDays: false,
      },
    ]);
    const first = encodeProject(project, { preferFeasibleFirst: true });
    expect(first.minHoursConstraints).toEqual([]);
    expect(first.warnings).toContain(
      hoursGapsLogLine({
        hardMaxHours: 0,
        skippedSoftMaxHours: 0,
        hardMinHours: 0,
        skippedSoftMinHours: project.days.length,
        hardGaps: 0,
        skippedSoftGaps: 0,
        hardPreferredStart: 0,
        skippedSoftPreferredStart: 0,
      }),
    );

    const soft = encodeProject(project, { preferFeasibleFirst: false });
    expect(soft.minHoursConstraints).toHaveLength(project.days.length);
    expect(soft.minHoursConstraints.every((c) => c.weight === 90)).toBe(true);
  });
});

describe('gaps', () => {
  it('compacts countable hours so a break between lessons is not a gap slot', () => {
    const base = createSampleProject();
    const project: Project = {
      ...base,
      hours: [
        { id: 'h1', name: '1' },
        { id: 'h2', name: '2' },
        { id: 'h3', name: '3' },
        { id: 'h4', name: '4' },
        { id: 'h5', name: '5' },
      ],
      timeConstraints: [
        { type: 'basicCompulsoryTime', weight: 100, active: true },
        {
          type: 'breakTimes',
          weight: 100,
          active: true,
          slots: [{ dayId: 'day-mon', hourId: 'h3' }],
        },
        {
          type: 'studentsMaxGapsPerDay',
          weight: 100,
          active: true,
          studentsSetId: 'g1a',
          maxGaps: 0,
        },
      ],
    };
    const plan = encodeProject(project, { preferFeasibleFirst: true });
    const monday = plan.gapConstraints.find((c) =>
      c.days[0]?.occupiedKeys.some((k) => k.includes(':g1a:0:')),
    );
    expect(monday).toBeTruthy();
    const hours = monday!.days[0]!.occupiedKeys.map((k) =>
      Number(k.split(':').at(-1)),
    );
    expect(hours).toEqual([0, 1, 3, 4]);
    expect(monday!.maxGaps).toBe(0);
  });

  it('encodes one weekly row per teacher, not per day', () => {
    const plan = encodeProject(
      withConstraints([
        {
          type: 'teacherMaxGapsPerWeek',
          weight: 100,
          active: true,
          teacherId: 't-alice',
          maxGaps: 2,
        },
      ]),
      { preferFeasibleFirst: true },
    );
    expect(plan.gapConstraints).toHaveLength(1);
    expect(plan.gapConstraints[0]!.days).toHaveLength(2);
    expect(plan.gapConstraints[0]!.maxGaps).toBe(2);
  });

  it('omits soft gaps in feasibility-first and keeps them when optimizing', () => {
    const project = withConstraints([
      {
        type: 'studentsMaxGapsPerDay',
        weight: 95,
        active: true,
        studentsSetId: 'g1a',
        maxGaps: 0,
      },
    ]);
    const first = encodeProject(project, { preferFeasibleFirst: true });
    expect(first.gapConstraints).toEqual([]);
    const soft = encodeProject(project, { preferFeasibleFirst: false });
    expect(soft.gapConstraints.length).toBe(project.days.length);
    expect(soft.gapConstraints.every((c) => c.weight === 95)).toBe(true);
  });

  it('does not add late-hour start penalties for gap constraint types', () => {
    const project = withConstraints([
      {
        type: 'studentsMaxGapsPerDay',
        weight: 90,
        active: true,
        studentsSetId: 'g1a',
        maxGaps: 0,
      },
    ]);
    const plan = encodeProject(project, { preferFeasibleFirst: false });
    expect(plan.softPenalties).toEqual([]);
  });

  it('still emits a hard gap row when locks pin a mid-day hole', () => {
    const base = createSampleProject();
    const a1 = base.activities.find((a) => a.studentSetIds.includes('g1a'))!;
    const a2 = base.activities.find(
      (a) => a.studentSetIds.includes('g1a') && a.id !== a1.id,
    )!;
    const project: Project = {
      ...base,
      timeConstraints: [
        { type: 'basicCompulsoryTime', weight: 100, active: true },
        {
          type: 'studentsMaxGapsPerDay',
          weight: 100,
          active: true,
          studentsSetId: 'g1a',
          maxGaps: 0,
        },
      ],
      locks: [
        {
          activityId: a1.id,
          dayIndex: 0,
          hourIndex: 0,
        },
        {
          activityId: a2.id,
          dayIndex: 0,
          hourIndex: 2,
        },
      ],
    };
    const plan = encodeProject(project, { preferFeasibleFirst: true });
    expect(plan.gapConstraints.some((c) => c.maxGaps === 0)).toBe(true);
    const lockedStarts = plan.starts.filter(
      (s) => s.activityId === a1.id || s.activityId === a2.id,
    );
    expect(
      lockedStarts.every(
        (s) =>
          (s.activityId === a1.id && s.hourIndex === 0) ||
          (s.activityId === a2.id && s.hourIndex === 2),
      ),
    ).toBe(true);
  });

  it('logs encoded hard gaps for five class rows', () => {
    const ids = ['g1a', 'g1b', 'g2a', 'g2b', 'g2c'];
    const base = createSampleProject();
    const project: Project = {
      ...base,
      students: [
        {
          id: 'y1',
          name: 'Year 1',
          groups: [
            { id: 'g1a', name: '1A', subgroups: [] },
            { id: 'g1b', name: '1B', subgroups: [] },
          ],
        },
        {
          id: 'y2',
          name: 'Year 2',
          groups: [
            { id: 'g2a', name: '2A', subgroups: [] },
            { id: 'g2b', name: '2B', subgroups: [] },
            { id: 'g2c', name: '2C', subgroups: [] },
          ],
        },
      ],
      timeConstraints: [
        { type: 'basicCompulsoryTime', weight: 100, active: true },
        ...ids.map(
          (studentsSetId): TimeConstraint => ({
            type: 'studentsMaxGapsPerDay',
            weight: 100,
            active: true,
            studentsSetId,
            maxGaps: 0,
          }),
        ),
      ],
    };
    const plan = encodeProject(project, { preferFeasibleFirst: true });
    const expected = ids.length * project.days.length;
    expect(plan.gapConstraints).toHaveLength(expected);
    expect(plan.warnings).toContain(
      hoursGapsLogLine({
        hardMaxHours: 0,
        skippedSoftMaxHours: 0,
        hardGaps: expected,
        skippedSoftGaps: 0,
        hardPreferredStart: 0,
        skippedSoftPreferredStart: 0,
      }),
    );
  });
});

describe('studentsPreferredStartingHour', () => {
  it('encodes hard exactly / notBefore / notAfter from countable occupancy', () => {
    const exactly = encodeProject(
      withConstraints([
        {
          type: 'studentsPreferredStartingHour',
          weight: 100,
          active: true,
          studentsSetId: 'g1a',
          hourId: 'h1',
          mode: 'exactly',
        },
      ]),
      { preferFeasibleFirst: true },
    );
    expect(exactly.preferredStartConstraints).toHaveLength(exactly.days);
    for (let dayIndex = 0; dayIndex < exactly.days; dayIndex++) {
      const row = exactly.preferredStartConstraints[dayIndex]!;
      expect(row.mode).toBe('exactly');
      expect(row.chosenKey).toBe(occupancyKey('students', 'g1a', dayIndex, 0));
      expect(row.beforeKeys).toEqual([]);
      expect(row.atOrBeforeKeys).toEqual([
        occupancyKey('students', 'g1a', dayIndex, 0),
      ]);
      expect(row.occupiedKeys.length).toBe(exactly.hours);
    }

    const notBefore = encodeProject(
      withConstraints([
        {
          type: 'studentsPreferredStartingHour',
          weight: 100,
          active: true,
          studentsSetId: 'g1a',
          hourId: 'h3',
          mode: 'notBefore',
        },
      ]),
      { preferFeasibleFirst: true },
    );
    const nb = notBefore.preferredStartConstraints[0]!;
    expect(nb.mode).toBe('notBefore');
    expect(nb.beforeKeys).toEqual([
      occupancyKey('students', 'g1a', 0, 0),
      occupancyKey('students', 'g1a', 0, 1),
    ]);

    const notAfter = encodeProject(
      withConstraints([
        {
          type: 'studentsPreferredStartingHour',
          weight: 100,
          active: true,
          studentsSetId: 'g1a',
          hourId: 'h2',
          mode: 'notAfter',
        },
      ]),
      { preferFeasibleFirst: true },
    );
    const na = notAfter.preferredStartConstraints[0]!;
    expect(na.mode).toBe('notAfter');
    expect(na.atOrBeforeKeys).toEqual([
      occupancyKey('students', 'g1a', 0, 0),
      occupancyKey('students', 'g1a', 0, 1),
    ]);
  });

  it('keeps empty-day instances and logs counts', () => {
    const plan = encodeProject(
      withConstraints([
        {
          type: 'studentsPreferredStartingHour',
          weight: 100,
          active: true,
          studentsSetId: 'g1a',
          hourId: 'h1',
          mode: 'exactly',
        },
      ]),
      { preferFeasibleFirst: true },
    );
    expect(plan.preferredStartConstraints).toHaveLength(plan.days);
    expect(plan.warnings).toContain(
      hoursGapsLogLine({
        hardMaxHours: 0,
        skippedSoftMaxHours: 0,
        hardGaps: 0,
        skippedSoftGaps: 0,
        hardPreferredStart: plan.days,
        skippedSoftPreferredStart: 0,
      }),
    );
  });

  it('omits soft preferred-start when preferFeasibleFirst', () => {
    const project = withConstraints([
      {
        type: 'studentsPreferredStartingHour',
        weight: 90,
        active: true,
        studentsSetId: 'g1a',
        hourId: 'h1',
        mode: 'exactly',
      },
    ]);
    const first = encodeProject(project, { preferFeasibleFirst: true });
    expect(first.preferredStartConstraints).toEqual([]);
    expect(first.warnings).toContain(
      hoursGapsLogLine({
        hardMaxHours: 0,
        skippedSoftMaxHours: 0,
        hardGaps: 0,
        skippedSoftGaps: 0,
        hardPreferredStart: 0,
        skippedSoftPreferredStart: project.days.length,
      }),
    );

    const soft = encodeProject(project, { preferFeasibleFirst: false });
    expect(soft.preferredStartConstraints).toHaveLength(project.days.length);
    expect(soft.preferredStartConstraints.every((c) => c.weight === 90)).toBe(
      true,
    );
  });

  it('warns when the chosen hour is not countable', () => {
    const project = withConstraints([
      {
        type: 'breakTimes',
        weight: 100,
        active: true,
        slots: [
          { dayId: 'day-mon', hourId: 'h1' },
          { dayId: 'day-tue', hourId: 'h1' },
        ],
      },
      {
        type: 'studentsPreferredStartingHour',
        weight: 100,
        active: true,
        studentsSetId: 'g1a',
        hourId: 'h1',
        mode: 'exactly',
      },
    ]);
    const plan = encodeProject(project, { preferFeasibleFirst: true });
    expect(
      plan.warnings.some((w) =>
        /studentsPreferredStartingHour: hour h1 is not countable/.test(w),
      ),
    ).toBe(true);
    expect(plan.preferredStartConstraints[0]?.chosenKey).toBeUndefined();
  });
});
