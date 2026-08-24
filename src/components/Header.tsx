import { useTranslation } from 'react-i18next';
import { FolderOpen, Save, FilePlus2, Download, Sparkles } from 'lucide-react';
import { useProjectStore } from '@/store/projectStore';

interface HeaderProps {
  onLanguageToggle: () => void;
  language: string;
}

export function Header({ onLanguageToggle, language }: HeaderProps) {
  const { t } = useTranslation();
  const project = useProjectStore((s) => s.project);
  const newProject = useProjectStore((s) => s.newProject);
  const save = useProjectStore((s) => s.save);
  const downloadFile = useProjectStore((s) => s.downloadFile);
  const openFile = useProjectStore((s) => s.openFile);
  const loadSample = useProjectStore((s) => s.loadSample);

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
          <label className="btn-ghost cursor-pointer">
            <FolderOpen className="size-4" />
            {t('header.open')}
            <input
              type="file"
              accept=".json,.stt.json,application/json"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void openFile(file);
                e.target.value = '';
              }}
            />
          </label>
          <button type="button" className="btn-ghost" onClick={() => void save()}>
            <Save className="size-4" />
            {t('header.save')}
          </button>
          <button type="button" className="btn-ghost" onClick={downloadFile}>
            <Download className="size-4" />
            {t('header.download')}
          </button>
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
