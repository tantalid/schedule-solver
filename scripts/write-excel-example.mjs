/**
 * Write a small example Schedule Solver workbook + CSV for docs/fixtures.
 */
import ExcelJS from 'exceljs';
import fs from 'node:fs';
import path from 'node:path';

const outDir = path.resolve('fixtures/excel');
fs.mkdirSync(outDir, { recursive: true });

const activities = [
  { Subject: 'Математика', Teacher: 'Вч Матем', Students: '5-А', Duration: 1, Count: 5, Room: '' },
  { Subject: 'Українська мова', Teacher: 'В Укр', Students: '5-А', Duration: 1, Count: 4, Room: '' },
  { Subject: 'Іноземна мова', Teacher: 'Вч. англ', Students: '5-А', Duration: 1, Count: 3, Room: '' },
  { Subject: 'Інформатика', Teacher: 'Вчитель 7', Students: '5-А', Duration: 1, Count: 1, Room: 'Інф-1' },
  { Subject: 'Математика', Teacher: 'Вч Матем', Students: '6-А', Duration: 1, Count: 5, Room: '' },
  { Subject: 'Українська мова', Teacher: 'В Укр', Students: '6-А', Duration: 1, Count: 4, Room: '' },
];

const wb = new ExcelJS.Workbook();
wb.creator = 'Schedule Solver';

const readme = wb.addWorksheet('README');
readme.addRow(['Schedule Solver — example workbook']);
readme.addRow(['Import via Import/Export → Excel (.xlsx)']);
readme.addRow(['See docs/excel-format.md']);

wb.addWorksheet('Settings').addRows([
  ['Parameter', 'Value', 'Notes'],
  ['SchoolDays', '5', ''],
  ['PeriodsPerDay', '6', ''],
  ['Day1', 'Понеділок', ''],
  ['Day2', 'Вівторок', ''],
  ['Day3', 'Середа', ''],
  ['Day4', 'Четвер', ''],
  ['Day5', 'П’ятниця', ''],
]);

wb.addWorksheet('Days').addRows([
  ['Name'],
  ['Понеділок'],
  ['Вівторок'],
  ['Середа'],
  ['Четвер'],
  ['П’ятниця'],
]);

wb.addWorksheet('Hours').addRows([
  ['Name'],
  ['1'],
  ['2'],
  ['3'],
  ['4'],
  ['5'],
  ['6'],
]);

wb.addWorksheet('Teachers').addRows([
  ['Name', 'Code'],
  ['Вч Матем', 'T-MATH'],
  ['В Укр', 'T-UKR'],
  ['Вч. англ', 'T-ENG'],
  ['Вчитель 7', 'T-INF'],
]);

wb.addWorksheet('Classes').addRows([
  ['Name', 'Grade'],
  ['5-А', '5'],
  ['6-А', '6'],
]);

wb.addWorksheet('Subjects').addRows([
  ['Name'],
  ['Математика'],
  ['Українська мова'],
  ['Іноземна мова'],
  ['Інформатика'],
]);

wb.addWorksheet('Rooms').addRows([
  ['Name', 'Capacity'],
  ['Інф-1', '16'],
]);

const act = wb.addWorksheet('Activities');
act.addRow(['Subject', 'Teacher', 'Students', 'Duration', 'Count', 'Room']);
for (const row of activities) {
  act.addRow([
    row.Subject,
    row.Teacher,
    row.Students,
    row.Duration,
    row.Count,
    row.Room,
  ]);
}
act.getRow(1).font = { bold: true };

const xlsxPath = path.join(outDir, 'activities.example.xlsx');
await wb.xlsx.writeFile(xlsxPath);

const csv = [
  'Subject,Teacher,Students,Duration,Count,Room',
  ...activities.map(
    (r) =>
      `${r.Subject},${r.Teacher},${r.Students},${r.Duration},${r.Count},${r.Room}`,
  ),
].join('\n');
fs.writeFileSync(path.join(outDir, 'activities.example.csv'), csv, 'utf8');

console.log('Wrote', xlsxPath);
console.log('Wrote', path.join(outDir, 'activities.example.csv'));
