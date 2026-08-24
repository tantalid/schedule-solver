import type { Project } from '@/domain/types';

function subjectName(project: Project, activityId: string): string {
  const activity = project.activities.find((a) => a.id === activityId);
  if (!activity) return activityId;
  return (
    project.subjects.find((s) => s.id === activity.subjectId)?.name ??
    activityId
  );
}

export function timetableToCsv(project: Project): string {
  const lines = ['Day,Hour,Subject,ActivityId,Teachers,Students,Room'];
  const sorted = [...project.timetable].sort(
    (a, b) => a.dayIndex - b.dayIndex || a.hourIndex - b.hourIndex,
  );
  for (const a of sorted) {
    const activity = project.activities.find((x) => x.id === a.activityId);
    const day = project.days[a.dayIndex]?.name ?? String(a.dayIndex);
    const hour = project.hours[a.hourIndex]?.name ?? String(a.hourIndex);
    const teachers = (activity?.teacherIds ?? [])
      .map((id) => project.teachers.find((t) => t.id === id)?.name ?? id)
      .join('|');
    const students = (activity?.studentSetIds ?? []).join('|');
    const room =
      (a.roomId &&
        project.rooms.find((r) => r.id === a.roomId)?.name) ||
      '';
    lines.push(
      [
        csvEscape(day),
        csvEscape(hour),
        csvEscape(subjectName(project, a.activityId)),
        csvEscape(a.activityId),
        csvEscape(teachers),
        csvEscape(students),
        csvEscape(room),
      ].join(','),
    );
  }
  return `${lines.join('\n')}\n`;
}

function csvEscape(value: string): string {
  if (/[",\n]/.test(value)) return `"${value.replace(/"/g, '""')}"`;
  return value;
}
