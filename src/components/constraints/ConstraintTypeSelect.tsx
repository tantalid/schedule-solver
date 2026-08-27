import { useEffect, useId, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronDown } from 'lucide-react';
import {
  CONSTRAINT_TYPES,
  type ConstraintType,
} from '@/domain/constraintMeta';

interface ConstraintTypeSelectProps {
  value: ConstraintType | '';
  onChange: (value: ConstraintType | '') => void;
}

/** Custom type dropdown with native title tooltips per option. */
export function ConstraintTypeSelect({
  value,
  onChange,
}: ConstraintTypeSelectProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const listId = useId();

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const selected = CONSTRAINT_TYPES.find((m) => m.type === value);
  const selectedLabel = selected
    ? t(`constraints.types.${selected.type}.name`)
    : t('constraints.pickType');
  const selectedTitle = selected
    ? [
        t(`constraints.types.${selected.type}.description`),
        selected.alwaysHard ? t('constraints.alwaysHardNote') : '',
      ]
        .filter(Boolean)
        .join(' ')
    : undefined;

  return (
    <div className="space-y-1" ref={rootRef}>
      <span className="text-sm text-slate-300">{t('constraints.type')}</span>
      <button
        type="button"
        className="flex w-full items-center justify-between gap-2 rounded-md border border-slate-700 bg-slate-950 px-2 py-1.5 text-left text-sm text-slate-100 outline-none focus:border-sky-500"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        title={selectedTitle}
        onClick={() => setOpen((v) => !v)}
      >
        <span className={selected ? 'text-slate-100' : 'text-slate-500'}>
          {selectedLabel}
        </span>
        <ChevronDown
          className={`size-3.5 shrink-0 text-slate-400 transition-transform ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>
      {open && (
        <div
          id={listId}
          role="listbox"
          className="max-h-64 overflow-auto rounded-md border border-slate-700 bg-slate-900 py-1 shadow-lg"
        >
          {CONSTRAINT_TYPES.map((meta) => {
            const name = t(`constraints.types.${meta.type}.name`);
            const description = [
              t(`constraints.types.${meta.type}.description`),
              meta.alwaysHard ? t('constraints.alwaysHardNote') : '',
            ]
              .filter(Boolean)
              .join(' ');
            const active = value === meta.type;
            return (
              <button
                key={meta.type}
                type="button"
                role="option"
                aria-selected={active}
                title={description}
                className={`flex w-full flex-col items-start gap-0.5 px-3 py-2 text-left hover:bg-slate-800 ${
                  active ? 'bg-slate-800/80' : ''
                }`}
                onClick={() => {
                  onChange(meta.type);
                  setOpen(false);
                }}
              >
                <span className="text-sm text-slate-100">{name}</span>
                <span className="line-clamp-2 text-xs text-slate-500">
                  {description}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
