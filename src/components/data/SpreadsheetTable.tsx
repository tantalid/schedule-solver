import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type ClipboardEvent,
} from 'react';

export interface SpreadsheetOption {
  value: string;
  label: string;
}

export interface SpreadsheetColumn {
  id: string;
  header: string;
  width?: string;
  /** text = free edit; select = dropdown (stores option.value, shows option.label) */
  kind?: 'text' | 'number' | 'bool' | 'select';
  options?: SpreadsheetOption[];
  /** Click header to reorder rows by this column. */
  sortable?: boolean;
  /** Display-only; not editable or pasteable. */
  readOnly?: boolean;
}

export interface SpreadsheetTableProps {
  columns: SpreadsheetColumn[];
  rows: string[][];
  onChange: (rows: string[][]) => void;
  /** Global filter across all columns (legacy). */
  filter?: string;
  /** Per-column filter text keyed by column id. */
  columnFilters?: Record<string, string>;
  onColumnFiltersChange?: (filters: Record<string, string>) => void;
  /** Keep one blank trailing row for quick append (default true). */
  trailingEmptyRow?: boolean;
  selectedRows?: Set<number>;
  onSelectedRowsChange?: (selected: Set<number>) => void;
  className?: string;
  maxHeightClass?: string;
}

function labelForValue(
  columns: SpreadsheetColumn[],
  colIndex: number,
  value: string,
): string {
  const col = columns[colIndex];
  if (!col || col.kind !== 'select' || !col.options) return value;
  if (!value) return '';
  return col.options.find((o) => o.value === value)?.label ?? value;
}

function resolveSelectPaste(
  col: SpreadsheetColumn | undefined,
  raw: string,
): string {
  if (!col || col.kind !== 'select' || !col.options) return raw;
  const trimmed = raw.trim();
  if (!trimmed) return '';
  const byValue = col.options.find((o) => o.value === trimmed);
  if (byValue) return byValue.value;
  const lower = trimmed.toLowerCase();
  const byLabel = col.options.find((o) => o.label.toLowerCase() === lower);
  return byLabel?.value ?? '';
}

function parseClipboard(text: string): string[][] {
  const normalized = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  if (!normalized.trim()) return [];
  return normalized.split('\n').map((line) => line.split('\t'));
}

function ensureWidth(row: string[], cols: number): string[] {
  const next = row.slice(0, cols);
  while (next.length < cols) next.push('');
  return next;
}

function isRowEmpty(row: string[]): boolean {
  return row.every((c) => !c.trim());
}

function withTrailingEmpty(rows: string[][], cols: number): string[][] {
  const normalized = rows.map((r) => ensureWidth(r, cols));
  if (normalized.length === 0 || !isRowEmpty(normalized[normalized.length - 1]!)) {
    normalized.push(Array.from({ length: cols }, () => ''));
  }
  return normalized;
}

function stripTrailingEmpty(rows: string[][]): string[][] {
  const next = [...rows];
  while (next.length > 0 && isRowEmpty(next[next.length - 1]!)) {
    next.pop();
  }
  return next;
}

type SortDir = 'asc' | 'desc';

function compareSortValues(a: string, b: string): number {
  const na = Number(a);
  const nb = Number(b);
  if (a.trim() !== '' && b.trim() !== '' && Number.isFinite(na) && Number.isFinite(nb)) {
    return na - nb;
  }
  return a.localeCompare(b, undefined, { sensitivity: 'base', numeric: true });
}

function sortRowsByColumn(
  rows: string[][],
  columns: SpreadsheetColumn[],
  colIndex: number,
  dir: SortDir,
): string[][] {
  const factor = dir === 'asc' ? 1 : -1;
  return [...rows].sort((ra, rb) => {
    const va = labelForValue(columns, colIndex, ra[colIndex] ?? '');
    const vb = labelForValue(columns, colIndex, rb[colIndex] ?? '');
    return factor * compareSortValues(va, vb);
  });
}

export function SpreadsheetTable({
  columns,
  rows,
  onChange,
  filter = '',
  columnFilters,
  onColumnFiltersChange,
  trailingEmptyRow = true,
  selectedRows,
  onSelectedRowsChange,
  className = '',
  maxHeightClass = 'max-h-[28rem]',
}: SpreadsheetTableProps) {
  const colCount = columns.length;
  const [sort, setSort] = useState<{ colId: string; dir: SortDir } | null>(
    null,
  );

  const displayRows = useMemo(() => {
    const base = trailingEmptyRow
      ? withTrailingEmpty(rows, colCount)
      : rows.map((r) => ensureWidth(r, colCount));
    return base;
  }, [rows, colCount, trailingEmptyRow]);

  const filterLower = filter.trim().toLowerCase();
  const columnFilterEntries = useMemo(() => {
    if (!columnFilters) return [] as Array<{ colIndex: number; q: string }>;
    return columns
      .map((col, colIndex) => ({
        colIndex,
        q: (columnFilters[col.id] ?? '').trim().toLowerCase(),
      }))
      .filter((e) => e.q.length > 0);
  }, [columnFilters, columns]);

  const visibleIndices = useMemo(() => {
    const hasGlobal = Boolean(filterLower);
    const hasColumns = columnFilterEntries.length > 0;
    if (!hasGlobal && !hasColumns) return displayRows.map((_, i) => i);
    return displayRows
      .map((row, i) => ({ row, i }))
      .filter(({ row, i }) => {
        if (trailingEmptyRow && i === displayRows.length - 1 && isRowEmpty(row)) {
          return true;
        }
        if (hasGlobal) {
          const ok = row.some((c, colIndex) => {
            const label = labelForValue(columns, colIndex, c);
            return (
              c.toLowerCase().includes(filterLower) ||
              label.toLowerCase().includes(filterLower)
            );
          });
          if (!ok) return false;
        }
        for (const { colIndex, q } of columnFilterEntries) {
          const c = row[colIndex] ?? '';
          const label = labelForValue(columns, colIndex, c);
          if (
            !c.toLowerCase().includes(q) &&
            !label.toLowerCase().includes(q)
          ) {
            return false;
          }
        }
        return true;
      })
      .map(({ i }) => i);
  }, [
    displayRows,
    filterLower,
    columnFilterEntries,
    trailingEmptyRow,
    columns,
  ]);

  const [editing, setEditing] = useState<{ row: number; col: number } | null>(
    null,
  );
  const [draft, setDraft] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const selectRef = useRef<HTMLSelectElement>(null);
  const [focusCell, setFocusCell] = useState<{ row: number; col: number }>({
    row: 0,
    col: 0,
  });

  useEffect(() => {
    if (!editing) return;
    const col = columns[editing.col];
    if (col?.readOnly) {
      setEditing(null);
      return;
    }
    if (col?.kind === 'select') {
      selectRef.current?.focus();
    } else {
      inputRef.current?.focus();
      inputRef.current?.select();
    }
  }, [editing, columns]);

  const commitRows = useCallback(
    (nextDisplay: string[][]) => {
      const cleaned = trailingEmptyRow
        ? stripTrailingEmpty(nextDisplay.map((r) => ensureWidth(r, colCount)))
        : nextDisplay.map((r) => ensureWidth(r, colCount));
      onChange(cleaned);
    },
    [onChange, colCount, trailingEmptyRow],
  );

  const cycleSort = (col: SpreadsheetColumn, colIndex: number) => {
    if (!col.sortable) return;
    let nextDir: SortDir | null = 'asc';
    if (sort?.colId === col.id) {
      nextDir = sort.dir === 'asc' ? 'desc' : null;
    }
    setSort(nextDir ? { colId: col.id, dir: nextDir } : null);
    if (!nextDir) return;

    const body = trailingEmptyRow
      ? stripTrailingEmpty(displayRows.map((r) => ensureWidth(r, colCount)))
      : displayRows.map((r) => ensureWidth(r, colCount));
    const sorted = sortRowsByColumn(body, columns, colIndex, nextDir);
    commitRows(sorted);
    onSelectedRowsChange?.(new Set());
  };

  const startEdit = (row: number, col: number) => {
    if (columns[col]?.readOnly) {
      setFocusCell({ row, col });
      return;
    }
    setFocusCell({ row, col });
    setEditing({ row, col });
    setDraft(displayRows[row]?.[col] ?? '');
  };

  const cancelEdit = () => {
    setEditing(null);
    setDraft('');
  };

  const applyEdit = (row: number, col: number, value: string) => {
    if (columns[col]?.readOnly) return;
    const next = displayRows.map((r) => [...r]);
    while (next.length <= row) {
      next.push(Array.from({ length: colCount }, () => ''));
    }
    next[row] = ensureWidth(next[row]!, colCount);
    next[row]![col] = value;
    commitRows(next);
  };

  const finishEdit = (move: 'none' | 'tab' | 'enter' | 'stay') => {
    if (!editing) return;
    const { row, col } = editing;
    applyEdit(row, col, draft);
    setEditing(null);
    setDraft('');

    if (move === 'tab') {
      const nextCol = col + 1;
      if (nextCol < colCount) {
        setFocusCell({ row, col: nextCol });
        queueMicrotask(() => startEdit(row, nextCol));
      } else {
        const nextRow = row + 1;
        setFocusCell({ row: nextRow, col: 0 });
        queueMicrotask(() => startEdit(nextRow, 0));
      }
    } else if (move === 'enter') {
      const nextRow = row + 1;
      setFocusCell({ row: nextRow, col });
      queueMicrotask(() => startEdit(nextRow, col));
    } else if (move === 'stay') {
      setFocusCell({ row, col });
    }
  };

  const onPaste = (e: ClipboardEvent) => {
    const text = e.clipboardData.getData('text/plain');
    const block = parseClipboard(text);
    if (block.length === 0) return;
    e.preventDefault();

    const startRow = editing?.row ?? focusCell.row;
    const startCol = editing?.col ?? focusCell.col;
    if (editing) {
      setEditing(null);
      setDraft('');
    }

    const next = displayRows.map((r) => [...r]);
    for (let r = 0; r < block.length; r++) {
      const targetRow = startRow + r;
      while (next.length <= targetRow) {
        next.push(Array.from({ length: colCount }, () => ''));
      }
      next[targetRow] = ensureWidth(next[targetRow]!, colCount);
      const line = block[r]!;
      for (let c = 0; c < line.length; c++) {
        const targetCol = startCol + c;
        if (targetCol >= colCount) break;
        const col = columns[targetCol];
        if (col?.readOnly) continue;
        next[targetRow]![targetCol] = resolveSelectPaste(col, line[c] ?? '');
      }
    }
    commitRows(next);
    setFocusCell({ row: startRow, col: startCol });
  };

  const onKeyDownGrid = (e: KeyboardEvent) => {
    if (editing) return;
    const { row, col } = focusCell;
    const column = columns[col];
    if (e.key === 'Enter' || e.key === 'F2') {
      e.preventDefault();
      startEdit(row, col);
      return;
    }
    if (
      e.key.length === 1 &&
      !e.ctrlKey &&
      !e.metaKey &&
      !e.altKey &&
      column?.kind !== 'select' &&
      !column?.readOnly
    ) {
      e.preventDefault();
      setEditing({ row, col });
      setDraft(e.key);
      return;
    }
    if (e.key === 'Delete' || e.key === 'Backspace') {
      if (selectedRows && selectedRows.size > 0 && onSelectedRowsChange) {
        e.preventDefault();
        const toDelete = selectedRows;
        const next = displayRows.filter((_, i) => !toDelete.has(i));
        commitRows(next);
        onSelectedRowsChange(new Set());
        return;
      }
      e.preventDefault();
      applyEdit(row, col, '');
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setFocusCell({ row: Math.min(row + 1, displayRows.length - 1), col });
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setFocusCell({ row: Math.max(row - 1, 0), col });
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      setFocusCell({ row, col: Math.min(col + 1, colCount - 1) });
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      setFocusCell({ row, col: Math.max(col - 1, 0) });
    } else if (e.key === 'Tab') {
      e.preventDefault();
      if (e.shiftKey) {
        if (col > 0) setFocusCell({ row, col: col - 1 });
        else if (row > 0) setFocusCell({ row: row - 1, col: colCount - 1 });
      } else if (col + 1 < colCount) {
        setFocusCell({ row, col: col + 1 });
      } else {
        setFocusCell({ row: row + 1, col: 0 });
      }
    }
  };

  return (
    <div
      className={`overflow-auto rounded-lg border border-slate-800 outline-none ${maxHeightClass} ${className}`}
      tabIndex={0}
      onKeyDown={onKeyDownGrid}
      onPaste={onPaste}
    >
      <table className="w-full text-sm border-collapse">
        <thead className="bg-slate-900 text-slate-300 sticky top-0 z-10">
          <tr>
            {onSelectedRowsChange && (
              <th className="w-8 px-2 py-2 text-left font-medium"> </th>
            )}
            {columns.map((col, colIndex) => {
              const sorted = sort?.colId === col.id ? sort.dir : null;
              return (
                <th
                  key={col.id}
                  className={`px-3 py-2 text-left font-medium whitespace-nowrap ${
                    col.sortable
                      ? 'cursor-pointer select-none hover:text-sky-300'
                      : ''
                  }`}
                  style={col.width ? { width: col.width } : undefined}
                  onClick={() => cycleSort(col, colIndex)}
                  aria-sort={
                    sorted === 'asc'
                      ? 'ascending'
                      : sorted === 'desc'
                        ? 'descending'
                        : col.sortable
                          ? 'none'
                          : undefined
                  }
                  title={col.sortable ? 'Sort' : undefined}
                >
                  <span className="inline-flex items-center gap-1">
                    {col.header}
                    {col.sortable && (
                      <span className="text-[0.65rem] text-slate-500 w-3">
                        {sorted === 'asc' ? '▲' : sorted === 'desc' ? '▼' : ''}
                      </span>
                    )}
                  </span>
                </th>
              );
            })}
          </tr>
          {onColumnFiltersChange && (
            <tr className="bg-slate-950/90">
              {onSelectedRowsChange && <th className="w-8 px-1 py-1" />}
              {columns.map((col) => (
                <th key={`filter-${col.id}`} className="px-1 py-1 font-normal">
                  <input
                    type="search"
                    value={columnFilters?.[col.id] ?? ''}
                    onChange={(e) =>
                      onColumnFiltersChange({
                        ...(columnFilters ?? {}),
                        [col.id]: e.target.value,
                      })
                    }
                    placeholder="…"
                    className="w-full min-w-[3.5rem] rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 text-xs text-slate-200 placeholder:text-slate-600 outline-none focus:border-sky-500"
                    onClick={(e) => e.stopPropagation()}
                    onKeyDown={(e) => e.stopPropagation()}
                    aria-label={`Filter ${col.header}`}
                  />
                </th>
              ))}
            </tr>
          )}
        </thead>
        <tbody>
          {visibleIndices.map((rowIndex) => {
            const row = displayRows[rowIndex]!;
            const isSelected = selectedRows?.has(rowIndex) ?? false;
            const isTrailing =
              trailingEmptyRow &&
              rowIndex === displayRows.length - 1 &&
              isRowEmpty(row);
            return (
              <tr
                key={rowIndex}
                className={`${
                  isSelected
                    ? 'bg-sky-950/40'
                    : isTrailing
                      ? 'bg-slate-950/30'
                      : 'odd:bg-slate-900/40'
                }`}
              >
                {onSelectedRowsChange && (
                  <td className="px-2 py-0.5">
                    {!isTrailing && (
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={(e) => {
                          const additive =
                            e.nativeEvent instanceof MouseEvent &&
                            (e.nativeEvent.shiftKey ||
                              e.nativeEvent.ctrlKey ||
                              e.nativeEvent.metaKey);
                          const current = selectedRows ?? new Set<number>();
                          const next = additive
                            ? new Set(current)
                            : new Set<number>();
                          if (e.target.checked) next.add(rowIndex);
                          else next.delete(rowIndex);
                          onSelectedRowsChange(next);
                        }}
                        className="accent-sky-500"
                        aria-label={`Select row ${rowIndex + 1}`}
                      />
                    )}
                  </td>
                )}
                {columns.map((col, colIndex) => {
                  const isEdit =
                    editing?.row === rowIndex && editing.col === colIndex;
                  const isFocus =
                    focusCell.row === rowIndex && focusCell.col === colIndex;
                  const isSelect = col.kind === 'select';
                  const cellValue = row[colIndex] ?? '';
                  const displayLabel = labelForValue(
                    columns,
                    colIndex,
                    cellValue,
                  );

                  if (isSelect) {
                    return (
                      <td
                        key={col.id}
                        className={`px-1 py-0.5 text-slate-200 ${
                          isFocus ? 'ring-1 ring-inset ring-sky-500/80' : ''
                        }`}
                        onClick={() =>
                          setFocusCell({ row: rowIndex, col: colIndex })
                        }
                      >
                        <select
                          ref={
                            isFocus || isEdit ? selectRef : undefined
                          }
                          disabled={col.readOnly}
                          className="w-full min-h-[1.75rem] rounded border border-slate-700 bg-slate-950 px-2 py-1 text-sm text-slate-100 outline-none focus:border-sky-500 disabled:opacity-80 disabled:cursor-default"
                          value={cellValue}
                          onChange={(e) => {
                            applyEdit(rowIndex, colIndex, e.target.value);
                            setFocusCell({ row: rowIndex, col: colIndex });
                          }}
                          onFocus={() =>
                            setFocusCell({ row: rowIndex, col: colIndex })
                          }
                          onKeyDown={(e) => {
                            if (e.key === 'Tab') {
                              e.preventDefault();
                              e.stopPropagation();
                              const nextCol = e.shiftKey
                                ? colIndex - 1
                                : colIndex + 1;
                              if (nextCol >= 0 && nextCol < colCount) {
                                setFocusCell({ row: rowIndex, col: nextCol });
                                queueMicrotask(() =>
                                  startEdit(rowIndex, nextCol),
                                );
                              } else if (!e.shiftKey) {
                                setFocusCell({
                                  row: rowIndex + 1,
                                  col: 0,
                                });
                                queueMicrotask(() =>
                                  startEdit(rowIndex + 1, 0),
                                );
                              } else if (rowIndex > 0) {
                                setFocusCell({
                                  row: rowIndex - 1,
                                  col: colCount - 1,
                                });
                                queueMicrotask(() =>
                                  startEdit(rowIndex - 1, colCount - 1),
                                );
                              }
                            }
                          }}
                        >
                          <option value="">—</option>
                          {(col.options ?? []).map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </td>
                    );
                  }

                  if (col.readOnly) {
                    return (
                      <td
                        key={col.id}
                        className={`px-3 py-1.5 text-slate-400 tabular-nums ${
                          isFocus ? 'ring-1 ring-inset ring-sky-500/80' : ''
                        }`}
                        onClick={() =>
                          setFocusCell({ row: rowIndex, col: colIndex })
                        }
                      >
                        {displayLabel || cellValue || '—'}
                      </td>
                    );
                  }

                  return (
                    <td
                      key={col.id}
                      className={`px-1 py-0.5 text-slate-200 ${
                        isFocus && !isEdit
                          ? 'ring-1 ring-inset ring-sky-500/80'
                          : ''
                      }`}
                      onClick={() => {
                        setFocusCell({ row: rowIndex, col: colIndex });
                        startEdit(rowIndex, colIndex);
                      }}
                    >
                      {isEdit ? (
                        <input
                          ref={inputRef}
                          className="w-full rounded border border-sky-600 bg-slate-950 px-2 py-1 text-sm text-slate-100 outline-none"
                          value={draft}
                          onChange={(e) => setDraft(e.target.value)}
                          onBlur={() => finishEdit('stay')}
                          onKeyDown={(e) => {
                            if (e.key === 'Escape') {
                              e.preventDefault();
                              e.stopPropagation();
                              cancelEdit();
                              return;
                            }
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              e.stopPropagation();
                              finishEdit('enter');
                              return;
                            }
                            if (e.key === 'Tab') {
                              e.preventDefault();
                              e.stopPropagation();
                              finishEdit('tab');
                            }
                          }}
                          onPaste={onPaste}
                        />
                      ) : (
                        <div className="min-h-[1.75rem] px-2 py-1 whitespace-pre-wrap break-words">
                          {displayLabel || (
                            <span className="text-slate-600">
                              {isTrailing ? '…' : ''}
                            </span>
                          )}
                        </div>
                      )}
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/** Apply paste matrix into rows starting at (startRow, startCol). Returns new rows without forcing trailing empty. */
export function applyPasteToRows(
  rows: string[][],
  colCount: number,
  startRow: number,
  startCol: number,
  block: string[][],
): string[][] {
  const next = rows.map((r) => ensureWidth(r, colCount));
  for (let r = 0; r < block.length; r++) {
    const targetRow = startRow + r;
    while (next.length <= targetRow) {
      next.push(Array.from({ length: colCount }, () => ''));
    }
    next[targetRow] = ensureWidth(next[targetRow]!, colCount);
    const line = block[r]!;
    for (let c = 0; c < line.length; c++) {
      const targetCol = startCol + c;
      if (targetCol >= colCount) break;
      next[targetRow]![targetCol] = line[c] ?? '';
    }
  }
  return stripTrailingEmpty(next);
}

export { parseClipboard, stripTrailingEmpty, withTrailingEmpty, isRowEmpty };
