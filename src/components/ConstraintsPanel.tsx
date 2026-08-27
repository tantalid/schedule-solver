import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Plus, Trash2 } from 'lucide-react';
import { ConstraintFormDialog } from '@/components/constraints/ConstraintFormDialog';
import {
  listConstraintItems,
  removeConstraintItems,
  searchBlobForConstraint,
  summarizeConstraint,
  updateConstraintItem,
  type ConstraintListItem,
} from '@/domain/constraintForm';
import type { Project } from '@/domain/types';
import { useProjectStore } from '@/store/projectStore';
import { saveProject } from '@/storage/repo';

export function ConstraintsPanel() {
  const { t } = useTranslation();
  const project = useProjectStore((s) => s.project);
  const updateProject = useProjectStore((s) => s.updateProject);
  const [selected, setSelected] = useState(new Set<string>());
  const [filter, setFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [dialog, setDialog] = useState<
    | { mode: 'add' }
    | { mode: 'edit'; item: ConstraintListItem }
    | null
  >(null);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
    };
  }, []);

  const scheduleSave = (next: Project) => {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      void saveProject(next);
    }, 400);
  };

  const apply = (updater: (p: Project) => Project) => {
    const current = useProjectStore.getState().project;
    if (!current) return;
    const next = updater(current);
    updateProject(() => next);
    scheduleSave({
      ...next,
      meta: { ...next.meta, updatedAt: new Date().toISOString() },
    });
  };

  const items = useMemo(
    () => (project ? listConstraintItems(project) : []),
    [project],
  );

  const allLabel = t('constraints.allEntities');

  const visible = useMemo(() => {
    if (!project) return [];
    const q = filter.trim().toLowerCase();
    return items.filter((item) => {
      if (typeFilter && item.constraint.type !== typeFilter) return false;
      if (!q) return true;
      const typeLabel = t(`constraints.types.${item.constraint.type}.name`);
      return searchBlobForConstraint(
        project,
        item,
        typeLabel,
        allLabel,
      ).includes(q);
    });
  }, [items, project, filter, typeFilter, t, allLabel]);

  const typeOptions = useMemo(() => {
    const seen = new Set<string>();
    for (const item of items) seen.add(item.constraint.type);
    return [...seen].sort();
  }, [items]);

  const visibleKeys = useMemo(
    () => visible.map((item) => item.key),
    [visible],
  );
  const allVisibleSelected =
    visibleKeys.length > 0 && visibleKeys.every((k) => selected.has(k));
  const someVisibleSelected =
    visibleKeys.some((k) => selected.has(k)) && !allVisibleSelected;

  if (!project) return null;

  const deleteSelected = () => {
    if (selected.size === 0) return;
    apply((p) => removeConstraintItems(p, selected));
    setSelected(new Set());
  };

  const toggleSelectAllVisible = () => {
    setSelected((prev) => {
      if (allVisibleSelected) {
        const next = new Set(prev);
        for (const k of visibleKeys) next.delete(k);
        return next;
      }
      const next = new Set(prev);
      for (const k of visibleKeys) next.add(k);
      return next;
    });
  };

  const patchItem = (
    item: ConstraintListItem,
    patch: { weight?: number; active?: boolean },
  ) => {
    apply((p) => updateConstraintItem(p, item, patch));
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-400 max-w-2xl">
          {t('constraints.hint')}
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            className="btn-primary"
            onClick={() => setDialog({ mode: 'add' })}
          >
            <Plus className="size-4" />
            {t('constraints.add')}
          </button>
          <button
            type="button"
            disabled={selected.size === 0}
            onClick={deleteSelected}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 px-3 py-1.5 text-sm text-slate-200 hover:bg-slate-900 disabled:opacity-40"
          >
            <Trash2 className="size-3.5" />
            {t('data.deleteSelected')}
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <input
          type="search"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          placeholder={t('data.filter')}
          className="rounded-md border border-slate-700 bg-slate-950 px-2 py-1.5 text-sm text-slate-100 outline-none focus:border-sky-500"
        />
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="rounded-md border border-slate-700 bg-slate-950 px-2 py-1.5 text-sm text-slate-100 outline-none focus:border-sky-500"
        >
          <option value="">{t('constraints.filterAllTypes')}</option>
          {typeOptions.map((type) => (
            <option key={type} value={type}>
              {t(`constraints.types.${type}.name`)}
            </option>
          ))}
        </select>
      </div>

      <div className="overflow-auto rounded-lg border border-slate-800 max-h-[min(36rem,70vh)]">
        <table className="w-full text-sm border-collapse">
          <thead className="bg-slate-900 text-slate-300 sticky top-0 z-10">
            <tr>
              <th className="w-8 px-2 py-2">
                <input
                  type="checkbox"
                  className="accent-sky-500"
                  checked={allVisibleSelected}
                  ref={(el) => {
                    if (el) el.indeterminate = someVisibleSelected;
                  }}
                  disabled={visibleKeys.length === 0}
                  onChange={toggleSelectAllVisible}
                  aria-label={t('constraints.selectAll')}
                  title={t('constraints.selectAll')}
                />
              </th>
              <th className="px-3 py-2 text-left font-medium">
                {t('constraints.type')}
              </th>
              <th className="px-3 py-2 text-left font-medium">
                {t('constraints.details')}
              </th>
              <th className="px-3 py-2 text-left font-medium w-24">
                {t('constraints.weight')}
              </th>
              <th className="px-3 py-2 text-left font-medium w-24">
                {t('constraints.active')}
              </th>
            </tr>
          </thead>
          <tbody>
            {visible.length === 0 ? (
              <tr>
                <td
                  colSpan={5}
                  className="px-3 py-8 text-center text-slate-500"
                >
                  {t('common.none')}
                </td>
              </tr>
            ) : (
              visible.map((item) => {
                const typeName = t(
                  `constraints.types.${item.constraint.type}.name`,
                );
                const description = t(
                  `constraints.types.${item.constraint.type}.description`,
                );
                const details = summarizeConstraint(
                  project,
                  item.constraint,
                  allLabel,
                );
                const checked = selected.has(item.key);
                return (
                  <tr
                    key={item.key}
                    className={
                      checked ? 'bg-sky-950/40' : 'odd:bg-slate-900/40'
                    }
                  >
                    <td className="px-2 py-1.5">
                      <input
                        type="checkbox"
                        className="accent-sky-500"
                        checked={checked}
                        onChange={() => {
                          setSelected((prev) => {
                            const next = new Set(prev);
                            if (next.has(item.key)) next.delete(item.key);
                            else next.add(item.key);
                            return next;
                          });
                        }}
                        aria-label={typeName}
                      />
                    </td>
                    <td className="px-3 py-1.5 text-slate-100">
                      <span title={description}>{typeName}</span>
                    </td>
                    <td className="px-3 py-1.5">
                      <button
                        type="button"
                        className="text-left text-slate-300 hover:text-sky-300 underline-offset-2 hover:underline max-w-full"
                        onClick={() => setDialog({ mode: 'edit', item })}
                        title={t('constraints.editClickHint')}
                      >
                        {details || t('constraints.editEmptyDetails')}
                      </button>
                    </td>
                    <td className="px-3 py-1.5">
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={item.constraint.weight}
                        onChange={(e) =>
                          patchItem(item, {
                            weight: Number(e.target.value) || 0,
                          })
                        }
                        className="w-16 rounded border border-slate-700 bg-slate-950 px-1.5 py-0.5 text-slate-100"
                      />
                    </td>
                    <td className="px-3 py-1.5">
                      <input
                        type="checkbox"
                        className="accent-sky-500"
                        checked={item.constraint.active}
                        onChange={(e) =>
                          patchItem(item, { active: e.target.checked })
                        }
                      />
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {dialog?.mode === 'add' && (
        <ConstraintFormDialog
          project={project}
          onClose={() => setDialog(null)}
          onApply={(next) => apply(() => next)}
        />
      )}
      {dialog?.mode === 'edit' && (
        <ConstraintFormDialog
          key={dialog.item.key}
          project={project}
          editItem={dialog.item}
          onClose={() => setDialog(null)}
          onApply={(next) => apply(() => next)}
        />
      )}
    </div>
  );
}
