# project-storage Specification

## Purpose

Persist projects in the browser (IndexedDB) and as downloadable `.stt.json` files.

## Requirements

### Requirement: IndexedDB persistence

The system SHALL store projects in IndexedDB via Dexie and SHALL restore the last opened project on startup when present.

#### Scenario: First visit

- GIVEN an empty database
- WHEN the app starts
- THEN a sample project is created and saved

### Requirement: Project file export/import

The system SHALL export the current project as UTF-8 JSON with extension `.stt.json` and SHALL import such files only after Zod validation succeeds.

#### Scenario: Invalid file

- GIVEN a JSON file that fails schema validation
- WHEN the user imports it
- THEN the current project is unchanged and an error is shown

### Requirement: Autosave on mutation

The system SHALL persist project mutations to IndexedDB after edits (debounced or immediate) so a refresh does not lose data.
