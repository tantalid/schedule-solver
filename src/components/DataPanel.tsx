import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { flattenStudentSets } from '@/domain/schema';
import { useProjectStore } from '@/store/projectStore';

export function DataPanel() {
  const { t } = useTranslation();
  const project = useProjectStore((s) => s.project);
  const selectedActivityId = useProjectStore((s) => s.selectedActivityId);
  const setSelectedActivityId = useProjectStore((s) => s.setSelectedActivityId);

  if (!project) return null;

  const studentSets = flattenStudentSets(project.students);
  const subjectName = (id: string) =>
    project.subjects.find((s) => s.id === id)?.name ?? id;

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Section title={t('data.teachers')}>
        <SimpleTable
          headers={[t('data.name')]}
          rows={project.teachers.map((x) => [x.name])}
        />
      </Section>
      <Section title={t('data.students')}>
        <SimpleTable
          headers={[t('data.name'), 'Kind']}
          rows={studentSets.map((x) => [x.name, x.kind])}
        />
      </Section>
      <Section title={t('data.rooms')}>
        <SimpleTable
          headers={[t('data.name'), 'Capacity']}
          rows={project.rooms.map((x) => [
            x.name,
            x.capacity != null ? String(x.capacity) : '',
          ])}
        />
      </Section>
      <Section title={t('data.activities')}>
        <div className="overflow-auto max-h-80 rounded-lg border border-slate-800">
          <table className="w-full text-sm">
            <thead className="bg-slate-900 text-slate-300 sticky top-0">
              <tr>
                <th className="px-3 py-2 text-left">{t('data.select')}</th>
                <th className="px-3 py-2 text-left">{t('data.subject')}</th>
                <th className="px-3 py-2 text-left">{t('data.duration')}</th>
                <th className="px-3 py-2 text-left">{t('data.active')}</th>
              </tr>
            </thead>
            <tbody>
              {project.activities.map((a) => (
                <tr
                  key={a.id}
                  className={
                    selectedActivityId === a.id
                      ? 'bg-sky-950/50'
                      : 'odd:bg-slate-900/40'
                  }
                >
                  <td className="px-3 py-1.5">
                    <button
                      type="button"
                      className="text-sky-400 hover:text-sky-300 text-xs"
                      onClick={() =>
                        setSelectedActivityId(
                          selectedActivityId === a.id ? null : a.id,
                        )
                      }
                    >
                      {selectedActivityId === a.id ? '✓' : t('data.select')}
                    </button>
                  </td>
                  <td className="px-3 py-1.5">{subjectName(a.subjectId)}</td>
                  <td className="px-3 py-1.5">{a.duration}</td>
                  <td className="px-3 py-1.5">{a.active ? 'yes' : 'no'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>
    </div>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="space-y-2">
      <h2 className="text-sm font-medium text-slate-200">{title}</h2>
      {children}
    </section>
  );
}

function SimpleTable({
  headers,
  rows,
}: {
  headers: string[];
  rows: string[][];
}) {
  const { t } = useTranslation();
  if (rows.length === 0) {
    return <p className="text-sm text-slate-500">{t('common.none')}</p>;
  }
  return (
    <div className="overflow-auto max-h-64 rounded-lg border border-slate-800">
      <table className="w-full text-sm">
        <thead className="bg-slate-900 text-slate-300 sticky top-0">
          <tr>
            {headers.map((h) => (
              <th key={h} className="px-3 py-2 text-left font-medium">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i} className="odd:bg-slate-900/40">
              {row.map((cell, j) => (
                <td key={j} className="px-3 py-1.5 text-slate-200">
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
