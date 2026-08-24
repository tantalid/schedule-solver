import ExcelJS from 'exceljs';
import type { TabularParseResult } from './types';

export async function parseXlsx(buffer: ArrayBuffer): Promise<TabularParseResult> {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(buffer);
  const sheet = workbook.worksheets[0];
  if (!sheet) {
    return { headers: [], rows: [] };
  }

  const matrix: string[][] = [];
  sheet.eachRow({ includeEmpty: false }, (row) => {
    const values = row.values as Array<string | number | undefined>;
    // exceljs row.values is 1-indexed
    const cells = values.slice(1).map((v) => (v == null ? '' : String(v).trim()));
    matrix.push(cells);
  });

  if (matrix.length === 0) {
    return { headers: [], rows: [] };
  }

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
