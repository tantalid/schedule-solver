# import-tabular Specification

## Purpose

Import teachers, subjects, and activities from CSV and Excel with a column mapping wizard.

## Requirements

### Requirement: CSV parse

The system SHALL parse CSV via PapaParse and expose rows plus detected headers.

### Requirement: Excel parse

The system SHALL parse the first worksheet of an `.xlsx` file via ExcelJS into rows and headers.

### Requirement: Column mapping

The system SHALL map user-selected columns to fields: subject, teacher, studentsSet, duration (optional), count/hoursPerWeek (optional), room (optional), and SHALL create missing teachers/subjects/students sets by name.

#### Scenario: Count expands lessons

- GIVEN a row with Subject Math, Count 5, Duration 1
- WHEN imported
- THEN five activities of duration 1 are created

### Requirement: Workbook mode

When an Excel file contains a sheet named `Activities`, the system SHALL import that workbook mode (Settings/Days/Hours/Teachers/Classes/Rooms/Subjects optional) as documented in `docs/excel-format.md`.

### Requirement: Preview before apply

The system SHALL show a preview of mapped rows and validation errors before mutating the project.
