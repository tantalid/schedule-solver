## Context

See proposal.md. Activities already live in a spreadsheet (`DataPanel` + `SpreadsheetTable`) with Count expanding into `activityGroupId` siblings (`crud.ts`). Constraints use `ConstraintFormDialog` + `MultiSelect` for bulk add/edit without replacing their list. This change mirrors that dialog pattern on the Activities tab while keeping the grid.

## Goals / Non-Goals

**Goals:**

- Reuse `MultiSelect` and dialog chrome patterns from Constraints.
- Pure domain helpers to build/replace activity groups from form input (testable without React).
- Same Count → N siblings semantics as the grid.

**Non-Goals:**

- Rewriting other entity tabs (teachers, rooms, …) to dialog forms.
- Schema / IndexedDB / `.stt.json` migration (`schemaVersion` unchanged).
- CP-SAT encoding changes (activities shape unchanged).

## Decisions

### 1. Expand subjects × classes; teachers are co-teachers

Cartesian product of selected subjects and classes. Each product cell becomes one activity group. All selected teacher ids go on every activity in that group (`teacherIds`).

**Alternative:** explode one activity per teacher — rejects co-teaching and mismatches “same lesson, many classes” (the main bulk case).

### 2. Keep spreadsheet; add toolbar + dialog

Add `+` (and Edit when one activity-group row is the edit target) on the Activities toolbar. Spreadsheet remains for paste and cell tweaks.

**Alternative:** Constraints-style list only — larger UX rewrite; out of scope.

### 3. Form module `activityForm.ts`

Mirror `constraintForm.ts`: `ActivityFormInput`, `buildActivitiesFromForm`, `replaceActivityGroup`, `activityGroupToFormInput`. Reuse existing id allocation / group id patterns from `activitiesFromGridRows`.

### 4. Dialog dismiss policy

Close only via ×, Close, and successful Submit — no backdrop click, no Escape. Matches the fixed Constraints dialog behavior.

### 5. Edit scope

Edit opens for one spreadsheet row (= one activity group). Prefill subject/teacher(s)/class/duration/count/active. Save deletes that group’s activities and inserts the rebuilt set (may expand to multiple groups if the user adds more classes/subjects — allowed; warn in hint).

**Alternative:** forbid multi expand on edit — too rigid for “add 5-B to this Math line”.

### 6. No schema migration

Only UI + helpers over existing `Activity` fields.

## Risks / Trade-offs

- **[Large cartesian]** Many subjects × many classes × high count can create hundreds of activities. → Validate non-empty subject/class; optional soft cap warning in the dialog if product × count exceeds a threshold (e.g. 200); still allow confirm.
- **[Edit expands unexpectedly]** User edits one class row but multi-selects more classes → multiple groups. → Hint text: multi class/subject creates multiple groups.
- **[Grid vs dialog drift]** Two writers of activities. → Both go through the same helpers or shared rebuild rules; tests cover form and grid Count semantics.

## Migration Plan

- Deploy; Activities tab gains Add/Edit; existing projects unchanged.
- Rollback = remove dialog + helpers; spreadsheet remains sufficient.

## Open Questions

None.
