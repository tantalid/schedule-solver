import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import '@/i18n';
import { Header } from '@/components/Header';
import { DataPanel } from '@/components/DataPanel';
import { ConstraintsPanel } from '@/components/ConstraintsPanel';
import { TimetablePanel } from '@/components/TimetablePanel';
import { ImportExportPanel } from '@/components/ImportExportPanel';
import { SolvePanel } from '@/components/SolvePanel';
import { useProjectStore } from '@/store/projectStore';
import i18n from '@/i18n';

type TabId = 'data' | 'constraints' | 'timetable' | 'importExport' | 'solve';

export default function App() {
  const { t } = useTranslation();
  const ready = useProjectStore((s) => s.ready);
  const init = useProjectStore((s) => s.init);
  const [tab, setTab] = useState<TabId>('data');
  const [language, setLanguage] = useState(i18n.language || 'uk');

  useEffect(() => {
    void init();
  }, [init]);

  if (!ready) {
    return (
      <main className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center">
        <p className="text-slate-400">{t('common.loading')}</p>
      </main>
    );
  }

  const tabs: { id: TabId; label: string }[] = [
    { id: 'data', label: t('tabs.data') },
    { id: 'constraints', label: t('tabs.constraints') },
    { id: 'timetable', label: t('tabs.timetable') },
    { id: 'importExport', label: t('tabs.importExport') },
    { id: 'solve', label: t('tabs.solve') },
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <Header
        language={language}
        onLanguageToggle={() => {
          const next = language === 'uk' ? 'en' : 'uk';
          void i18n.changeLanguage(next);
          setLanguage(next);
        }}
      />
      <div className="mx-auto max-w-7xl px-4 py-4">
        <nav className="flex flex-wrap gap-1 border-b border-slate-800 mb-6">
          {tabs.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`px-3 py-2 text-sm rounded-t-md transition-colors ${
                tab === item.id
                  ? 'bg-slate-900 text-sky-300 border border-b-0 border-slate-800'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
              onClick={() => setTab(item.id)}
            >
              {item.label}
            </button>
          ))}
        </nav>
        {tab === 'data' && <DataPanel />}
        {tab === 'constraints' && <ConstraintsPanel />}
        {tab === 'timetable' && <TimetablePanel />}
        {tab === 'importExport' && <ImportExportPanel />}
        {tab === 'solve' && <SolvePanel />}
      </div>
    </div>
  );
}
