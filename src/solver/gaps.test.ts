import { describe, expect, it } from 'vitest';
import { countGaps, gapFlags } from './gaps';

describe('countGaps', () => {
  it('counts mid-day holes between first and last occupied', () => {
    // hours 3,5,7 occupied in a 1–7 day → two windows
    expect(countGaps([false, false, true, false, true, false, true])).toBe(2);
  });

  it('ignores leading and trailing empty hours', () => {
    expect(countGaps([false, true, true, true, true, true, true])).toBe(0);
    expect(countGaps([true, true, true, true, true, true, false])).toBe(0);
  });

  it('returns 0 for empty or all-false days', () => {
    expect(countGaps([])).toBe(0);
    expect(countGaps([false, false, false])).toBe(0);
  });

  it('returns 0 when every countable hour is occupied', () => {
    expect(countGaps([true, true, true])).toBe(0);
  });
});

describe('gapFlags', () => {
  it('marks only interior empties', () => {
    expect(gapFlags([true, false, true])).toEqual([false, true, false]);
  });
});
