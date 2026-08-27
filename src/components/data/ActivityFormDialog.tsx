import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { X } from 'lucide-react';
import { MultiSelect } from '@/components/constraints/MultiSelect';
import {
  activityGroupToFormInput,
  appendActivitiesFromForm,
  emptyActivityFormInput,
  replaceActivityGroup,
  type ActivityFormInput,
} from '@/domain/activityForm';
import { getFlatClassOptions } from '@/domain/crud';
import type { Activity, Project } from '@/domain/types';

interface ActivityFormDialogProps {
  project: Project;
  onClose: () => void;
  onApply: (next: Project) => void;
  /** When set, dialog replaces this activity group. */
  editSiblings?: Activity[];
}

export function ActivityFormDialog({
  project,
  onClose,
  onApply,
  editSiblings,
}: ActivityFormDialogProps) {
  const { t } = useTranslation();
  const isEdit = Boolean(editSiblings && editSiblings.length > 0);

  const [form, setForm] = useState<ActivityFormInput>(() =>
    isEdit && editSiblings
      ? activityGroupToFormInput(editSiblings)
      : emptyActivityFormInput(),
  );
  const [errorKey, setErrorKey] = useState<string | null>(null);

  const subjectOptions = useMemo(
    () => project.subjects.map((x) => ({ value: x.id, label: x.name })),
    [project.subjects],
  );
  const teacherOptions = useMemo(
    () => project.teachers.map((x) => ({ value: x.id, label: x.name })),
    [project.teachers],
  );
  const classOptions = useMemo(
    () =>
      getFlatClassOptions(project).map((x) => ({
        value: x.id,
        label: x.name,
      })),
    [project],
  );

  const patchForm = (patch: Partial<ActivityFormInput>) => {
    setForm((f) => ({ ...f, ...patch }));
  };

  const onSubmit = () => {
    const result =
      isEdit && editSiblings
        ? replaceActivityGroup(project, editSiblings, form)
        : appendActivitiesFromForm(project, form);
    if (result.error) {
      setErrorKey(result.error);
      return;
    }
    onApply(result.project);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70"
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="activity-form-title"
        className="flex w-full max-w-lg max-h-[min(40rem,90vh)] flex-col rounded-lg border border-slate-700 bg-slate-900 shadow-xl"
      >
        <div className="flex items-center justify-between gap-3 border-b border-slate-800 px-4 py-3">
          <h3
            id="activity-form-title"
            className="text-sm font-medium text-slate-200"
          >
            {isEdit ? t('data.activityEditTitle') : t('data.activityAddTitle')}
          </h3>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label={t('common.close')}
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="min-h-0 flex-1 space-y-4 overflow-auto px-4 py-4">
          <p className="text-xs text-slate-500 leading-relaxed">
            {isEdit
              ? t('data.activityEditHint')
              : t('data.activityAddHint')}
          </p>

          <MultiSelect
            label={t('data.subjects')}
            options={subjectOptions}
            values={form.subjectIds}
            onChange={(subjectIds) => patchForm({ subjectIds })}
            placeholder={t('data.select')}
            hint={t('data.activityMultiExpandHint')}
          />

          <MultiSelect
            label={t('data.teachers')}
            options={teacherOptions}
            values={form.teacherIds}
            onChange={(teacherIds) => patchForm({ teacherIds })}
            placeholder={t('data.select')}
            hint={t('data.activityTeachersHint')}
          />

          <MultiSelect
            label={t('data.classes')}
            options={classOptions}
            values={form.classIds}
            onChange={(classIds) => patchForm({ classIds })}
            placeholder={t('data.select')}
            hint={t('data.activityMultiExpandHint')}
          />

          <div className="flex flex-wrap gap-4">
            <label className="space-y-1 text-sm text-slate-300">
              <span className="block">{t('data.duration')}</span>
              <input
                type="number"
                min={1}
                value={form.duration}
                onChange={(e) =>
                  patchForm({ duration: Number(e.target.value) || 1 })
                }
                className="w-24 rounded-md border border-slate-700 bg-slate-950 px-2 py-1.5"
              />
            </label>
            <label className="space-y-1 text-sm text-slate-300">
              <span className="block">{t('data.count')}</span>
              <input
                type="number"
                min={1}
                value={form.count}
                onChange={(e) =>
                  patchForm({ count: Number(e.target.value) || 1 })
                }
                className="w-24 rounded-md border border-slate-700 bg-slate-950 px-2 py-1.5"
              />
            </label>
            <label className="flex items-center gap-2 text-sm text-slate-300 pt-6">
              <input
                type="checkbox"
                className="accent-sky-500"
                checked={form.active}
                onChange={(e) => patchForm({ active: e.target.checked })}
              />
              {t('data.active')}
            </label>
          </div>

          {errorKey && (
            <p className="text-sm text-rose-400">
              {t(`data.activityErrors.${errorKey}`, {
                defaultValue: t('data.activityErrors.generic'),
              })}
            </p>
          )}
        </div>

        <div className="flex justify-end gap-2 border-t border-slate-800 px-4 py-3">
          <button type="button" className="btn-ghost" onClick={onClose}>
            {t('common.close')}
          </button>
          <button type="button" className="btn-primary" onClick={onSubmit}>
            {isEdit ? t('data.activityEditSubmit') : t('data.activityAddSubmit')}
          </button>
        </div>
      </div>
    </div>
  );
}
