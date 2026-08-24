import Papa from 'papaparse';
import type { TabularParseResult } from './types';

export function parseCsv(text: string): TabularParseResult {
  const parsed = Papa.parse<Record<string, string>>(text, {
    header: true,
    skipEmptyLines: true,
    transformHeader: (h) => h.trim(),
  });
  if (parsed.errors.length) {
    const msg = parsed.errors.map((e) => e.message).join('; ');
    throw new Error(`CSV parse error: ${msg}`);
  }
  const headers = parsed.meta.fields ?? [];
  const rows = (parsed.data ?? []).map((row) => {
    const out: Record<string, string> = {};
    for (const [k, v] of Object.entries(row)) {
      out[k] = v == null ? '' : String(v).trim();
    }
    return out;
  });
  return { headers, rows };
}
