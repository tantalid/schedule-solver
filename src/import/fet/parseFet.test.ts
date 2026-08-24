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
});
