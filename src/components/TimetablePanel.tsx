import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Lock,
  Unlock,
  Trash2,
  Play,
  Square,
  ScrollText,
  Loader2,
  X,
  Undo2,
} from 'lucide-react';
import { flattenStudentSets } from '@/domain/schema';
import {
  collectTimetableConflicts,
  isActivityLocked,
  type TimetableConflict,
} from '@/domain/timetableConflicts';
import { solveTimetable, type SolveHandle } from '@/solver/client';
import { useProjectStore } from '@/store/projectStore';

type ViewMode = 'teacher' | 'group' | 'room';

const DRAG_TYPE = 'application/x-schedule-activity';

export function TimetablePanel() {
  const { t } = useTranslation();
  const project = useProjectStore((s) => s.project);
  const selectedActivityId = useProjectStore((s) => s.selectedActivityId);
  const placeActivity = useProjectStore((s) => s.placeActivity);
  const dropLesson = useProjectStore((s) => s.dropLesson);
  const clearSlot = useProjectStore((s) => s.clearSlot);
  const lockSlot = useProjectStore((s) => s.lockSlot);
  const unlockSlot = useProjectStore((s) => s.unlockSlot);
  const setTimetable = useProjectStore((s) => s.setTimetable);
  const undoTimetable = useProjectStore((s) => s.undoTimetable);
  const restoreLastValid = useProjectStore((s) => s.restoreLastValid);
  const undoStack = useProjectStore((s) => s.undoStack);
  const lastValidTimetable = useProjectStore((s) => s.lastValidTimetable);

  const [mode, setMode] = useState<ViewMode>('teacher');
  const [resourceId, setResourceId] = useState<string>('');
  const [maxTime, setMaxTime] = useState(30);
  const [logs, setLogs] = useState<string[]>([]);
  const [running, setRunning] = useState(false);
  const [showLog, setShowLog] = useState(false);
  const [listOpen, setListOpen] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [focusCell, setFocusCell] = useState<{
    dayIndex: number;
    hourIndex: number;
  } | null>(null);
  const handleRef = useRef<SolveHandle | null>(null);
  const logPreRef = useRef<HTMLPreElement | null>(null);

  useEffect(() => {
    if (!showLog) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowLog(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showLog]);

  useEffect(() => {
    if (!showLog || !logPreRef.current) return;
    logPreRef.current.scrollTop = logPreRef.current.scrollHeight;
  }, [logs, showLog]);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 3500);
    return () => window.clearTimeout(id);
  }, [toast]);

  const resources = useMemo(() => {
    if (!project) return [];
    if (mode === 'teacher') {
      return project.teachers.map((x) => ({ id: x.id, name: x.name }));
    }
    if (mode === 'group') {
      return flattenStudentSets(project.students)
        .filter((s) => s.kind === 'group' || s.kind === 'subgroup')
        .map((x) => ({ id: x.id, name: x.name }));
    }
    return project.rooms.map((x) => ({ id: x.id, name: x.name }));
  }, [project, mode]);

  const activeResourceId = resourceId || resources[0]?.id || '';

  const conflicts = useMemo(
    () => (project ? collectTimetableConflicts(project) : []),
    [project],
  );

  const conflictCells = useMemo(() => {
    const set = new Set<string>();
    for (const c of conflicts) {
      set.add(`${c.dayIndex}:${c.hourIndex}`);
      if (!project) continue;
      for (const activityId of c.activityIds) {
        const asg = project.timetable.find((a) => a.activityId === activityId);
        if (asg) set.add(`${asg.dayIndex}:${asg.hourIndex}`);
      }
    }
    return set;
  }, [conflicts, project]);

  if (!project) return null;

  const append = (line: string) =>
    setLogs((prev) => [...prev.slice(-400), line]);

  const onGenerate = () => {
    setLogs([]);
    setRunning(true);
    const handle = solveTimetable(
      project,
      { maxTimeInSeconds: maxTime, preferFeasibleFirst: false, numWorkers: 1 },
      (event) => {
        if (event.type === 'log' || event.type === 'progress') {
          append(event.message);
        } else if (event.type === 'error') {
          append(`ERROR: ${event.message}`);
        }
      },
    );
    handleRef.current = handle;
    void handle.promise.then((result) => {
      setRunning(false);
      handleRef.current = null;
      append(result.message ?? result.status);
      if (result.ok) {
        setTimetable(result.assignments);
        append(t('solve.success'));
      } else {
        append(t('solve.failed'));
      }
    });
  };

  const isLocked = (activityId: string) => isActivityLocked(project, activityId);

  const cellAssignment = (dayIndex: number, hourIndex: number) => {
    return project.timetable.find((a) => {
      if (a.dayIndex !== dayIndex || a.hourIndex !== hourIndex) return false;
      const activity = project.activities.find((x) => x.id === a.activityId);
      if (!activity) return false;
      if (mode === 'teacher') return activity.teacherIds.includes(activeResourceId);
      if (mode === 'group')
        return activity.studentSetIds.includes(activeResourceId);
      return a.roomId === activeResourceId;
    });
  };

  const subjectLabel = (activityId: string) => {
    const activity = project.activities.find((a) => a.id === activityId);
    return (
      project.subjects.find((s) => s.id === activity?.subjectId)?.name ??
      activityId
    );
  };

  const teacherLabel = (activityId: string) => {
    const activity = project.activities.find((a) => a.id === activityId);
    if (!activity?.teacherIds.length) return '—';
    return (
      activity.teacherIds
        .map((id) => project.teachers.find((t) => t.id === id)?.name ?? id)
        .join(', ') || '—'
    );
  };

  const classLabel = (activityId: string) => {
    const activity = project.activities.find((a) => a.id === activityId);
    if (!activity?.studentSetIds.length) return '—';
    const names = activity.studentSetIds.map((id) => {
      for (const year of project.students) {
        if (year.id === id) return year.name;
        for (const g of year.groups) {
          if (g.id === id) return g.name;
          for (const sg of g.subgroups) {
            if (sg.id === id) return sg.name;
          }
        }
      }
      return id;
    });
    return names.join(', ') || '—';
  };

  const roomLabel = (roomId: string | undefined) => {
    if (!roomId) return '—';
    return project.rooms.find((r) => r.id === roomId)?.name ?? roomId;
  };

  const onDropCell = (dayIndex: number, hourIndex: number, activityId: string) => {
    const roomId = mode === 'room' ? activeResourceId : undefined;
    const result = dropLesson(activityId, dayIndex, hourIndex, roomId);
    if (result === 'locked') setToast(t('timetable.dropLocked'));
    if (result === 'doesNotFit') setToast(t('timetable.dropDoesNotFit'));
  };

  const focusConflict = (c: TimetableConflict) => {
    setFocusCell({ dayIndex: c.dayIndex, hourIndex: c.hourIndex });
    if (c.kind === 'teacherOverlap' || c.kind === 'teacherUnavailable') {
      setMode('teacher');
      if (c.resourceId) setResourceId(c.resourceId);
    } else if (
      c.kind === 'studentsOverlap' ||
      c.kind === 'studentsUnavailable'
    ) {
      setMode('group');
      if (c.resourceId) setResourceId(c.resourceId);
    } else if (c.kind === 'roomOverlap' || c.kind === 'roomUnavailable') {
      setMode('room');
      if (c.resourceId) setResourceId(c.resourceId);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-3 items-end justify-between">
        <div className="flex flex-wrap gap-2 items-center">
          {(
            [
              ['teacher', t('timetable.byTeacher')],
              ['group', t('timetable.byGroup')],
              ['room', t('timetable.byRoom')],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              className={mode === value ? 'btn-primary' : 'btn-ghost'}
              onClick={() => {
                setMode(value);
                setResourceId('');
              }}
            >
              {label}
            </button>
          ))}
          <select
            className="ml-2 rounded-md border border-slate-700 bg-slate-900 px-2 py-1.5 text-sm"
            value={activeResourceId}
            onChange={(e) => setResourceId(e.target.value)}
          >
            {resources.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-end gap-2">
          <label className="text-sm text-slate-300 space-y-1">
            <span className="block text-xs text-slate-500">
              {t('solve.timeLimit')}
            </span>
            <input
              type="number"
              min={1}
              max={600}
              value={maxTime}
              disabled={running}
              onChange={(e) => setMaxTime(Number(e.target.value) || 30)}
              className="w-24 rounded-md border border-slate-700 bg-slate-900 px-2 py-1.5 disabled:opacity-50"
            />
          </label>
          <button
            type="button"
            className="btn-primary"
            disabled={running}
            onClick={onGenerate}
          >
            {running ? (
              <Loader2 className="size-4 animate-spin" aria-hidden />
            ) : (
              <Play className="size-4" aria-hidden />
            )}
            {t('solve.generate')}
          </button>
          <button
            type="button"
            className="btn-ghost"
            disabled={!running}
            onClick={() => handleRef.current?.cancel()}
          >
            <Square className="size-4" />
            {t('solve.cancel')}
          </button>
          <button
            type="button"
            className="btn-ghost"
            onClick={() => setShowLog(true)}
          >
            <ScrollText className="size-4" />
            {t('solve.log')}
          </button>
        </div>
      </div>

      <p className="text-xs text-slate-400">{t('timetable.emptyHint')}</p>

      {conflicts.length > 0 && (
        <div className="rounded-lg border border-rose-800 bg-rose-950/40 px-3 py-2 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              className="text-sm font-medium text-rose-200"
              onClick={() => setListOpen((v) => !v)}
            >
              {t('conflicts.title', { count: conflicts.length })}
            </button>
            <button
              type="button"
              className="btn-ghost"
              disabled={undoStack.length === 0}
              onClick={() => undoTimetable()}
            >
              <Undo2 className="size-3.5" />
              {t('timetable.undo')}
            </button>
            <button
              type="button"
              className="btn-ghost"
              disabled={!lastValidTimetable}
              onClick={() => restoreLastValid()}
            >
              {t('timetable.restoreValid')}
            </button>
          </div>
          <p className="text-xs text-rose-300/80">{t('conflicts.disclaimer')}</p>
          {listOpen && (
            <ul className="text-sm text-rose-100 space-y-1">
              {conflicts.map((c, i) => (
                <li key={`${c.kind}-${c.dayIndex}-${c.hourIndex}-${i}`}>
                  <button
                    type="button"
                    className="text-left hover:underline"
                    onClick={() => focusConflict(c)}
                  >
                    {t(`conflicts.${c.kind}`)}
                    {c.resourceId ? ` · ${c.resourceId}` : ''}
                    {` · ${project.days[c.dayIndex]?.name ?? c.dayIndex} ${project.hours[c.hourIndex]?.name ?? c.hourIndex}`}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {conflicts.length === 0 && undoStack.length > 0 && (
        <div className="flex gap-2">
          <button
            type="button"
            className="btn-ghost"
            onClick={() => undoTimetable()}
          >
            <Undo2 className="size-3.5" />
            {t('timetable.undo')}
          </button>
        </div>
      )}

      <div className="overflow-auto rounded-lg border border-slate-800">
        <table className="w-full text-sm border-collapse min-w-[640px]">
          <thead className="bg-slate-900">
            <tr>
              <th className="px-2 py-2 text-left text-slate-400 w-20" />
              {project.days.map((d) => (
                <th key={d.id} className="px-2 py-2 text-left text-slate-300">
                  {d.name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {project.hours.map((hour, hi) => (
              <tr key={hour.id} className="border-t border-slate-800">
                <th className="px-2 py-2 text-left text-slate-400 font-normal">
                  {hour.name}
                </th>
                {project.days.map((day, di) => {
                  const assignment = cellAssignment(di, hi);
                  const marked = conflictCells.has(`${di}:${hi}`);
                  const focused =
                    focusCell?.dayIndex === di && focusCell?.hourIndex === hi;
                  const locked = assignment
                    ? isLocked(assignment.activityId)
                    : false;
                  return (
                    <td
                      key={day.id}
                      className={`p-1 align-top ${focused ? 'ring-2 ring-sky-500' : ''}`}
                      onDragOver={(e) => {
                        e.preventDefault();
                        e.dataTransfer.dropEffect = 'move';
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        const id =
                          e.dataTransfer.getData(DRAG_TYPE) ||
                          e.dataTransfer.getData('text/plain');
                        if (!id) return;
                        onDropCell(di, hi, id);
                      }}
                    >
                      {assignment ? (
                        <div
                          draggable={!locked}
                          onDragStart={(e) => {
                            e.dataTransfer.setData(
                              DRAG_TYPE,
                              assignment.activityId,
                            );
                            e.dataTransfer.setData(
                              'text/plain',
                              assignment.activityId,
                            );
                            e.dataTransfer.effectAllowed = 'move';
                          }}
                          className={`rounded-md bg-slate-800/80 px-2 py-1 border ${
                            marked
                              ? 'border-rose-500 ring-1 ring-rose-500'
                              : 'border-slate-700'
                          } ${locked ? '' : 'cursor-grab active:cursor-grabbing'}`}
                        >
                          <div className="flex items-start justify-between gap-1">
                            <div className="min-w-0 font-medium text-slate-100 text-sm leading-tight truncate">
                              {subjectLabel(assignment.activityId)}
                            </div>
                            <div
                              className="flex shrink-0 gap-0.5 -mr-0.5 -mt-0.5"
                              onMouseDown={(e) => e.stopPropagation()}
                              onDragStart={(e) => e.preventDefault()}
                            >
                              <button
                                type="button"
                                className="icon-btn"
                                title={
                                  locked
                                    ? t('timetable.unlock')
                                    : t('timetable.lock')
                                }
                                onClick={() =>
                                  locked
                                    ? unlockSlot(assignment.activityId)
                                    : lockSlot(assignment.activityId)
                                }
                              >
                                {locked ? (
                                  <Lock className="size-3.5 text-amber-400" />
                                ) : (
                                  <Unlock className="size-3.5" />
                                )}
                              </button>
                              <button
                                type="button"
                                className="icon-btn"
                                title={t('timetable.clear')}
                                onClick={() =>
                                  clearSlot(assignment.activityId)
                                }
                              >
                                <Trash2 className="size-3.5" />
                              </button>
                            </div>
                          </div>
                          <div className="flex items-start justify-between gap-2 mt-0.5 text-xs leading-snug">
                            <div className="min-w-0 text-slate-400 truncate">
                              {teacherLabel(assignment.activityId)}
                            </div>
                            <div className="shrink-0 text-right text-slate-400">
                              <div>
                                <span className="text-slate-500">
                                  {t('data.class')}:{' '}
                                </span>
                                {classLabel(assignment.activityId)}
                              </div>
                              <div>
                                <span className="text-slate-500">
                                  {t('data.room')}:{' '}
                                </span>
                                {roomLabel(assignment.roomId)}
                              </div>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <button
                          type="button"
                          className={`w-full min-h-12 rounded-md border border-dashed transition-colors ${
                            marked
                              ? 'border-rose-700 bg-rose-950/20'
                              : 'border-slate-800 hover:border-sky-700 hover:bg-sky-950/20'
                          }`}
                          onClick={() => {
                            if (!selectedActivityId) return;
                            placeActivity(selectedActivityId, di, hi);
                          }}
                        />
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {toast && (
        <div
          role="status"
          className="fixed bottom-4 right-4 z-40 rounded-md border border-slate-600 bg-slate-900 px-3 py-2 text-sm text-slate-100 shadow-lg"
        >
          {toast}
        </div>
      )}

      {showLog && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70"
          role="presentation"
          onClick={() => setShowLog(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="solve-log-title"
            className="flex w-full max-w-2xl max-h-[min(36rem,85vh)] flex-col rounded-lg border border-slate-700 bg-slate-900 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 border-b border-slate-800 px-4 py-3">
              <h3
                id="solve-log-title"
                className="text-xs uppercase tracking-wide text-slate-500"
              >
                {t('solve.log')}
              </h3>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setShowLog(false)}
                aria-label={t('common.close')}
              >
                <X className="size-4" />
              </button>
            </div>
            <pre
              ref={logPreRef}
              className="min-h-0 flex-1 overflow-auto p-4 text-xs text-slate-300 whitespace-pre-wrap"
            >
              {logs.join('\n') || '—'}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}
