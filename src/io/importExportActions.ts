import type { Project } from '@/domain/types';
import { parseFet } from '@/import/fet/parseFet';
import { parseCsv } from '@/import/tabular/parseCsv';
import { parseXlsxWorkbook } from '@/import/tabular/parseXlsx';
import {
  defaultActivityMapping,
  mapRowsToActivities,
  projectFromTabularRows,
  projectFromWorkbook,
} from '@/import/tabular/mapRows';
import { timetableToCsv } from '@/export/toCsv';
import { timetableToXlsx } from '@/export/toXlsx';
import { timetableToHtml } from '@/export/toHtml';
import {
  downloadArrayBuffer,
  downloadText,
  openHtmlPrint,
} from '@/export/download';
import { downloadProjectFile, uploadProjectFile } from '@/storage/projectFile';
import { saveProject } from '@/storage/repo';
import type { DiagnosticMessage } from '@/store/projectStore';

export interface ImportOutcome {
  project: Project;
  diagnostics: DiagnosticMessage[];
}

export async function importProjectJson(file: File): Promise<ImportOutcome> {
  const project = await uploadProjectFile(file);
  await saveProject(project);
  return {
    project,
    diagnostics: [{ level: 'info', message: `Opened ${file.name}` }],
  };
}

export async function importFetFile(file: File): Promise<ImportOutcome> {
  const text = await file.text();
  const result = parseFet(text);
  await saveProject(result.project);
  return {
    project: result.project,
    diagnostics: [
      ...result.diagnostics.warnings.map((message) => ({
        level: 'warning' as const,
        message,
      })),
      ...result.diagnostics.unsupportedConstraints.map((u) => ({
        level: 'warning' as const,
        message: `${u.tag} × ${u.count}`,
      })),
    ],
  };
}

export async function importCsvFile(file: File): Promise<ImportOutcome> {
  const text = await file.text();
  const { headers, rows } = parseCsv(text);
  const mapped = mapRowsToActivities(
    rows,
    headers,
    defaultActivityMapping(headers),
  );
  const project = projectFromTabularRows(mapped, file.name);
  await saveProject(project);
  return {
    project,
    diagnostics: [
      {
        level: 'info',
        message: `Imported ${mapped.length} activities from CSV`,
      },
    ],
  };
}

export async function importXlsxFile(file: File): Promise<ImportOutcome> {
  const buffer = await file.arrayBuffer();
  const { mode, sheets } = await parseXlsxWorkbook(buffer);
  const project =
    mode === 'workbook'
      ? projectFromWorkbook(sheets, file.name)
      : projectFromTabularRows(
          mapRowsToActivities(
            sheets.activities.rows,
            sheets.activities.headers,
            defaultActivityMapping(sheets.activities.headers),
          ),
          file.name,
        );
  await saveProject(project);
  return {
    project,
    diagnostics: [
      {
        level: 'info',
        message:
          mode === 'workbook'
            ? `Imported workbook (${project.activities.length} activities)`
            : `Imported ${project.activities.length} activities from XLSX`,
      },
    ],
  };
}

export function exportTimetableCsv(project: Project): void {
  downloadText(
    `${project.meta.name}.csv`,
    timetableToCsv(project),
    'text/csv;charset=utf-8',
  );
}

export async function exportTimetableXlsx(project: Project): Promise<void> {
  const buf = await timetableToXlsx(project);
  downloadArrayBuffer(
    `${project.meta.name}.xlsx`,
    buf,
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  );
}

export function exportTimetableHtml(project: Project): void {
  downloadText(
    `${project.meta.name}.html`,
    timetableToHtml(project),
    'text/html;charset=utf-8',
  );
}

export function exportTimetablePrint(project: Project): void {
  openHtmlPrint(timetableToHtml(project));
}

export function exportProjectJson(project: Project): void {
  downloadProjectFile(project);
}
