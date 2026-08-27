import { useTranslation } from 'react-i18next';
import { FilePlus2, Save, Sparkles, Upload, Download } from 'lucide-react';
import { useProjectStore } from '@/store/projectStore';
import { DropdownMenu } from '@/components/DropdownMenu';
import {
  exportProjectJson,
  exportTimetableCsv,
  exportTimetableHtml,
  exportTimetablePrint,
  exportTimetableXlsx,
  importCsvFile,
  importFetFile,
  importProjectJson,
  importXlsxFile,
} from '@/io/importExportActions';

interface HeaderProps {
  onLanguageToggle: () => void;
  language: string;
}

export function Header({ onLanguageToggle, language }: HeaderProps) {
  const { t } = useTranslation();
  const project = useProjectStore((s) => s.project);
  const newProject = useProjectStore((s) => s.newProject);
  const save = useProjectStore((s) => s.save);
  const loadSample = useProjectStore((s) => s.loadSample);
  const setProject = useProjectStore((s) => s.setProject);
  const clearDiagnostics = useProjectStore((s) => s.clearDiagnostics);
  const addDiagnostics = useProjectStore((s) => s.addDiagnostics);

  const applyImport = async (
    run: () => ReturnType<typeof importFetFile>,
  ) => {
    try {
      const outcome = await run();
      clearDiagnostics();
      setProject(outcome.project);
      addDiagnostics(outcome.diagnostics);
    } catch (err) {
      addDiagnostics([
        {
          level: 'error',
          message: err instanceof Error ? err.message : String(err),
        },
      ]);
    }
  };

  return (
    <header className="border-b border-slate-800 bg-slate-950/80 backdrop-blur sticky top-0 z-20">
      <div className="mx-auto max-w-7xl px-4 py-3 flex flex-wrap items-center gap-3 justify-between">
        <div>
          <h1 className="text-lg font-semibold tracking-tight text-slate-50">
            {t('appTitle')}
          </h1>
          <p className="text-xs text-slate-400 truncate max-w-[240px]">
            {project?.meta.name ?? '—'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            className="btn-ghost"
            onClick={() => void newProject()}
          >
            <FilePlus2 className="size-4" />
            {t('header.new')}
          </button>

          <DropdownMenu
            label={t('header.import')}
            icon={<Upload className="size-4" />}
            items={[
              {
                id: 'project',
                label: t('import.project'),
                accept: '.json,.stt.json,application/json',
                onFile: (file) => applyImport(() => importProjectJson(file)),
              },
              {
                id: 'fet',
                label: t('import.fet'),
                accept: '.fet,text/xml,application/xml',
                onFile: (file) => applyImport(() => importFetFile(file)),
              },
              {
                id: 'csv',
                label: t('import.csv'),
                accept: '.csv,text/csv',
                onFile: (file) => applyImport(() => importCsvFile(file)),
              },
              {
                id: 'xlsx',
                label: t('import.xlsx'),
                accept:
                  '.xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
                onFile: (file) => applyImport(() => importXlsxFile(file)),
              },
            ]}
          />

          <button type="button" className="btn-ghost" onClick={() => void save()}>
            <Save className="size-4" />
            {t('header.save')}
          </button>

          <DropdownMenu
            label={t('header.export')}
            icon={<Download className="size-4" />}
            items={[
              {
                id: 'project',
                label: t('export.project'),
                disabled: !project,
                onSelect: () => {
                  if (project) exportProjectJson(project);
                },
              },
              {
                id: 'csv',
                label: t('export.csv'),
                disabled: !project,
                onSelect: () => {
                  if (project) exportTimetableCsv(project);
                },
              },
              {
                id: 'xlsx',
                label: t('export.xlsx'),
                disabled: !project,
                onSelect: () => {
                  if (project) void exportTimetableXlsx(project);
                },
              },
              {
                id: 'html',
                label: t('export.html'),
                disabled: !project,
                onSelect: () => {
                  if (project) exportTimetableHtml(project);
                },
              },
              {
                id: 'print',
                label: t('export.print'),
                disabled: !project,
                onSelect: () => {
                  if (project) exportTimetablePrint(project);
                },
              },
            ]}
          />

          <button
            type="button"
            className="btn-ghost"
            onClick={() => void loadSample()}
          >
            <Sparkles className="size-4" />
            {t('header.sample')}
          </button>
          <button type="button" className="btn-ghost" onClick={onLanguageToggle}>
            {language === 'uk' ? 'EN' : 'UK'}
          </button>
        </div>
      </div>
    </header>
  );
}
