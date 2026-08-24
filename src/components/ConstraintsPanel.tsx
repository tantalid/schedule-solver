import { useTranslation } from 'react-i18next';
import { useProjectStore } from '@/store/projectStore';

export function ConstraintsPanel() {
  const { t } = useTranslation();
  const project = useProjectStore((s) => s.project);
  if (!project) return null;

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <section className="space-y-2">
        <h2 className="text-sm font-medium text-slate-200">
          {t('constraints.time')}
        </h2>
        <ConstraintTable
          rows={project.timeConstraints.map((c) => [
            c.type,
            String(c.weight),
            c.active ? 'yes' : 'no',
          ])}
        />
      </section>
      <section className="space-y-2">
        <h2 className="text-sm font-medium text-slate-200">
          {t('constraints.space')}
        </h2>
        <ConstraintTable
          rows={project.spaceConstraints.map((c) => [
            c.type,
            String(c.weight),
            c.active ? 'yes' : 'no',
          ])}
        />
      </section>
    </div>
  );
}

function ConstraintTable({ rows }: { rows: string[][] }) {
  const { t } = useTranslation();
  if (rows.length === 0) {
    return <p className="text-sm text-slate-500">{t('common.none')}</p>;
  }
  return (
    <div className="overflow-auto max-h-[28rem] rounded-lg border border-slate-800">
      <table className="w-full text-sm">
        <thead className="bg-slate-900 text-slate-300 sticky top-0">
          <tr>
            <th className="px-3 py-2 text-left">{t('constraints.type')}</th>
            <th className="px-3 py-2 text-left">{t('constraints.weight')}</th>
            <th className="px-3 py-2 text-left">{t('constraints.active')}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i} className="odd:bg-slate-900/40">
              {row.map((cell, j) => (
                <td key={j} className="px-3 py-1.5 font-mono text-xs text-slate-200">
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
