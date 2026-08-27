import {
  useEffect,
  useId,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { ChevronDown } from 'lucide-react';

export interface DropdownItem {
  id: string;
  label: string;
  /** If set, renders a hidden file input instead of a click action. */
  accept?: string;
  onFile?: (file: File) => void | Promise<void>;
  onSelect?: () => void | Promise<void>;
  disabled?: boolean;
}

interface DropdownMenuProps {
  label: string;
  icon?: ReactNode;
  items: DropdownItem[];
  align?: 'left' | 'right';
}

export function DropdownMenu({
  label,
  icon,
  items,
  align = 'right',
}: DropdownMenuProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const menuId = useId();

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

  return (
    <div className="relative" ref={rootRef}>
      <button
        type="button"
        className="btn-ghost"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((v) => !v)}
      >
        {icon}
        {label}
        <ChevronDown className={`size-3.5 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div
          id={menuId}
          role="menu"
          className={`absolute z-30 mt-1 min-w-[12rem] rounded-md border border-slate-700 bg-slate-900 py-1 shadow-lg ${
            align === 'right' ? 'right-0' : 'left-0'
          }`}
        >
          {items.map((item) =>
            item.accept && item.onFile ? (
              <label
                key={item.id}
                role="menuitem"
                className={`flex cursor-pointer items-center px-3 py-2 text-sm text-slate-200 hover:bg-slate-800 ${
                  item.disabled ? 'pointer-events-none opacity-50' : ''
                }`}
              >
                {item.label}
                <input
                  type="file"
                  accept={item.accept}
                  className="hidden"
                  disabled={item.disabled}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.target.value = '';
                    setOpen(false);
                    if (file) void item.onFile?.(file);
                  }}
                />
              </label>
            ) : (
              <button
                key={item.id}
                type="button"
                role="menuitem"
                className="flex w-full items-center px-3 py-2 text-left text-sm text-slate-200 hover:bg-slate-800 disabled:opacity-50"
                disabled={item.disabled}
                onClick={() => {
                  setOpen(false);
                  void item.onSelect?.();
                }}
              >
                {item.label}
              </button>
            ),
          )}
        </div>
      )}
    </div>
  );
}
