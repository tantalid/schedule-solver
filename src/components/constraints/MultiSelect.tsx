import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronDown } from 'lucide-react';

export interface MultiSelectOption {
  value: string;
  label: string;
}

interface MultiSelectProps {
  label: string;
  options: MultiSelectOption[];
  values: string[];
  onChange: (values: string[]) => void;
  placeholder?: string;
  hint?: string;
}

export function MultiSelect({
  label,
  options,
  values,
  onChange,
  placeholder = '—',
  hint,
}: MultiSelectProps) {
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

  const selectedLabels = useMemo(() => {
    const map = new Map(options.map((o) => [o.value, o.label]));
    return values.map((v) => map.get(v) ?? v).filter(Boolean);
  }, [options, values]);

  const allSelected =
    options.length > 0 && options.every((o) => values.includes(o.value));

  const toggle = (value: string) => {
    if (values.includes(value)) {
      onChange(values.filter((v) => v !== value));
    } else {
      onChange([...values, value]);
    }
  };

  const selectAll = () => {
    onChange(options.map((o) => o.value));
  };

  const clearAll = () => {
    onChange([]);
  };

  const summary =
    selectedLabels.length === 0
      ? placeholder
      : selectedLabels.length <= 2
        ? selectedLabels.join(', ')
        : `${selectedLabels.slice(0, 2).join(', ')} +${selectedLabels.length - 2}`;

  return (
    <div className="space-y-1" ref={rootRef}>
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-sm text-slate-300">{label}</span>
        <div className="flex items-center gap-2">
          {options.length > 0 && !allSelected && (
            <button
              type="button"
              className="text-xs text-slate-500 hover:text-slate-300"
              onClick={selectAll}
            >
              {t('common.selectAll')}
            </button>
          )}
          {values.length > 0 && (
            <button
              type="button"
              className="text-xs text-slate-500 hover:text-slate-300"
              onClick={clearAll}
            >
              {t('common.clear')}
            </button>
          )}
        </div>
      </div>
      <button
        type="button"
        className="flex w-full items-center justify-between gap-2 rounded-md border border-slate-700 bg-slate-950 px-2 py-1.5 text-left text-sm text-slate-100 outline-none focus:border-sky-500"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen((v) => !v)}
      >
        <span
          className={
            selectedLabels.length === 0 ? 'text-slate-500' : 'text-slate-100'
          }
        >
          {summary}
        </span>
        <ChevronDown
          className={`size-3.5 shrink-0 text-slate-400 transition-transform ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>
      {hint && <p className="text-xs text-slate-500">{hint}</p>}
      {open && (
        <div
          id={listId}
          role="listbox"
          aria-multiselectable
          className="max-h-48 overflow-auto rounded-md border border-slate-700 bg-slate-900 py-1 shadow-lg"
        >
          {options.length === 0 ? (
            <p className="px-3 py-2 text-sm text-slate-500">—</p>
          ) : (
            <>
              <button
                type="button"
                className="flex w-full items-center gap-2 border-b border-slate-800 px-3 py-1.5 text-left text-xs text-sky-400 hover:bg-slate-800"
                onClick={() => {
                  if (allSelected) clearAll();
                  else selectAll();
                }}
              >
                <input
                  type="checkbox"
                  className="accent-sky-500 pointer-events-none"
                  checked={allSelected}
                  readOnly
                  tabIndex={-1}
                />
                {allSelected
                  ? t('common.clear')
                  : t('common.selectAll')}
              </button>
              {options.map((opt) => {
                const checked = values.includes(opt.value);
                return (
                  <label
                    key={opt.value}
                    role="option"
                    aria-selected={checked}
                    className="flex cursor-pointer items-center gap-2 px-3 py-1.5 text-sm text-slate-200 hover:bg-slate-800"
                  >
                    <input
                      type="checkbox"
                      className="accent-sky-500"
                      checked={checked}
                      onChange={() => toggle(opt.value)}
                    />
                    <span className="truncate">{opt.label}</span>
                  </label>
                );
              })}
            </>
          )}
        </div>
      )}
    </div>
  );
}
