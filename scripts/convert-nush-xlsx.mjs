/**
 * Convert NUSH school_timetable template workbook → Schedule Solver .xlsx format.
 *
 * Usage:
 *   node scripts/convert-nush-xlsx.mjs [input.xlsx] [output.xlsx]
 */
import ExcelJS from 'exceljs';
import fs from 'node:fs';
import path from 'node:path';

const inputPath =
  process.argv[2] ??
  path.resolve('imports/school_timetable_nush_template_v2 (1).xlsx');
const outputPath =
  process.argv[3] ?? path.resolve('imports/nush-5-9.stt.xlsx');

function cellText(value) {
  if (value == null) return '';
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
    return String(value).trim();
  }
  if (typeof value === 'object') {
    if (typeof value.text === 'string') return value.text.trim();
    if (Array.isArray(value.richText)) {
      return value.richText.map((r) => r.text).join('').trim();
    }
    if (value.result != null) return cellText(value.result);
  }
  return String(value).trim();
}

function readTable(ws) {
  const matrix = [];
  ws.eachRow({ includeEmpty: false }, (row) => {
    const values = row.values ?? [];
    const cells = values.slice(1).map(cellText);
    if (cells.every((c) => !c)) return;
    matrix.push(cells);
  });
  if (!matrix.length) return { headers: [], rows: [] };
  const headers = matrix[0].map((h, i) => h || `Column${i + 1}`);
  const rows = matrix.slice(1).map((cells) => {
    const out = {};
    headers.forEach((h, i) => {
      out[h] = cells[i] ?? '';
    });
    return out;
  });
  return { headers, rows };
}

function addSheet(wb, name, headers, rows) {
  const ws = wb.addWorksheet(name);
  ws.addRow(headers);
  ws.getRow(1).font = { bold: true };
  for (const row of rows) {
    ws.addRow(headers.map((h) => row[h] ?? ''));
  }
  headers.forEach((_, i) => {
    ws.getColumn(i + 1).width = Math.min(
      40,
      Math.max(
        12,
        ...rows.map((r) => String(r[headers[i]] ?? '').length + 2),
        headers[i].length + 2,
      ),
    );
  });
  return ws;
}

async function main() {
  if (!fs.existsSync(inputPath)) {
    console.error('Input not found:', inputPath);
    process.exit(1);
  }

  const src = new ExcelJS.Workbook();
  await src.xlsx.load(fs.readFileSync(inputPath));

  const settingsT = readTable(src.getWorksheet('Settings'));
  const classesT = readTable(src.getWorksheet('Classes'));
  const teachersT = readTable(src.getWorksheet('Teachers'));
  const subjectsT = readTable(src.getWorksheet('Subjects'));
  const teachingT = readTable(src.getWorksheet('Teaching'));
  const curriculumT = readTable(src.getWorksheet('Curriculum'));

  const settings = {};
  for (const row of settingsT.rows) {
    const key = row.Parameter ?? row.parameter ?? '';
    if (key) settings[key] = row.Value ?? row.value ?? '';
  }

  const teachKey = (cls, subj) => `${cls}||${subj}`;
  const teacherByClassSubject = new Map();
  for (const row of teachingT.rows) {
    const teacher = (row.TeacherName ?? '').trim();
    const subject = (row.SubjectName ?? '').trim();
    const cls = (row.ClassName ?? '').trim();
    if (cls && subject) teacherByClassSubject.set(teachKey(cls, subject), teacher);
  }

  const activityRows = [];
  const warnings = [];
  for (const row of curriculumT.rows) {
    const cls = (row.ClassName ?? '').trim();
    const subject = (row.SubjectName ?? '').trim();
    const hours = Number(row.HoursPerWeek) || 0;
    if (!cls || !subject || hours <= 0) continue;
    const teacher = teacherByClassSubject.get(teachKey(cls, subject));
    if (!teacher) {
      warnings.push(`No teacher for ${cls} / ${subject}`);
      continue;
    }
    activityRows.push({
      Subject: subject,
      Teacher: teacher,
      Students: cls,
      Duration: 1,
      Count: hours,
      Room: '',
      Notes: row.Notes ?? '',
    });
  }

  const out = new ExcelJS.Workbook();
  out.creator = 'Schedule Solver';
  out.created = new Date();

  const readme = out.addWorksheet('README');
  readme.addRow(['Schedule Solver workbook']);
  readme.addRow([
    'Converted from NUSH template',
    path.basename(inputPath),
  ]);
  readme.addRow([
    'Import',
    'Open Schedule Solver → Import/Export → Excel (.xlsx). Sheet Activities is required.',
  ]);
  readme.addRow([
    'Count',
    'HoursPerWeek from Curriculum; each Count expands to that many duration-1 lessons.',
  ]);
  readme.addRow(['Docs', 'docs/excel-format.md']);

  addSheet(out, 'Settings', ['Parameter', 'Value', 'Notes'], [
    {
      Parameter: 'SchoolDays',
      Value: settings.SchoolDays || '5',
      Notes: '',
    },
    {
      Parameter: 'PeriodsPerDay',
      Value: settings.PeriodsPerDay || '7',
      Notes: '',
    },
    ...[1, 2, 3, 4, 5].map((i) => ({
      Parameter: `Day${i}`,
      Value: settings[`Day${i}`] || '',
      Notes: '',
    })),
  ]);

  addSheet(
    out,
    'Days',
    ['Name'],
    [1, 2, 3, 4, 5]
      .map((i) => settings[`Day${i}`])
      .filter(Boolean)
      .map((Name) => ({ Name })),
  );

  const periods = Number(settings.PeriodsPerDay) || 7;
  addSheet(
    out,
    'Hours',
    ['Name'],
    Array.from({ length: periods }, (_, i) => ({ Name: String(i + 1) })),
  );

  addSheet(
    out,
    'Teachers',
    ['Name', 'Code'],
    teachersT.rows.map((r) => ({
      Name: (r.TeacherName ?? '').trim(),
      Code: (r.TeacherID ?? '').trim(),
    })).filter((r) => r.Name),
  );

  addSheet(
    out,
    'Classes',
    ['Name', 'Grade', 'Code'],
    classesT.rows.map((r) => ({
      Name: (r.ClassName ?? '').trim(),
      Grade: (r.Grade ?? '').trim(),
      Code: (r.ClassID ?? '').trim(),
    })).filter((r) => r.Name),
  );

  addSheet(
    out,
    'Subjects',
    ['Name', 'Code'],
    subjectsT.rows.map((r) => ({
      Name: (r.SubjectName ?? '').trim(),
      Code: (r.SubjectID ?? '').trim(),
    })).filter((r) => r.Name),
  );

  addSheet(out, 'Rooms', ['Name', 'Capacity'], []);

  addSheet(
    out,
    'Activities',
    ['Subject', 'Teacher', 'Students', 'Duration', 'Count', 'Room', 'Notes'],
    activityRows,
  );

  await out.xlsx.writeFile(outputPath);

  const expanded = activityRows.reduce((s, r) => s + Number(r.Count), 0);
  console.log(
    JSON.stringify(
      {
        input: inputPath,
        output: outputPath,
        activityRows: activityRows.length,
        expandedLessons: expanded,
        warnings,
      },
      null,
      2,
    ),
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
