import ExcelJS from 'exceljs';
import type { Project } from '@/domain/types';

export async function timetableToXlsx(project: Project): Promise<ArrayBuffer> {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet('Timetable');
  sheet.addRow([
    'Day',
    'Hour',
    'Subject',
    'ActivityId',
    'Teachers',
    'Students',
    'Room',
  ]);

  const sorted = [...project.timetable].sort(
    (a, b) => a.dayIndex - b.dayIndex || a.hourIndex - b.hourIndex,
  );

  for (const a of sorted) {
    const activity = project.activities.find((x) => x.id === a.activityId);
    const subject =
      project.subjects.find((s) => s.id === activity?.subjectId)?.name ?? '';
    const teachers = (activity?.teacherIds ?? [])
      .map((id) => project.teachers.find((t) => t.id === id)?.name ?? id)
      .join(', ');
    sheet.addRow([
      project.days[a.dayIndex]?.name ?? a.dayIndex,
      project.hours[a.hourIndex]?.name ?? a.hourIndex,
      subject,
      a.activityId,
      teachers,
      (activity?.studentSetIds ?? []).join(', '),
      a.roomId
        ? (project.rooms.find((r) => r.id === a.roomId)?.name ?? a.roomId)
        : '',
    ]);
  }

  sheet.getRow(1).font = { bold: true };
  sheet.columns.forEach((col) => {
    col.width = 16;
  });

  const buffer = await workbook.xlsx.writeBuffer();
  return buffer as ArrayBuffer;
}
