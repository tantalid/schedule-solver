import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseFet } from './parseFet';

describe('parseFet', () => {
  it('parses tiny-school.fet', () => {
    const xml = readFileSync(
      resolve(process.cwd(), 'fixtures/fet/tiny-school.fet'),
      'utf8',
    );
    const { project, diagnostics } = parseFet(xml);

    expect(project.meta.institution).toBe('Tiny School');
    expect(project.days).toHaveLength(2);
    expect(project.hours).toHaveLength(3);
    expect(project.teachers.map((t) => t.name)).toEqual(['Alice', 'Bob']);
    expect(project.activities).toHaveLength(4);
    expect(project.activities.filter((a) => !a.active)).toHaveLength(1);
    expect(
      project.timeConstraints.some((c) => c.type === 'teacherNotAvailable'),
    ).toBe(true);
    expect(
      project.spaceConstraints.some((c) => c.type === 'subjectPreferredRoom'),
    ).toBe(true);
    expect(diagnostics.warnings.some((w) => /inactive/i.test(w))).toBe(true);
  });

  it('imports FET min-hours-daily tags and does not report them unsupported', () => {
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<fet version="7.10.1">
  <Institution_Name>Min Hours School</Institution_Name>
  <Days_List><Day><Name>Monday</Name></Day></Days_List>
  <Hours_List><Hour><Name>08:00</Name></Hour></Hours_List>
  <Subjects_List><Subject><Name>Math</Name></Subject></Subjects_List>
  <Teachers_List><Teacher><Name>Alice</Name></Teacher></Teachers_List>
  <Students_List>
    <Year><Name>Y1</Name><Group><Name>9-A</Name></Group></Year>
  </Students_List>
  <Activities_List />
  <Buildings_List />
  <Rooms_List />
  <Time_Constraints_List>
    <ConstraintStudentsSetMinHoursDaily>
      <Weight_Percentage>100</Weight_Percentage>
      <Students>9-A</Students>
      <Minimum_Hours_Daily>6</Minimum_Hours_Daily>
      <Allow_Empty_Days>false</Allow_Empty_Days>
      <Active>true</Active>
    </ConstraintStudentsSetMinHoursDaily>
    <ConstraintTeacherMinHoursDaily>
      <Weight_Percentage>90</Weight_Percentage>
      <Teacher>Alice</Teacher>
      <Minimum_Hours_Daily>3</Minimum_Hours_Daily>
      <Allow_Empty_Days>true</Allow_Empty_Days>
      <Active>true</Active>
    </ConstraintTeacherMinHoursDaily>
  </Time_Constraints_List>
  <Space_Constraints_List />
</fet>`;
    const { project, diagnostics } = parseFet(xml);
    expect(
      project.timeConstraints.find((c) => c.type === 'studentsMinHoursDaily'),
    ).toEqual({
      type: 'studentsMinHoursDaily',
      weight: 100,
      active: true,
      studentsSetId: 'group:9-A',
      minHours: 6,
      allowEmptyDays: false,
    });
    expect(
      project.timeConstraints.find((c) => c.type === 'teacherMinHoursDaily'),
    ).toEqual({
      type: 'teacherMinHoursDaily',
      weight: 90,
      active: true,
      teacherId: 'teacher:Alice',
      minHours: 3,
      allowEmptyDays: true,
    });
    expect(
      diagnostics.unsupportedConstraints.some((d) =>
        d.tag.includes('MinHoursDaily'),
      ),
    ).toBe(false);
  });
});
