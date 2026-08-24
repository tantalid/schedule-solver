import { describe, expect, it } from 'vitest';
import { createEmptyProject, projectSchema } from './schema';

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
});
