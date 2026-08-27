import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { X } from 'lucide-react';
import { ConstraintTypeSelect } from '@/components/constraints/ConstraintTypeSelect';
import { MultiSelect } from '@/components/constraints/MultiSelect';
import {
  activityRefOptions,
  appendConstraints,
  buildConstraintsFromForm,
  findEditGroupItems,
  mergeConstraintsToFormInput,
  replaceConstraintGroup,
  type ConstraintFormInput,
  type ConstraintListItem,
} from '@/domain/constraintForm';
import {
  CONSTRAINT_TYPE_BY_ID,
  type ConstraintType,
} from '@/domain/constraintMeta';
import { getFlatClassOptions } from '@/domain/crud';
import type { PreferredStartMode, Project } from '@/domain/types';

interface ConstraintFormDialogProps {
  project: Project;
  onClose: () => void;
  onApply: (next: Project) => void;
  /** When set, dialog edits this row instead of appending. */
  editItem?: ConstraintListItem;
}

type FormState = Omit<ConstraintFormInput, 'type'> & {
  type: ConstraintType | '';
};

const emptyForm = (): FormState => ({
  type: '',
  weight: 100,
  active: true,
  teacherIds: [],
  classIds: [],
  subjectIds: [],
  roomIds: [],
  activityRefs: [],
  dayIds: [],
  hourIds: [],
  value: 1,
  startMode: 'exactly',
  allowEmptyDays: false,
});

export function ConstraintFormDialog({
  project,
  onClose,
  onApply,
  editItem,
}: ConstraintFormDialogProps) {
  const { t } = useTranslation();
  const isEdit = Boolean(editItem);
  const editGroup = useMemo(
    () => (editItem ? findEditGroupItems(project, editItem) : []),
    [editItem, project],
  );

  const [form, setForm] = useState<FormState>(() => {
    if (editItem) {
      const group = findEditGroupItems(project, editItem);
      return mergeConstraintsToFormInput(
        project,
        group.map((g) => g.constraint),
      );
    }
    return emptyForm();
  });
  const [errorKey, setErrorKey] = useState<string | null>(null);

  const meta = form.type ? CONSTRAINT_TYPE_BY_ID.get(form.type) : undefined;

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
  const subjectOptions = useMemo(
    () => project.subjects.map((x) => ({ value: x.id, label: x.name })),
    [project.subjects],
  );
  const roomOptions = useMemo(
    () => project.rooms.map((x) => ({ value: x.id, label: x.name })),
    [project.rooms],
  );
  const activityOptions = useMemo(
    () => activityRefOptions(project),
    [project],
  );
  const dayOptions = useMemo(
    () => project.days.map((x) => ({ value: x.id, label: x.name })),
    [project.days],
  );
  const hourOptions = useMemo(
    () => project.hours.map((x) => ({ value: x.id, label: x.name })),
    [project.hours],
  );

  const setType = (type: ConstraintType | '') => {
    if (isEdit) return;
    setErrorKey(null);
    const nextMeta = type ? CONSTRAINT_TYPE_BY_ID.get(type) : undefined;
    setForm({
      ...emptyForm(),
      type,
      weight: 100,
      value: nextMeta?.valueKind === 'maxGaps' ? 0 : 1,
    });
  };

  const patchForm = (patch: Partial<FormState>) => {
    setForm((f) => {
      const next = { ...f, ...patch };
      if (
        patch.dayIds !== undefined ||
        patch.hourIds !== undefined
      ) {
        delete next.slotsOverride;
      }
      return next;
    });
  };

  const onSubmit = () => {
    if (!form.type) {
      setErrorKey('typeRequired');
      return;
    }
    const input: ConstraintFormInput = { ...form, type: form.type };
    const built = buildConstraintsFromForm(project, input);
    if (built.error) {
      setErrorKey(built.error);
      return;
    }
    if (built.time.length === 0 && built.space.length === 0) {
      setErrorKey('nothingToAdd');
      return;
    }
    if (editItem) {
      const group =
        editGroup.length > 0
          ? editGroup
          : findEditGroupItems(project, editItem);
      onApply(replaceConstraintGroup(project, group, built));
    } else {
      onApply(appendConstraints(project, built));
    }
    onClose();
  };

  const fields = meta?.fields ?? [];
  const multi = new Set(meta?.multiFields ?? []);
  const valueLabel =
    meta?.valueKind === 'maxHours'
      ? t('constraints.valueMaxHours')
      : meta?.valueKind === 'minHours'
        ? t('constraints.valueMinHours')
        : meta?.valueKind === 'maxGaps'
          ? t('constraints.valueMaxGaps')
          : meta?.valueKind === 'minDays'
            ? t('constraints.valueMinDays')
            : t('constraints.value');

  const entityHint = isEdit
    ? t('constraints.editMultiHint')
    : meta?.emptyEntityMeansAll
      ? t('constraints.emptyMeansAll')
      : t('constraints.multiSelectHint');

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70"
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="constraint-form-title"
        className="flex w-full max-w-lg max-h-[min(40rem,90vh)] flex-col rounded-lg border border-slate-700 bg-slate-900 shadow-xl"
      >
        <div className="flex items-center justify-between gap-3 border-b border-slate-800 px-4 py-3">
          <h3
            id="constraint-form-title"
            className="text-sm font-medium text-slate-200"
          >
            {isEdit ? t('constraints.editTitle') : t('constraints.addTitle')}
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
          {isEdit && meta ? (
            <div className="space-y-1">
              <span className="text-sm text-slate-300">
                {t('constraints.type')}
              </span>
              <p
                className="rounded-md border border-slate-800 bg-slate-950/60 px-2 py-1.5 text-sm text-slate-100"
                title={t(`constraints.types.${meta.type}.description`)}
              >
                {t(`constraints.types.${meta.type}.name`)}
              </p>
              <p className="text-xs text-slate-500">
                {t('constraints.editTypeLocked')}
              </p>
            </div>
          ) : (
            <ConstraintTypeSelect value={form.type} onChange={setType} />
          )}

          {isEdit && (
            <p className="text-xs text-slate-500 leading-relaxed">
              {editGroup.length > 1
                ? t('constraints.editGroupHint', { count: editGroup.length })
                : t('constraints.editHint')}
            </p>
          )}

          {meta && (
            <>
              <div className="flex flex-wrap gap-4">
                {!meta.alwaysHard && (
                  <label className="space-y-1 text-sm text-slate-300">
                    <span className="block">{t('constraints.weight')}</span>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={form.weight}
                      onChange={(e) =>
                        patchForm({ weight: Number(e.target.value) || 0 })
                      }
                      className="w-24 rounded-md border border-slate-700 bg-slate-950 px-2 py-1.5"
                    />
                  </label>
                )}
                <label className="flex items-center gap-2 text-sm text-slate-300 pt-6">
                  <input
                    type="checkbox"
                    className="accent-sky-500"
                    checked={form.active}
                    onChange={(e) => patchForm({ active: e.target.checked })}
                  />
                  {t('constraints.active')}
                </label>
              </div>

              {fields.includes('teacher') && (
                <MultiSelect
                  label={t('data.teachers')}
                  options={teacherOptions}
                  values={form.teacherIds}
                  onChange={(teacherIds) => patchForm({ teacherIds })}
                  placeholder={
                    meta.emptyEntityMeansAll
                      ? t('constraints.allEntities')
                      : t('data.select')
                  }
                  hint={multi.has('teacher') ? entityHint : undefined}
                />
              )}

              {fields.includes('class') && (
                <MultiSelect
                  label={t('data.classes')}
                  options={classOptions}
                  values={form.classIds}
                  onChange={(classIds) => patchForm({ classIds })}
                  placeholder={
                    meta.emptyEntityMeansAll
                      ? t('constraints.allEntities')
                      : t('data.select')
                  }
                  hint={multi.has('class') ? entityHint : undefined}
                />
              )}

              {fields.includes('subject') && (
                <MultiSelect
                  label={t('data.subjects')}
                  options={subjectOptions}
                  values={form.subjectIds}
                  onChange={(subjectIds) => patchForm({ subjectIds })}
                  placeholder={t('data.select')}
                  hint={multi.has('subject') ? entityHint : undefined}
                />
              )}

              {fields.includes('room') && (
                <MultiSelect
                  label={t('data.rooms')}
                  options={roomOptions}
                  values={form.roomIds}
                  onChange={(roomIds) => patchForm({ roomIds })}
                  placeholder={t('data.select')}
                  hint={
                    meta.mergeRooms
                      ? t('constraints.mergeRoomsHint')
                      : multi.has('room')
                        ? entityHint
                        : undefined
                  }
                />
              )}

              {fields.includes('activity') && (
                <MultiSelect
                  label={t('data.activities')}
                  options={activityOptions}
                  values={form.activityRefs}
                  onChange={(activityRefs) => patchForm({ activityRefs })}
                  placeholder={t('data.select')}
                  hint={multi.has('activity') ? entityHint : undefined}
                />
              )}

              {fields.includes('day') && (
                <MultiSelect
                  label={t('data.days')}
                  options={dayOptions}
                  values={form.dayIds}
                  onChange={(dayIds) => patchForm({ dayIds })}
                  placeholder={t('data.select')}
                  hint={
                    form.slotsOverride?.length
                      ? t('constraints.slotsEditHint')
                      : t('constraints.slotsHint')
                  }
                />
              )}

              {fields.includes('hour') && fields.includes('day') && (
                <MultiSelect
                  label={t('data.hours')}
                  options={hourOptions}
                  values={form.hourIds}
                  onChange={(hourIds) => patchForm({ hourIds })}
                  placeholder={t('data.select')}
                />
              )}

              {fields.includes('hour') && !fields.includes('day') && (
                <label className="block space-y-1 text-sm text-slate-300">
                  <span className="block">{t('data.hours')}</span>
                  <select
                    value={form.hourIds[0] ?? ''}
                    onChange={(e) =>
                      patchForm({
                        hourIds: e.target.value ? [e.target.value] : [],
                      })
                    }
                    className="w-full rounded-md border border-slate-700 bg-slate-950 px-2 py-1.5"
                  >
                    <option value="">{t('data.select')}</option>
                    {hourOptions.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </label>
              )}

              {fields.includes('startMode') && (
                <label className="block space-y-1 text-sm text-slate-300">
                  <span className="block">{t('constraints.startMode')}</span>
                  <select
                    value={form.startMode ?? 'exactly'}
                    onChange={(e) =>
                      patchForm({
                        startMode: e.target.value as PreferredStartMode,
                      })
                    }
                    className="w-full rounded-md border border-slate-700 bg-slate-950 px-2 py-1.5"
                  >
                    <option value="exactly">
                      {t('constraints.startModeExactly')}
                    </option>
                    <option value="notBefore">
                      {t('constraints.startModeNotBefore')}
                    </option>
                    <option value="notAfter">
                      {t('constraints.startModeNotAfter')}
                    </option>
                  </select>
                </label>
              )}

              {fields.includes('value') && (
                <label className="block space-y-1 text-sm text-slate-300">
                  <span className="block">{valueLabel}</span>
                  <input
                    type="number"
                    min={0}
                    value={form.value}
                    onChange={(e) =>
                      patchForm({ value: Number(e.target.value) || 0 })
                    }
                    className="w-28 rounded-md border border-slate-700 bg-slate-950 px-2 py-1.5"
                  />
                </label>
              )}

              {fields.includes('allowEmptyDays') && (
                <label className="flex items-center gap-2 text-sm text-slate-300">
                  <input
                    type="checkbox"
                    className="accent-sky-500"
                    checked={form.allowEmptyDays ?? false}
                    onChange={(e) =>
                      patchForm({ allowEmptyDays: e.target.checked })
                    }
                  />
                  {t('constraints.allowEmptyDays')}
                </label>
              )}
            </>
          )}

          {errorKey && (
            <p className="text-sm text-rose-400">
              {t(`constraints.errors.${errorKey}`, {
                defaultValue: t('constraints.errors.generic'),
              })}
            </p>
          )}
        </div>

        <div className="flex justify-end gap-2 border-t border-slate-800 px-4 py-3">
          <button type="button" className="btn-ghost" onClick={onClose}>
            {t('common.close')}
          </button>
          <button
            type="button"
            className="btn-primary"
            disabled={!form.type}
            onClick={onSubmit}
          >
            {isEdit ? t('constraints.editSubmit') : t('constraints.addSubmit')}
          </button>
        </div>
      </div>
    </div>
  );
}

/** @deprecated Use ConstraintFormDialog */
export const ConstraintAddDialog = ConstraintFormDialog;
