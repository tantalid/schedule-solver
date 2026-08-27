import ExcelJS from 'exceljs';
import type { TabularParseResult } from './types';
import type { WorkbookSheets } from './mapRows';

function cellText(value: unknown): string {
  if (value == null) return '';
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
    return String(value).trim();
  }
  if (typeof value === 'object') {
    const v = value as { text?: string; richText?: { text: string }[]; result?: unknown };
    if (typeof v.text === 'string') return v.text.trim();
    if (Array.isArray(v.richText)) return v.richText.map((r) => r.text).join('').trim();
    if (v.result != null) return cellText(v.result);
  }
  return String(value).trim();
}

function sheetToTable(sheet: ExcelJS.Worksheet): TabularParseResult {
  const matrix: string[][] = [];
  sheet.eachRow({ includeEmpty: false }, (row) => {
    const values = row.values as unknown as Array<unknown>;
    const cells = values.slice(1).map((v) => cellText(v));
    if (cells.every((c) => !c)) return;
    matrix.push(cells);
  });
  if (matrix.length === 0) return { headers: [], rows: [] };
  const headers = matrix[0]!.map((h, i) => h || `Column${i + 1}`);
  const rows = matrix.slice(1).map((cells) => {
    const out: Record<string, string> = {};
    headers.forEach((h, i) => {
      out[h] = cells[i] ?? '';
    });
    return out;
  });
  return { headers, rows };
}

function nameColumn(table: TabularParseResult, candidates: RegExp[]): string[] {
  const header =
    table.headers.find((h) => candidates.some((re) => re.test(h))) ?? table.headers[0];
  if (!header) return [];
  return table.rows.map((r) => (r[header] ?? '').trim()).filter(Boolean);
}

export async function parseXlsx(buffer: ArrayBuffer | Uint8Array): Promise<TabularParseResult> {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(buffer as ExcelJS.Buffer);
  const sheet = workbook.worksheets[0];
  if (!sheet) return { headers: [], rows: [] };
  return sheetToTable(sheet);
}

/**
 * Parse a Schedule Solver workbook (Activities sheet) or fall back to the first sheet.
 */
export async function parseXlsxWorkbook(buffer: ArrayBuffer | Uint8Array): Promise<{
  mode: 'workbook' | 'simple';
  sheets: WorkbookSheets;
}> {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(buffer as ExcelJS.Buffer);

  const byName = new Map<string, ExcelJS.Worksheet>();
  for (const ws of workbook.worksheets) {
    byName.set(ws.name.trim().toLowerCase(), ws);
  }

  const activitiesWs = byName.get('activities');
  if (!activitiesWs) {
    const first = workbook.worksheets[0];
    return {
      mode: 'simple',
      sheets: {
        activities: first ? sheetToTable(first) : { headers: [], rows: [] },
      },
    };
  }

  const settingsTable = byName.get('settings')
    ? sheetToTable(byName.get('settings')!)
    : undefined;
  const settings: Record<string, string> = {};
  if (settingsTable) {
    const p =
      settingsTable.headers.find((h) => /parameter|ключ/i.test(h)) ??
      settingsTable.headers[0];
    const v =
      settingsTable.headers.find((h) => /value|значен/i.test(h)) ??
      settingsTable.headers[1];
    if (p && v) {
      for (const row of settingsTable.rows) {
        const key = (row[p] ?? '').trim();
        if (key) settings[key] = (row[v] ?? '').trim();
      }
    }
  }

  const daysWs = byName.get('days');
  const hoursWs = byName.get('hours');
  const teachersWs = byName.get('teachers');
  const classesWs = byName.get('classes');
  const roomsWs = byName.get('rooms');
  const subjectsWs = byName.get('subjects');

  return {
    mode: 'workbook',
    sheets: {
      settings,
      days: daysWs
        ? nameColumn(sheetToTable(daysWs), [/^name$/i, /day/i, /день/i])
        : undefined,
      hours: hoursWs
        ? nameColumn(sheetToTable(hoursWs), [/^name$/i, /hour|period|урок/i])
        : undefined,
      teachers: teachersWs
        ? nameColumn(sheetToTable(teachersWs), [/name/i, /вчител/i])
        : undefined,
      classes: classesWs
        ? nameColumn(sheetToTable(classesWs), [/name/i, /class|клас/i])
        : undefined,
      rooms: roomsWs
        ? nameColumn(sheetToTable(roomsWs), [/name/i, /room|кабінет/i])
        : undefined,
      subjects: subjectsWs
        ? nameColumn(sheetToTable(subjectsWs), [/name/i, /subject|предмет/i])
        : undefined,
      activities: sheetToTable(activitiesWs),
    },
  };
}
