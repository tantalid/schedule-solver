import type { Project } from '@/domain/types';

export function timetableToHtml(project: Project): string {
  const days = project.days;
  const hours = project.hours;

  const cellMap = new Map<string, string>();
  for (const a of project.timetable) {
    const activity = project.activities.find((x) => x.id === a.activityId);
    const subject =
      project.subjects.find((s) => s.id === activity?.subjectId)?.name ??
      a.activityId;
    const teachers = (activity?.teacherIds ?? [])
      .map((id) => project.teachers.find((t) => t.id === id)?.name ?? id)
      .join(', ');
    cellMap.set(
      `${a.dayIndex}:${a.hourIndex}`,
      `${escapeHtml(subject)}<br/><small>${escapeHtml(teachers)}</small>`,
    );
  }

  let body = '<table border="1" cellpadding="6" cellspacing="0"><thead><tr><th></th>';
  for (const day of days) {
    body += `<th>${escapeHtml(day.name)}</th>`;
  }
  body += '</tr></thead><tbody>';
  for (let hi = 0; hi < hours.length; hi++) {
    body += `<tr><th>${escapeHtml(hours[hi]!.name)}</th>`;
    for (let di = 0; di < days.length; di++) {
      body += `<td>${cellMap.get(`${di}:${hi}`) ?? ''}</td>`;
    }
    body += '</tr>';
  }
  body += '</tbody></table>';

  return `<!DOCTYPE html>
<html lang="uk">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(project.meta.name)} — Timetable</title>
  <style>
    body { font-family: system-ui, sans-serif; margin: 24px; color: #0f172a; }
    h1 { font-size: 1.4rem; }
    table { border-collapse: collapse; width: 100%; }
    th, td { border: 1px solid #cbd5e1; vertical-align: top; }
    th { background: #f1f5f9; }
    @media print { body { margin: 0; } }
  </style>
</head>
<body>
  <h1>${escapeHtml(project.meta.name)}</h1>
  ${body}
</body>
</html>`;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
