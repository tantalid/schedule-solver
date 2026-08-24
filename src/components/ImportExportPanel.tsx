import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { parseFet } from '@/import/fet/parseFet';
import { parseCsv } from '@/import/tabular/parseCsv';
import { parseXlsx } from '@/import/tabular/parseXlsx';
import {
  mapRowsToActivities,
  projectFromTabularRows,
} from '@/import/tabular/mapRows';
import { timetableToCsv } from '@/export/toCsv';
import { timetableToXlsx } from '@/export/toXlsx';
import { timetableToHtml } from '@/export/toHtml';
import {
  downloadArrayBuffer,
  downloadText,
  openHtmlPrint,
} from '@/export/download';
import { useProjectStore } from '@/store/projectStore';
import { saveProject } from '@/storage/repo';

interface LocalDiagnostics {
  unsupportedConstraints: { tag: string; count: number }[];
  warnings: string[];
}

export function ImportExportPanel() {
  const { t } = useTranslation();
  const project = useProjectStore((s) => s.project);
  const setProject = useProjectStore((s) => s.setProject);
  const addDiagnostics = useProjectStore((s) => s.addDiagnostics);
  const clearDiagnostics = useProjectStore((s) => s.clearDiagnostics);
  const [diag, setDiag] = useState<LocalDiagnostics | null>(null);

  if (!project) return null;

  const applyImported = async (
    next: typeof project,
    diagnostics: LocalDiagnostics,
  ) => {
    clearDiagnostics();
    setDiag(diagnostics);
    addDiagnostics([
      ...diagnostics.warnings.map((message) => ({
        level: 'warning' as const,
        message,
      })),
      ...diagnostics.unsupportedConstraints.map((u) => ({
        level: 'warning' as const,
        message: `${u.tag} × ${u.count}`,
      })),
    ]);
    setProject(next);
    await saveProject(next);
  };

  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <section className="space-y-3">
        <h2 className="text-sm font-medium text-slate-200">{t('import.title')}</h2>
        <div className="flex flex-wrap gap-2">
          <FileButton
            label={t('import.fet')}
            accept=".fet,text/xml,application/xml"
            onFile={async (file) => {
              const text = await file.text();
              const result = parseFet(text);
              await applyImported(result.project, result.diagnostics);
            }}
          />
          <FileButton
            label={t('import.csv')}
            accept=".csv,text/csv"
            onFile={async (file) => {
              const text = await file.text();
              const { headers, rows } = parseCsv(text);
              const mapped = mapRowsToActivities(rows, headers, {
                subject: headers.find((h) => /subject|предмет/i.test(h)) ?? 0,
                teacher: headers.find((h) => /teacher|вчител/i.test(h)) ?? 1,
                students:
                  headers.find((h) => /student|group|груп/i.test(h)) ?? 2,
                duration: headers.find((h) => /duration|тривал/i.test(h)),
              });
              const next = projectFromTabularRows(mapped, file.name);
              await applyImported(next, {
                unsupportedConstraints: [],
                warnings: [`Imported ${mapped.length} rows from CSV`],
              });
            }}
          />
          <FileButton
            label={t('import.xlsx')}
            accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            onFile={async (file) => {
              const buffer = await file.arrayBuffer();
              const { headers, rows } = await parseXlsx(buffer);
              const mapped = mapRowsToActivities(rows, headers, {
                subject: headers.find((h) => /subject|предмет/i.test(h)) ?? 0,
                teacher: headers.find((h) => /teacher|вчител/i.test(h)) ?? 1,
                students:
                  headers.find((h) => /student|group|груп/i.test(h)) ?? 2,
                duration: headers.find((h) => /duration|тривал/i.test(h)),
              });
              const next = projectFromTabularRows(mapped, file.name);
              await applyImported(next, {
                unsupportedConstraints: [],
                warnings: [`Imported ${mapped.length} rows from XLSX`],
              });
            }}
          />
        </div>

        {diag && (
          <div className="rounded-lg border border-slate-800 bg-slate-900/50 p-3 space-y-2 text-sm">
            <h3 className="font-medium text-slate-200">
              {t('import.diagnostics')}
            </h3>
            {diag.unsupportedConstraints.length > 0 && (
              <div>
                <p className="text-slate-400 mb-1">{t('import.unsupported')}</p>
                <ul className="space-y-0.5 max-h-40 overflow-auto font-mono text-xs text-amber-200/90">
                  {diag.unsupportedConstraints.map((u) => (
                    <li key={u.tag}>
                      {u.tag}: {u.count}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {diag.warnings.length > 0 && (
              <div>
                <p className="text-slate-400 mb-1">{t('import.warnings')}</p>
                <ul className="space-y-0.5 max-h-40 overflow-auto text-xs text-slate-300">
                  {diag.warnings.map((w, i) => (
                    <li key={i}>{w}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-medium text-slate-200">{t('export.title')}</h2>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className="btn-ghost"
            onClick={() =>
              downloadText(
                `${project.meta.name}.csv`,
                timetableToCsv(project),
                'text/csv;charset=utf-8',
              )
            }
          >
            {t('export.csv')}
          </button>
          <button
            type="button"
            className="btn-ghost"
            onClick={() => {
              void timetableToXlsx(project).then((buf) =>
                downloadArrayBuffer(
                  `${project.meta.name}.xlsx`,
                  buf,
                  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
                ),
              );
            }}
          >
            {t('export.xlsx')}
          </button>
          <button
            type="button"
            className="btn-ghost"
            onClick={() =>
              downloadText(
                `${project.meta.name}.html`,
                timetableToHtml(project),
                'text/html;charset=utf-8',
              )
            }
          >
            {t('export.html')}
          </button>
          <button
            type="button"
            className="btn-ghost"
            onClick={() => openHtmlPrint(timetableToHtml(project))}
          >
            {t('export.print')}
          </button>
        </div>
      </section>
    </div>
  );
}

function FileButton({
  label,
  accept,
  onFile,
}: {
  label: string;
  accept: string;
  onFile: (file: File) => Promise<void>;
}) {
  return (
    <label className="btn-ghost cursor-pointer">
      {label}
      <input
        type="file"
        accept={accept}
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void onFile(file);
          e.target.value = '';
        }}
      />
    </label>
  );
}
