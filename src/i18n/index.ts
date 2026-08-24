import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

const resources = {
  uk: {
    translation: {
      appTitle: 'Schedule Solver',
      tabs: {
        data: 'Дані',
        constraints: 'Обмеження',
        timetable: 'Розклад',
        importExport: 'Імпорт / Експорт',
        solve: 'Розвʼязати',
      },
      header: {
        new: 'Новий',
        open: 'Відкрити',
        save: 'Зберегти',
        download: 'Завантажити файл',
        sample: 'Приклад',
      },
      data: {
        teachers: 'Вчителі',
        students: 'Учні (набори)',
        rooms: 'Аудиторії',
        activities: 'Активності',
        name: 'Назва',
        subject: 'Предмет',
        duration: 'Тривалість',
        active: 'Активна',
        select: 'Обрати',
      },
      timetable: {
        byTeacher: 'За вчителем',
        byGroup: 'За групою',
        byRoom: 'За аудиторією',
        lock: 'Закріпити',
        unlock: 'Відкріпити',
        clear: 'Очистити',
        emptyHint: 'Клікніть порожню клітинку, щоб розмістити обрану активність',
      },
      import: {
        title: 'Імпорт',
        fet: 'Імпорт .fet',
        csv: 'Імпорт .csv',
        xlsx: 'Імпорт .xlsx',
        diagnostics: 'Діагностика',
        unsupported: 'Непідтримувані обмеження',
        warnings: 'Попередження',
      },
      export: {
        title: 'Експорт',
        csv: 'CSV',
        xlsx: 'XLSX',
        html: 'HTML',
        print: 'Друк',
      },
      solve: {
        title: 'Розвʼязувач',
        generate: 'Згенерувати',
        cancel: 'Скасувати',
        timeLimit: 'Ліміт часу (сек)',
        log: 'Журнал',
        success: 'Розклад знайдено',
        failed: 'Не вдалося знайти розклад',
      },
      constraints: {
        time: 'Часові',
        space: 'Просторові',
        type: 'Тип',
        weight: 'Вага',
        active: 'Активне',
      },
      common: {
        loading: 'Завантаження…',
        none: 'Немає даних',
      },
    },
  },
  en: {
    translation: {
      appTitle: 'Schedule Solver',
      tabs: {
        data: 'Data',
        constraints: 'Constraints',
        timetable: 'Timetable',
        importExport: 'Import / Export',
        solve: 'Solve',
      },
      header: {
        new: 'New',
        open: 'Open',
        save: 'Save',
        download: 'Download file',
        sample: 'Sample',
      },
      data: {
        teachers: 'Teachers',
        students: 'Student sets',
        rooms: 'Rooms',
        activities: 'Activities',
        name: 'Name',
        subject: 'Subject',
        duration: 'Duration',
        active: 'Active',
        select: 'Select',
      },
      timetable: {
        byTeacher: 'By teacher',
        byGroup: 'By group',
        byRoom: 'By room',
        lock: 'Lock',
        unlock: 'Unlock',
        clear: 'Clear',
        emptyHint: 'Click an empty cell to place the selected activity',
      },
      import: {
        title: 'Import',
        fet: 'Import .fet',
        csv: 'Import .csv',
        xlsx: 'Import .xlsx',
        diagnostics: 'Diagnostics',
        unsupported: 'Unsupported constraints',
        warnings: 'Warnings',
      },
      export: {
        title: 'Export',
        csv: 'CSV',
        xlsx: 'XLSX',
        html: 'HTML',
        print: 'Print',
      },
      solve: {
        title: 'Solver',
        generate: 'Generate',
        cancel: 'Cancel',
        timeLimit: 'Time limit (sec)',
        log: 'Log',
        success: 'Timetable found',
        failed: 'Could not find a timetable',
      },
      constraints: {
        time: 'Time',
        space: 'Space',
        type: 'Type',
        weight: 'Weight',
        active: 'Active',
      },
      common: {
        loading: 'Loading…',
        none: 'No data',
      },
    },
  },
};

void i18n.use(initReactI18next).init({
  resources,
  lng: 'uk',
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
});

export default i18n;
