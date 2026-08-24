import { describe, expect, it } from 'vitest';
import { createSampleProject } from '@/domain/sampleProject';
import { encodeProject } from './encode';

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
  });
});
