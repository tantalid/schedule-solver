## Why

Entering many similar lessons on the Activities spreadsheet (same subject/teacher, many classes, shared count/duration) is slow cell-by-cell. The Constraints tab already solves this with an Add/Edit dialog and multi-select that creates or updates several rows at once. Activities need the same bulk workflow.

## What Changes

- Add an **Add activity** dialog on the Activities tab (Constraints-style): multi-select for subjects, teachers, and classes, plus duration, count, and active.
- Selecting multiple subjects and/or classes SHALL expand into one activity group per combination (shared teachers, duration, count, active on each group).
- Add an **Edit** path: open the same dialog from a selected activity row (or row details control) to change that activity group; when several similar rows are selected for edit as a group, saving replaces the edited group(s) like Constraints edit groups.
- Keep the existing spreadsheet for inline cell edits, paste, filter, and delete-selected.
- Dialog closes only via explicit buttons (Close / × / submit), not backdrop click or Escape (match current Constraints dialog UX).
- Ukrainian/English i18n for the new controls and hints.

## Capabilities

### New Capabilities

- (none)

### Modified Capabilities

- `data-model`: Extend the editable-entities requirement so Activities support Constraints-like bulk add/edit via a form dialog in addition to the spreadsheet.

## Impact

- `src/components/DataPanel.tsx` — toolbar Add/Edit, dialog wiring
- New `ActivityFormDialog` (reuse `MultiSelect` from constraints)
- `src/domain/crud.ts` (or a small `activityForm.ts`) — build/replace activity groups from form input
- `src/i18n/index.ts` — uk/en strings
- Tests for form expand (multi class/subject) and edit replace

## Non-goals

- Replacing the Activities spreadsheet with a Constraints-only list UI.
- Bulk editing arbitrary heterogeneous selections into one merged row (edit targets one activity group, or a homogeneous edit group).
- Changing FET/tabular import or the activity domain schema (`schemaVersion` stays `1`).
- Multi-teacher explode into separate activities (multiple teachers on one form = co-teachers on each created activity).
