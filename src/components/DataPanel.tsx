import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { ActivityFormDialog } from '@/components/data/ActivityFormDialog';
import {
  SpreadsheetTable,
  type SpreadsheetColumn,
} from '@/components/data/SpreadsheetTable';
import { findActivityGroupByGridRow } from '@/domain/activityForm';
import {
  activitiesFromGridRows,
  activityGridToRows,
  getFlatClassNames,
  getFlatClassOptions,
  gridRowsFromActivities,
  namedListToRows,
  roomsToRows,
  rowsToActivityGrid,
  rowsToNamedList,
  rowsToRoomRecords,
  syncClassesFromFlatList,
  syncNamedListStable,
  syncRoomsFromGrid,
  teachersToRows,
} from '@/domain/crud';
import type { Activity, Project } from '@/domain/types';
import { useProjectStore } from '@/store/projectStore';
import { saveProject } from '@/storage/repo';

type EntityTab =
  | 'days'
  | 'hours'
  | 'subjects'
  | 'teachers'
  | 'classes'
  | 'rooms'
  | 'activities';

export function DataPanel() {
  const { t } = useTranslation();
  const project = useProjectStore((s) => s.project);
  const updateProject = useProjectStore((s) => s.updateProject);
  const [tab, setTab] = useState<EntityTab>('activities');
  const [filter, setFilter] = useState('');
  const [selectedRows, setSelectedRows] = useState(new Set<number>());
  const [activityDialog, setActivityDialog] = useState<
    | { mode: 'add' }
    | { mode: 'edit'; siblings: Activity[] }
    | null
  >(null);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setSelectedRows(new Set());
    setFilter('');
    setActivityDialog(null);
  }, [tab]);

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

  const nameColumns = useMemo<SpreadsheetColumn[]>(
    () => [{ id: 'name', header: t('data.name') }],
    [t],
  );

  const teacherColumns = useMemo<SpreadsheetColumn[]>(
    () => [
      { id: 'name', header: t('data.name') },
      {
        id: 'hours',
        header: t('data.teacherHours'),
        width: '7rem',
        readOnly: true,
        sortable: true,
      },
    ],
    [t],
  );

  const roomColumns = useMemo<SpreadsheetColumn[]>(
    () => [
      { id: 'name', header: t('data.name') },
      { id: 'capacity', header: t('data.capacity'), width: '8rem' },
    ],
    [t],
  );

  const activityColumns = useMemo<SpreadsheetColumn[]>(() => {
    if (!project) return [];
    const classOpts = getFlatClassOptions(project);
    return [
      {
        id: 'subject',
        header: t('data.subject'),
        kind: 'select',
        sortable: true,
        options: project.subjects.map((s) => ({
          value: s.id,
          label: s.name,
        })),
      },
      {
        id: 'teacher',
        header: t('data.teacher'),
        kind: 'select',
        sortable: true,
        options: project.teachers.map((x) => ({
          value: x.id,
          label: x.name,
        })),
      },
      {
        id: 'class',
        header: t('data.class'),
        kind: 'select',
        sortable: true,
        options: classOpts.map((c) => ({ value: c.id, label: c.name })),
      },
      {
        id: 'duration',
        header: t('data.duration'),
        width: '6rem',
        sortable: true,
      },
      {
        id: 'count',
        header: t('data.count'),
        width: '5rem',
        sortable: true,
      },
      {
        id: 'active',
        header: t('data.active'),
        kind: 'select',
        width: '6rem',
        options: [
          { value: 'yes', label: t('data.yes') },
          { value: 'no', label: t('data.no') },
        ],
      },
    ];
  }, [t, project]);

  if (!project) return null;

  const tabs: { id: EntityTab; label: string }[] = [
    { id: 'days', label: t('data.days') },
    { id: 'hours', label: t('data.hours') },
    { id: 'subjects', label: t('data.subjects') },
    { id: 'teachers', label: t('data.teachers') },
    { id: 'classes', label: t('data.classes') },
    { id: 'rooms', label: t('data.rooms') },
    { id: 'activities', label: t('data.activities') },
  ];

  const activityGrid = gridRowsFromActivities(project);

  const currentRows: string[][] = (() => {
    switch (tab) {
      case 'days':
        return namedListToRows(project.days.map((d) => d.name));
      case 'hours':
        return namedListToRows(project.hours.map((h) => h.name));
      case 'subjects':
        return namedListToRows(project.subjects.map((s) => s.name));
      case 'teachers':
        return teachersToRows(project);
      case 'classes':
        return namedListToRows(getFlatClassNames(project));
      case 'rooms':
        return roomsToRows(project.rooms);
      case 'activities':
        return activityGridToRows(activityGrid);
    }
  })();

  const onChangeRows = (rows: string[][]) => {
    setSelectedRows(new Set());
    apply((p) => {
      switch (tab) {
        case 'days':
          return syncNamedListStable(p, 'days', rowsToNamedList(rows));
        case 'hours':
          return syncNamedListStable(p, 'hours', rowsToNamedList(rows));
        case 'subjects':
          return syncNamedListStable(p, 'subjects', rowsToNamedList(rows));
        case 'teachers':
          return syncNamedListStable(p, 'teachers', rowsToNamedList(rows));
        case 'classes':
          return syncClassesFromFlatList(p, rowsToNamedList(rows));
        case 'rooms':
          return syncRoomsFromGrid(p, rowsToRoomRecords(rows));
        case 'activities':
          return activitiesFromGridRows(p, rowsToActivityGrid(rows));
      }
    });
  };

  const deleteSelected = () => {
    if (selectedRows.size === 0) return;
    const next = currentRows.filter((_, i) => !selectedRows.has(i));
    setSelectedRows(new Set());
    onChangeRows(next);
  };

  const openActivityEdit = () => {
    if (selectedRows.size !== 1) return;
    const index = [...selectedRows][0]!;
    const row = activityGrid[index];
    if (!row) return;
    const siblings = findActivityGroupByGridRow(project, row);
    if (siblings.length === 0) return;
    setActivityDialog({ mode: 'edit', siblings });
  };

  const missingRefsHint =
    tab === 'activities' &&
    (project.subjects.length === 0 ||
      getFlatClassOptions(project).length === 0);

  const columns =
    tab === 'rooms'
      ? roomColumns
      : tab === 'activities'
        ? activityColumns
        : tab === 'teachers'
          ? teacherColumns
          : nameColumns;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2 justify-between">
        <nav className="flex flex-wrap gap-1">
          {tabs.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`px-3 py-1.5 text-sm rounded-md transition-colors ${
                tab === item.id
                  ? 'bg-slate-800 text-sky-300'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
              }`}
              onClick={() => setTab(item.id)}
            >
              {item.label}
            </button>
          ))}
        </nav>
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="search"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder={t('data.filter')}
            className="rounded-md border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm text-slate-200 placeholder:text-slate-600 w-44"
          />
          {tab === 'activities' && (
            <>
              <button
                type="button"
                className="btn-primary"
                onClick={() => setActivityDialog({ mode: 'add' })}
                disabled={missingRefsHint}
              >
                <Plus className="size-4" />
                {t('data.activityAdd')}
              </button>
              <button
                type="button"
                className="btn-ghost"
                disabled={selectedRows.size !== 1}
                onClick={openActivityEdit}
                title={t('data.activityEdit')}
              >
                <Pencil className="size-4" />
                {t('data.activityEdit')}
              </button>
            </>
          )}
          <button
            type="button"
            className="btn-ghost"
            disabled={selectedRows.size === 0}
            onClick={deleteSelected}
            title={t('data.deleteSelected')}
          >
            <Trash2 className="size-4" />
            {t('data.deleteSelected')}
          </button>
        </div>
      </div>

      <p className="text-xs text-slate-500">
        {tab === 'activities'
          ? t('data.activitiesHint')
          : tab === 'teachers'
            ? t('data.teachersHint')
            : t('data.spreadsheetHint')}
      </p>
      {missingRefsHint && (
        <p className="text-xs text-amber-300/90">{t('data.fillEntitiesFirst')}</p>
      )}

      <SpreadsheetTable
        key={tab}
        columns={columns}
        rows={currentRows}
        onChange={onChangeRows}
        filter={filter}
        selectedRows={selectedRows}
        onSelectedRowsChange={setSelectedRows}
      />

      {activityDialog?.mode === 'add' && (
        <ActivityFormDialog
          project={project}
          onClose={() => setActivityDialog(null)}
          onApply={(next) => apply(() => next)}
        />
      )}
      {activityDialog?.mode === 'edit' && (
        <ActivityFormDialog
          project={project}
          editSiblings={activityDialog.siblings}
          onClose={() => setActivityDialog(null)}
          onApply={(next) => apply(() => next)}
        />
      )}
    </div>
  );
}
