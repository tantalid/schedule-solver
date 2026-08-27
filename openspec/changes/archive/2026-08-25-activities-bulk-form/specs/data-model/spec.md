## MODIFIED Requirements

### Requirement: Editable entities via spreadsheet UI

The system SHALL allow creating, renaming, and deleting days, hours, subjects, teachers, classes (flat groups), rooms, and activities through an in-app spreadsheet editor with paste support for bulk entry. Activities SHALL additionally support bulk add and edit through a form dialog (see Activities bulk add and edit form).

#### Scenario: Bulk paste teachers

- GIVEN the Teachers sheet is open
- WHEN the user pastes multiple newline-separated names into the grid
- THEN each non-empty name becomes a teacher entity

#### Scenario: Activity count expands lessons

- GIVEN an activity grid row with Count `3` and Duration `1`
- WHEN the row is committed
- THEN three activities sharing an activity group id exist

#### Scenario: Activity dropdowns link by id

- GIVEN subjects and teachers defined on their tabs
- WHEN an activity selects a teacher by dropdown
- THEN the activity stores `teacherId` and renaming the teacher does not require editing the activity

## ADDED Requirements

### Requirement: Activities bulk add and edit form

On the Activities tab, the system SHALL provide an Add dialog (and an Edit dialog for an existing activity group) modeled on the Constraints form: multi-select for subjects, teachers, and classes, plus duration, count, and active. Saving Add SHALL create one activity group per selected subject × class combination; every selected teacher SHALL be attached to each created activity; count SHALL expand into that many sibling activities sharing one `activityGroupId` (same semantics as the spreadsheet Count column). Subject and class SHALL each require at least one selection. Edit SHALL replace the targeted activity group with the rebuilt activities from the form. The dialog SHALL close only via explicit buttons (submit, close, or dismiss control), not by clicking the dimmed backdrop.

#### Scenario: Bulk add for two classes

- **GIVEN** subjects and teachers exist and the Add activity dialog is open
- **WHEN** the user selects subject Math, teacher Alice, classes `5-A` and `5-B`, duration `1`, count `4`, and saves
- **THEN** the project contains two activity groups (one for `5-A`, one for `5-B`), each with four duration-1 Math lessons taught by Alice

#### Scenario: Multi subject expands

- **GIVEN** the Add activity dialog is open
- **WHEN** the user selects subjects Math and English, one teacher, one class, count `1`, and saves
- **THEN** two activity groups exist (Math and English) for that class

#### Scenario: Edit replaces one group

- **GIVEN** an activity group Math / Alice / `5-A` with count `3`
- **WHEN** the user opens Edit for that group, sets count to `5`, and saves
- **THEN** that group has five sibling activities and other activity groups are unchanged

#### Scenario: Backdrop does not dismiss

- **GIVEN** the Add or Edit activity dialog is open
- **WHEN** the user clicks the dimmed area outside the dialog panel
- **THEN** the dialog stays open
