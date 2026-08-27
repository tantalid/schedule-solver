## 1. Domain form helpers

- [x] 1.1 Add `activityForm.ts` with `ActivityFormInput`, `buildActivitiesFromForm` (subjects × classes → groups; all teachers on each; count expands siblings with one `activityGroupId`), and verify unit tests for two classes, two subjects, and missing subject/class errors
- [x] 1.2 Add `activityGroupToFormInput` + `replaceActivityGroup` (remove old siblings, insert rebuilt) and verify an edit that changes count from 3 to 5 updates only that group

## 2. UI and i18n

- [x] 2.1 Add `ActivityFormDialog` (reuse `MultiSelect`; close only via × / Close / submit; no backdrop dismiss) and verify it renders fields for subject, teacher, class, duration, count, active
- [x] 2.2 Wire Add (+) and Edit on the Activities tab in `DataPanel` (edit targets the activity group for the focused/selected grid row) and verify uk+en strings for buttons, titles, and hints
- [x] 2.3 Keep spreadsheet paste/inline edit/delete-selected working unchanged and verify an existing activities grid round-trip test still passes

## 3. Verify

- [x] 3.1 Run `npm test` and `npm run build` and verify both succeed
