import { describe, expect, it } from 'vitest';
import { createEmptyProject, projectSchema } from './schema';
import { createSampleProject } from './sampleProject';

describe('projectSchema', () => {
  it('roundtrips an empty project', () => {
    const project = createEmptyProject('Roundtrip');
    const json = JSON.stringify(project);
    const parsed = projectSchema.parse(JSON.parse(json));
    expect(parsed.schemaVersion).toBe(1);
    expect(parsed.meta.name).toBe('Roundtrip');
    expect(parsed.days).toEqual([]);
    expect(parsed.timeConstraints.some((c) => c.type === 'basicCompulsoryTime')).toBe(
      true,
    );
    expect(parsed.spaceConstraints.some((c) => c.type === 'basicCompulsorySpace')).toBe(
      true,
    );
  });

  it('still parses a sample project without the new constraint', () => {
    const parsed = projectSchema.parse(JSON.parse(JSON.stringify(createSampleProject())));
    expect(parsed.schemaVersion).toBe(1);
    expect(
      parsed.timeConstraints.some((c) => c.type === 'studentsPreferredStartingHour'),
    ).toBe(false);
  });

  it('parses min hours daily rows and still loads files without them', () => {
    const without = projectSchema.parse(
      JSON.parse(JSON.stringify(createSampleProject())),
    );
    expect(
      without.timeConstraints.some(
        (c) =>
          c.type === 'studentsMinHoursDaily' ||
          c.type === 'teacherMinHoursDaily',
      ),
    ).toBe(false);

    const project = createSampleProject();
    project.timeConstraints.push(
      {
        type: 'studentsMinHoursDaily',
        weight: 100,
        active: true,
        studentsSetId: 'g1a',
        minHours: 6,
        allowEmptyDays: false,
      },
      {
        type: 'teacherMinHoursDaily',
        weight: 100,
        active: true,
        teacherId: 't-alice',
        minHours: 3,
        allowEmptyDays: true,
      },
    );
    const parsed = projectSchema.parse(JSON.parse(JSON.stringify(project)));
    expect(
      parsed.timeConstraints.find((c) => c.type === 'studentsMinHoursDaily'),
    ).toEqual({
      type: 'studentsMinHoursDaily',
      weight: 100,
      active: true,
      studentsSetId: 'g1a',
      minHours: 6,
      allowEmptyDays: false,
    });
    expect(
      parsed.timeConstraints.find((c) => c.type === 'teacherMinHoursDaily'),
    ).toEqual({
      type: 'teacherMinHoursDaily',
      weight: 100,
      active: true,
      teacherId: 't-alice',
      minHours: 3,
      allowEmptyDays: true,
    });
  });

  it('parses studentsPreferredStartingHour', () => {
    const project = createSampleProject();
    project.timeConstraints.push({
      type: 'studentsPreferredStartingHour',
      weight: 100,
      active: true,
      studentsSetId: 'g1a',
      hourId: 'h1',
      mode: 'exactly',
    });
    const parsed = projectSchema.parse(JSON.parse(JSON.stringify(project)));
    const row = parsed.timeConstraints.find(
      (c) => c.type === 'studentsPreferredStartingHour',
    );
    expect(row).toEqual({
      type: 'studentsPreferredStartingHour',
      weight: 100,
      active: true,
      studentsSetId: 'g1a',
      hourId: 'h1',
      mode: 'exactly',
    });
  });
});
