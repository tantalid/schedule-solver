import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Play, Square } from 'lucide-react';
import { solveTimetable, type SolveHandle } from '@/solver/client';
import { useProjectStore } from '@/store/projectStore';

export function SolvePanel() {
  const { t } = useTranslation();
  const project = useProjectStore((s) => s.project);
  const setTimetable = useProjectStore((s) => s.setTimetable);
  const [maxTime, setMaxTime] = useState(30);
  const [logs, setLogs] = useState<string[]>([]);
  const [running, setRunning] = useState(false);
  const handleRef = useRef<SolveHandle | null>(null);

  if (!project) return null;

  const append = (line: string) =>
    setLogs((prev) => [...prev.slice(-400), line]);

  const onGenerate = () => {
    setLogs([]);
    setRunning(true);
    const handle = solveTimetable(
      project,
      { maxTimeInSeconds: maxTime, preferFeasibleFirst: true, numWorkers: 1 },
      (event) => {
        if (event.type === 'log' || event.type === 'progress') {
          append(event.message);
        } else if (event.type === 'error') {
          append(`ERROR: ${event.message}`);
        }
      },
    );
    handleRef.current = handle;
    void handle.promise.then((result) => {
      setRunning(false);
      handleRef.current = null;
      append(result.message ?? result.status);
      if (result.ok) {
        setTimetable(result.assignments);
        append(t('solve.success'));
      } else {
        append(t('solve.failed'));
      }
    });
  };

  return (
    <div className="space-y-4 max-w-3xl">
      <h2 className="text-sm font-medium text-slate-200">{t('solve.title')}</h2>
      <div className="flex flex-wrap items-end gap-3">
        <label className="text-sm text-slate-300 space-y-1">
          <span className="block">{t('solve.timeLimit')}</span>
          <input
            type="number"
            min={1}
            max={600}
            value={maxTime}
            onChange={(e) => setMaxTime(Number(e.target.value) || 30)}
            className="w-28 rounded-md border border-slate-700 bg-slate-900 px-2 py-1.5"
          />
        </label>
        <button
          type="button"
          className="btn-primary"
          disabled={running}
          onClick={onGenerate}
        >
          <Play className="size-4" />
          {t('solve.generate')}
        </button>
        <button
          type="button"
          className="btn-ghost"
          disabled={!running}
          onClick={() => handleRef.current?.cancel()}
        >
          <Square className="size-4" />
          {t('solve.cancel')}
        </button>
      </div>
      <div className="space-y-1">
        <h3 className="text-xs uppercase tracking-wide text-slate-500">
          {t('solve.log')}
        </h3>
        <pre className="h-72 overflow-auto rounded-lg border border-slate-800 bg-slate-950 p-3 text-xs text-slate-300 whitespace-pre-wrap">
          {logs.join('\n') || '—'}
        </pre>
      </div>
    </div>
  );
}
