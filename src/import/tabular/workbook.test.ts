import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseXlsxWorkbook } from './parseXlsx';
import {
  defaultActivityMapping,
  mapRowsToActivities,
  projectFromWorkbook,
} from './mapRows';

describe('excel workbook import', () => {
  it('expands Count into multiple activities', () => {
    const headers = ['Subject', 'Teacher', 'Students', 'Duration', 'Count'];
    const rows = [
      {
        Subject: 'Math',
        Teacher: 'T1',
        Students: '5-A',
        Duration: '1',
        Count: '3',
      },
    ];
    const mapped = mapRowsToActivities(
      rows,
      headers,
      defaultActivityMapping(headers),
    );
    expect(mapped).toHaveLength(3);
    expect(mapped.every((r) => r.duration === 1)).toBe(true);
  });

  it('imports fixtures/excel/activities.example.xlsx workbook', async () => {
    const buf = readFileSync('fixtures/excel/activities.example.xlsx');
    const { mode, sheets } = await parseXlsxWorkbook(buf);
    expect(mode).toBe('workbook');
    const project = projectFromWorkbook(sheets, 'example');
    // 5+4+3+1+5+4 = 22 lessons
    expect(project.activities.length).toBe(22);
    expect(project.teachers.length).toBeGreaterThanOrEqual(4);
    expect(project.students[0]?.groups.map((g) => g.name).sort()).toEqual([
      '5-А',
      '6-А',
    ]);
    expect(project.days).toHaveLength(5);
    expect(project.hours).toHaveLength(6);
  });

  it('imports converted NUSH workbook', async () => {
    const buf = readFileSync('imports/nush-5-9.stt.xlsx');
    const { mode, sheets } = await parseXlsxWorkbook(buf);
    expect(mode).toBe('workbook');
    const project = projectFromWorkbook(sheets, 'nush');
    expect(project.activities.length).toBe(151);
    expect(project.students[0]?.groups).toHaveLength(5);
  });
});
