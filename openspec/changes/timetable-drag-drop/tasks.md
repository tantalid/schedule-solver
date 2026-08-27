## 1. Domain validator

- [x] 1.1 Add `src/domain/timetableConflicts.ts` with `collectTimetableConflicts(project)` covering teacher/students/room overlaps (duration-aware, exact ids), breaks, not-available, and hard max-hours/gaps; verify unit tests for overlap, clean move, duration span, and break
- [x] 1.2 Export a helper `assignmentFitsDay(hourIndex, duration, hoursInDay)` and verify duration overflow is detected without mutating the project

## 2. Store

- [x] 2.1 Add `moveActivity` / `swapActivities` (refuse lock and duration overflow; room-view `roomId` update) and verify store/unit tests for move, swap, lock refusal
- [x] 2.2 Add session `undoStack` (cap ~20) and `lastValidTimetable` updated when the conflict list is empty; verify undo restores the previous timetable and restore-last-valid clears conflicts in tests

## 3. Timetable UI

- [x] 3.1 Make unlocked lesson cards draggable and cells droppable (ignore drag from lock/clear); verify empty-cell drop moves the lesson in the running app or a component test
- [x] 3.2 Implement swap-on-occupied-cell and toasts for refused locked/duration drops; verify swap and refusals
- [x] 3.3 Mark conflicting cells (rose ring) and show a banner with count, expandable list, Undo, Restore last valid; verify click-on-item focuses a cell and Generate stays enabled
- [x] 3.4 Add uk+en strings (`timetable.*` / `conflicts.*`) including local-check disclaimer; verify both locales have the keys

## 4. Verify

- [x] 4.1 Run `npm test` and `npm run build` and verify both succeed
