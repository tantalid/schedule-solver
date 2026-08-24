import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Lock, Unlock, Trash2 } from 'lucide-react';
import { flattenStudentSets } from '@/domain/schema';
import { useProjectStore } from '@/store/projectStore';

type ViewMode = 'teacher' | 'group' | 'room';

export function TimetablePanel() {
  const { t } = useTranslation();
  const project = useProjectStore((s) => s.project);
  const selectedActivityId = useProjectStore((s) => s.selectedActivityId);
  const placeActivity = useProjectStore((s) => s.placeActivity);
  const clearSlot = useProjectStore((s) => s.clearSlot);
  const lockSlot = useProjectStore((s) => s.lockSlot);
  const unlockSlot = useProjectStore((s) => s.unlockSlot);

  const [mode, setMode] = useState<ViewMode>('teacher');
  const [resourceId, setResourceId] = useState<string>('');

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

  if (!project) return null;

  const isLocked = (activityId: string) =>
    project.locks.some((l) => l.activityId === activityId);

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

  return (
    <div className="space-y-4">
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

      <p className="text-xs text-slate-400">{t('timetable.emptyHint')}</p>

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
                  return (
                    <td key={day.id} className="p-1 align-top">
                      {assignment ? (
                        <div className="rounded-md bg-slate-800/80 p-2 space-y-1 border border-slate-700">
                          <div className="font-medium text-slate-100">
                            {subjectLabel(assignment.activityId)}
                          </div>
                          <div className="flex gap-1">
                            <button
                              type="button"
                              className="icon-btn"
                              title={
                                isLocked(assignment.activityId)
                                  ? t('timetable.unlock')
                                  : t('timetable.lock')
                              }
                              onClick={() =>
                                isLocked(assignment.activityId)
                                  ? unlockSlot(assignment.activityId)
                                  : lockSlot(assignment.activityId)
                              }
                            >
                              {isLocked(assignment.activityId) ? (
                                <Lock className="size-3.5 text-amber-400" />
                              ) : (
                                <Unlock className="size-3.5" />
                              )}
                            </button>
                            <button
                              type="button"
                              className="icon-btn"
                              title={t('timetable.clear')}
                              onClick={() => clearSlot(assignment.activityId)}
                            >
                              <Trash2 className="size-3.5" />
                            </button>
                          </div>
                        </div>
                      ) : (
                        <button
                          type="button"
                          className="w-full min-h-12 rounded-md border border-dashed border-slate-800 hover:border-sky-700 hover:bg-sky-950/20 transition-colors"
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
    </div>
  );
}
