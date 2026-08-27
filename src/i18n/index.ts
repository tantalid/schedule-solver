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
      },
      header: {
        new: 'Новий',
        import: 'Імпорт',
        save: 'Зберегти',
        export: 'Експорт',
        sample: 'Приклад',
      },
      data: {
        days: 'Дні',
        hours: 'Уроки',
        subjects: 'Предмети',
        teachers: 'Вчителі',
        classes: 'Класи',
        rooms: 'Аудиторії',
        room: 'Аудиторія',
        activities: 'Активності',
        name: 'Назва',
        subject: 'Предмет',
        teacher: 'Вчитель',
        class: 'Клас',
        duration: 'Тривалість',
        count: 'К-сть',
        capacity: 'Місткість',
        active: 'Активна',
        select: 'Обрати',
        filter: 'Фільтр…',
        deleteSelected: 'Видалити',
        yes: 'Так',
        no: 'Ні',
        teacherHours: 'Години',
        teachersHint:
          'Колонка «Години» — сума тривалостей активних уроків вчителя з вкладки «Активності» (довідково).',
        spreadsheetHint:
          'Клікніть клітинку для редагування. Tab / Enter — далі. Вставка з Excel (Ctrl+V). Порожній рядок знизу — для додавання.',
        activitiesHint:
          'Предмет, вчитель, клас, тривалість і активність — зі списків (звʼязок через id). Клік по заголовку колонки сортує. К-сть — число уроків. «+» — масове додавання кількох класів/предметів.',
        fillEntitiesFirst:
          'Додайте предмети і класи на відповідних вкладках — тоді вони зʼявляться в списках активностей. Вчителі опційні.',
        activityAdd: 'Додати',
        activityEdit: 'Редагувати',
        activityAddTitle: 'Нова активність',
        activityEditTitle: 'Редагувати активність',
        activityAddSubmit: 'Додати',
        activityEditSubmit: 'Зберегти',
        activityAddHint:
          'Оберіть предмети, вчителів і класи. Кілька предметів і класів дають окрему групу уроків на кожну комбінацію.',
        activityEditHint:
          'Збереження замінює цю групу уроків. Якщо обрати кілька предметів або класів — зʼявиться кілька груп.',
        activityMultiExpandHint:
          'Можна обрати кілька — буде створено групу для кожної комбінації предмет × клас.',
        activityTeachersHint:
          'Кілька вчителів додаються до кожного уроку (спільне викладання).',
        activityErrors: {
          generic: 'Перевірте заповнення полів.',
          subjectRequired: 'Оберіть принаймні один предмет.',
          classRequired: 'Оберіть принаймні один клас.',
          teacherRequired: 'Оберіть дійсних вчителів.',
        },
      },
      timetable: {
        byTeacher: 'За вчителем',
        byGroup: 'За групою',
        byRoom: 'За аудиторією',
        lock: 'Закріпити',
        unlock: 'Відкріпити',
        clear: 'Очистити',
        emptyHint:
          'Перетягніть урок на іншу клітинку або клікніть порожню, щоб розмістити обрану активність',
        undo: 'Скасувати',
        restoreValid: 'Відновити валідний',
        dropLocked: 'Цей урок закріплено — спочатку відкріпіть.',
        dropDoesNotFit: 'Урок не вміщається в цей день (тривалість).',
      },
      conflicts: {
        title: '{{count}} локальних конфліктів',
        disclaimer:
          'Локальна перевірка (накладання, перерви, недоступність, жорсткі години/вікна). Generate може знайти ще інші порушення.',
        teacherOverlap: 'Накладання вчителя',
        studentsOverlap: 'Накладання класу',
        roomOverlap: 'Накладання аудиторії',
        break: 'Урок у перерві',
        teacherUnavailable: 'Вчитель недоступний',
        studentsUnavailable: 'Клас недоступний',
        roomUnavailable: 'Аудиторія недоступна',
        teacherMaxHoursDaily: 'Перевищено макс. годин учителя на день',
        studentsMaxHoursDaily: 'Перевищено макс. годин класу на день',
        teacherMinHoursDaily: 'Замало годин учителя на день',
        studentsMinHoursDaily: 'Замало годин класу на день',
        teacherMaxGapsPerWeek: 'Перевищено макс. вікон учителя на тиждень',
        studentsMaxGapsPerDay: 'Перевищено макс. вікон класу на день',
      },
      import: {
        title: 'Імпорт',
        project: 'Проєкт (.stt.json)',
        fet: 'FET (.fet)',
        csv: 'CSV',
        xlsx: 'Excel (.xlsx)',
        diagnostics: 'Діагностика',
        unsupported: 'Непідтримувані обмеження',
        warnings: 'Попередження',
      },
      export: {
        title: 'Експорт',
        project: 'Проєкт (.stt.json)',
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
        value: 'Значення',
        valueMaxHours: 'Макс. годин',
        valueMinHours: 'Мін. годин',
        valueMaxGaps: 'Макс. вікон',
        valueMinDays: 'Мін. днів',
        details: 'Параметри',
        hint: 'Список обмежень. Додайте нові через «+» — у формі з’являться лише поля, потрібні для обраного типу. Можна обрати кілька класів/учителів тощо за раз.',
        aboutType: 'Опис типу:',
        pickType: 'Оберіть тип…',
        alwaysHardNote: 'Це обмеження завжди жорстке (вага 100).',
        add: 'Додати',
        addTitle: 'Нове обмеження',
        addSubmit: 'Додати',
        editTitle: 'Редагувати обмеження',
        editSubmit: 'Зберегти',
        editHint:
          'Зміни замінюють цей рядок. Якщо обрати кілька елементів — замість одного з’явиться кілька обмежень.',
        editGroupHint:
          'Знайдено {{count}} обмежень того ж типу (та ваги/значення). У формі зібрано всі їхні елементи; збереження замінить усю групу.',
        editMultiHint:
          'Можна додати ще елементи: поточна група рядків заміниться на нові обмеження.',
        editTypeLocked: 'Тип змінити не можна — видаліть і додайте нове.',
        editClickHint: 'Натисніть, щоб редагувати',
        editEmptyDetails: 'Налаштувати…',
        selectAll: 'Обрати всі',
        filterAllTypes: 'Усі типи',
        allEntities: 'Усі',
        emptyMeansAll: 'Порожній вибір = застосувати до всіх. Або оберіть кілька елементів — буде створено окреме обмеження для кожного.',
        multiSelectHint:
          'Можна обрати кілька елементів — буде створено окреме обмеження для кожного.',
        mergeRoomsHint:
          'Кілька кімнат об’єднуються в одне обмеження зі списком кімнат.',
        slotsHint:
          'Обрані дні × уроки дають набір заборонених слотів.',
        slotsEditHint:
          'Зараз збережено точний набір слотів. Якщо змінити дні або уроки — слоти перерахуються як усі комбінації день×урок.',
        startMode: 'Режим',
        startModeExactly: 'Саме в цей урок',
        startModeNotBefore: 'Не раніше',
        startModeNotAfter: 'Не пізніше',
        allowEmptyDays: 'Дозволити порожній день',
        errors: {
          generic: 'Перевірте заповнення полів.',
          typeRequired: 'Оберіть тип обмеження.',
          unknownType: 'Невідомий тип обмеження.',
          slotsRequired: 'Оберіть принаймні один день і один урок.',
          teacherRequired: 'Оберіть принаймні одного вчителя.',
          classRequired: 'Оберіть принаймні один клас.',
          roomRequired: 'Оберіть принаймні одну кімнату.',
          activityRequired: 'Оберіть принаймні одну активність.',
          activitySlotRequired: 'Оберіть активність, день і урок.',
          hourRequired: 'Оберіть один урок.',
          subjectRoomRequired: 'Оберіть предмет і кімнату.',
          activityRoomRequired: 'Оберіть активність і кімнату.',
          nothingToAdd: 'Немає що додати.',
        },
        types: {
          basicCompulsoryTime: {
            name: 'Базове часове',
            description:
              'Учитель і клас не можуть мати два уроки в один і той самий час.',
          },
          basicCompulsorySpace: {
            name: 'Базове просторове',
            description:
              'В одній кімнаті в один час може бути лише одна активність.',
          },
          breakTimes: {
            name: 'Перерва / заборонений час',
            description:
              'Загальна заборона слотів (дні × уроки) для всіх.',
          },
          teacherNotAvailable: {
            name: 'Учитель недоступний',
            description:
              'Обрані вчителі не можуть вести урок у вибрані дні та години.',
          },
          studentsNotAvailable: {
            name: 'Клас недоступний',
            description:
              'Обрані класи не можуть мати урок у вибрані дні та години.',
          },
          roomNotAvailable: {
            name: 'Кімната недоступна',
            description:
              'Обрані кімнати недоступні у вибрані дні та години.',
          },
          teacherMaxHoursDaily: {
            name: 'Макс. годин учителю на день',
            description:
              'Максимум годин на день. Порожній список учителів = для всіх; кілька учителів — окреме обмеження кожному.',
          },
          studentsMaxHoursDaily: {
            name: 'Макс. годин класу на день',
            description:
              'Максимум уроків на день. Порожній список класів = для всіх.',
          },
          teacherMinHoursDaily: {
            name: 'Мін. годин учителю на день',
            description:
              'Мінімум годин на день. Порожній день дозволений окремим прапорцем. Порожній список учителів = для всіх.',
          },
          studentsMinHoursDaily: {
            name: 'Мін. годин класу на день',
            description:
              'Мінімум уроків на день. Порожній день дозволений окремим прапорцем. Порожній список класів = для всіх.',
          },
          teacherMaxGapsPerWeek: {
            name: 'Макс. вікон учителю на тиждень',
            description:
              'Максимум «вікон» у розкладі вчителя за тиждень. Можна обрати кількох учителів.',
          },
          studentsMaxGapsPerDay: {
            name: 'Макс. вікон класу на день',
            description:
              'Максимум вікон у розкладі класу за день. Можна обрати кілька класів одразу.',
          },
          minDaysBetweenActivities: {
            name: 'Мін. днів між уроками',
            description:
              'Мінімум днів між уроками групи активностей (наприклад, подвоєна математика).',
          },
          activityPreferredStartingTime: {
            name: 'Бажаний час початку',
            description:
              'Бажаний (або жорсткий при вазі 100) час початку для обраних активностей.',
          },
          studentsPreferredStartingHour: {
            name: 'Бажаний час початку занять класу',
            description:
              'Перший урок класу в кожен день: саме в обраний час, не раніше або не пізніше. Порожній день дозволений. Порожній список класів = для всіх.',
          },
          subjectPreferredRoom: {
            name: 'Предмет → кімната',
            description:
              'Уроки предмета — у вибраній кімнаті. Кілька предметів/кімнат дають комбінації.',
          },
          subjectPreferredRooms: {
            name: 'Предмет → кімнати',
            description:
              'Уроки предмета — в одній із кількох кімнат (один список на предмет).',
          },
          activityPreferredRoom: {
            name: 'Активність → кімната',
            description: 'Конкретна активність — у вибраній кімнаті.',
          },
          activityPreferredRooms: {
            name: 'Активність → кімнати',
            description:
              'Активність — в одній із кількох кімнат.',
          },
        },
      },
      common: {
        loading: 'Завантаження…',
        none: 'Немає даних',
        close: 'Закрити',
        clear: 'Очистити',
        selectAll: 'Обрати всі',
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
      },
      header: {
        new: 'New',
        import: 'Import',
        save: 'Save',
        export: 'Export',
        sample: 'Sample',
      },
      data: {
        days: 'Days',
        hours: 'Periods',
        subjects: 'Subjects',
        teachers: 'Teachers',
        classes: 'Classes',
        rooms: 'Rooms',
        room: 'Room',
        activities: 'Activities',
        name: 'Name',
        subject: 'Subject',
        teacher: 'Teacher',
        class: 'Class',
        duration: 'Duration',
        count: 'Count',
        capacity: 'Capacity',
        active: 'Active',
        select: 'Select',
        filter: 'Filter…',
        deleteSelected: 'Delete',
        yes: 'Yes',
        no: 'No',
        teacherHours: 'Hours',
        teachersHint:
          'The Hours column is the sum of durations of the teacher’s active lessons from Activities (read-only).',
        spreadsheetHint:
          'Click a cell to edit. Tab / Enter to move. Paste from Excel (Ctrl+V). Trailing empty row adds new entries.',
        activitiesHint:
          'Subject, teacher, class, duration and active use dropdowns (linked by id). Click a column header to sort. Count is the number of lessons. Use “+” to bulk-add several classes/subjects.',
        fillEntitiesFirst:
          'Add subjects and classes on their tabs first — then they appear in activity dropdowns. Teachers are optional.',
        activityAdd: 'Add',
        activityEdit: 'Edit',
        activityAddTitle: 'New activity',
        activityEditTitle: 'Edit activity',
        activityAddSubmit: 'Add',
        activityEditSubmit: 'Save',
        activityAddHint:
          'Pick subjects, teachers and classes. Multiple subjects and classes create one lesson group per combination.',
        activityEditHint:
          'Saving replaces this lesson group. Selecting more subjects or classes creates multiple groups.',
        activityMultiExpandHint:
          'You can select several — one group is created per subject × class combination.',
        activityTeachersHint:
          'Multiple teachers are attached to every lesson (co-teaching).',
        activityErrors: {
          generic: 'Check the form fields.',
          subjectRequired: 'Select at least one subject.',
          classRequired: 'Select at least one class.',
          teacherRequired: 'Select valid teachers.',
        },
      },
      timetable: {
        byTeacher: 'By teacher',
        byGroup: 'By group',
        byRoom: 'By room',
        lock: 'Lock',
        unlock: 'Unlock',
        clear: 'Clear',
        emptyHint:
          'Drag a lesson onto another cell, or click an empty cell to place the selected activity',
        undo: 'Undo',
        restoreValid: 'Restore last valid',
        dropLocked: 'This lesson is locked — unlock it first.',
        dropDoesNotFit: 'This lesson does not fit the remaining hours of the day.',
      },
      conflicts: {
        title: '{{count}} local conflicts',
        disclaimer:
          'Local checks (overlaps, breaks, unavailability, hard hours/gaps). Generate may still fail on other hard constraints.',
        teacherOverlap: 'Teacher overlap',
        studentsOverlap: 'Class overlap',
        roomOverlap: 'Room overlap',
        break: 'Lesson on a break',
        teacherUnavailable: 'Teacher not available',
        studentsUnavailable: 'Class not available',
        roomUnavailable: 'Room not available',
        teacherMaxHoursDaily: 'Teacher max hours daily exceeded',
        studentsMaxHoursDaily: 'Class max hours daily exceeded',
        teacherMinHoursDaily: 'Teacher min hours daily not met',
        studentsMinHoursDaily: 'Class min hours daily not met',
        teacherMaxGapsPerWeek: 'Teacher max gaps per week exceeded',
        studentsMaxGapsPerDay: 'Class max gaps per day exceeded',
      },
      import: {
        title: 'Import',
        project: 'Project (.stt.json)',
        fet: 'FET (.fet)',
        csv: 'CSV',
        xlsx: 'Excel (.xlsx)',
        diagnostics: 'Diagnostics',
        unsupported: 'Unsupported constraints',
        warnings: 'Warnings',
      },
      export: {
        title: 'Export',
        project: 'Project (.stt.json)',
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
        value: 'Value',
        valueMaxHours: 'Max hours',
        valueMinHours: 'Min hours',
        valueMaxGaps: 'Max gaps',
        valueMinDays: 'Min days',
        details: 'Details',
        hint: 'Constraint list. Add via “+” — the form shows only fields for the selected type. You can pick multiple classes/teachers at once.',
        aboutType: 'Type description:',
        pickType: 'Choose a type…',
        alwaysHardNote: 'This constraint is always hard (weight 100).',
        add: 'Add',
        addTitle: 'New constraint',
        addSubmit: 'Add',
        editTitle: 'Edit constraint',
        editSubmit: 'Save',
        editHint:
          'Saving replaces this row. Selecting multiple entities expands it into several constraints.',
        editGroupHint:
          'Found {{count}} constraints of the same type (and weight/value). The form includes all their entities; saving replaces the whole group.',
        editMultiHint:
          'You can add more entities: the current group of rows will be replaced by the new constraints.',
        editTypeLocked: 'Type cannot be changed — delete and add a new one.',
        editClickHint: 'Click to edit',
        editEmptyDetails: 'Configure…',
        selectAll: 'Select all',
        filterAllTypes: 'All types',
        allEntities: 'All',
        emptyMeansAll:
          'Empty selection = apply to all. Or pick several items — one constraint is created per item.',
        multiSelectHint:
          'You can select multiple items — one constraint is created per item.',
        mergeRoomsHint:
          'Multiple rooms are merged into one preferred-rooms constraint.',
        slotsHint: 'Selected days × periods become forbidden slots.',
        slotsEditHint:
          'Exact slots are preserved. Changing days or periods rebuilds slots as the full day×period product.',
        startMode: 'Mode',
        startModeExactly: 'Exactly this period',
        startModeNotBefore: 'Not before',
        startModeNotAfter: 'Not after',
        allowEmptyDays: 'Allow empty days',
        errors: {
          generic: 'Check the form fields.',
          typeRequired: 'Choose a constraint type.',
          unknownType: 'Unknown constraint type.',
          slotsRequired: 'Select at least one day and one period.',
          teacherRequired: 'Select at least one teacher.',
          classRequired: 'Select at least one class.',
          roomRequired: 'Select at least one room.',
          activityRequired: 'Select at least one activity.',
          activitySlotRequired: 'Select an activity, day and period.',
          hourRequired: 'Select one period.',
          subjectRoomRequired: 'Select a subject and a room.',
          activityRoomRequired: 'Select an activity and a room.',
          nothingToAdd: 'Nothing to add.',
        },
        types: {
          basicCompulsoryTime: {
            name: 'Basic compulsory time',
            description:
              'A teacher and a class cannot have two lessons at the same time.',
          },
          basicCompulsorySpace: {
            name: 'Basic compulsory space',
            description:
              'A room can host only one activity at a given time.',
          },
          breakTimes: {
            name: 'Break / forbidden time',
            description: 'Global forbidden slots (days × periods) for everyone.',
          },
          teacherNotAvailable: {
            name: 'Teacher not available',
            description:
              'Selected teachers cannot teach on the chosen days and periods.',
          },
          studentsNotAvailable: {
            name: 'Class not available',
            description:
              'Selected classes cannot have lessons on the chosen days and periods.',
          },
          roomNotAvailable: {
            name: 'Room not available',
            description:
              'Selected rooms are unavailable on the chosen days and periods.',
          },
          teacherMaxHoursDaily: {
            name: 'Teacher max hours daily',
            description:
              'Maximum daily hours. Empty teacher list = all; multiple teachers create one constraint each.',
          },
          studentsMaxHoursDaily: {
            name: 'Class max hours daily',
            description:
              'Maximum daily lessons. Empty class list = all classes.',
          },
          teacherMinHoursDaily: {
            name: 'Teacher min hours daily',
            description:
              'Minimum daily hours. Empty days are optional via the checkbox. Empty teacher list = all.',
          },
          studentsMinHoursDaily: {
            name: 'Class min hours daily',
            description:
              'Minimum daily lessons. Empty days are optional via the checkbox. Empty class list = all classes.',
          },
          teacherMaxGapsPerWeek: {
            name: 'Teacher max gaps per week',
            description:
              'Maximum gaps in a teacher’s weekly timetable. Multiple teachers supported.',
          },
          studentsMaxGapsPerDay: {
            name: 'Class max gaps per day',
            description:
              'Maximum gaps in a class timetable per day. Select multiple classes at once.',
          },
          minDaysBetweenActivities: {
            name: 'Min days between activities',
            description:
              'Minimum days between lessons of an activity group (e.g. split Math).',
          },
          activityPreferredStartingTime: {
            name: 'Preferred starting time',
            description:
              'Preferred (or hard at weight 100) start time for selected activities.',
          },
          studentsPreferredStartingHour: {
            name: 'Class preferred starting hour',
            description:
              'First lesson of the class each day: exactly at the chosen period, not before, or not after. An empty day is allowed. Empty class list = all classes.',
          },
          subjectPreferredRoom: {
            name: 'Subject preferred room',
            description:
              'Subject lessons use the chosen room. Multiple subjects/rooms create combinations.',
          },
          subjectPreferredRooms: {
            name: 'Subject preferred rooms',
            description:
              'Subject lessons use one of several rooms (one list per subject).',
          },
          activityPreferredRoom: {
            name: 'Activity preferred room',
            description: 'A specific activity should use the given room.',
          },
          activityPreferredRooms: {
            name: 'Activity preferred rooms',
            description: 'Activity uses one of several rooms.',
          },
        },
      },
      common: {
        loading: 'Loading…',
        none: 'No data',
        close: 'Close',
        clear: 'Clear',
        selectAll: 'Select all',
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
