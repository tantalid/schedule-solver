# import-tabular Specification

## Purpose

Import teachers, subjects, and activities from CSV and Excel with a column mapping wizard.

## Requirements

### Requirement: CSV parse

The system SHALL parse CSV via PapaParse and expose rows plus detected headers.

### Requirement: Excel parse

The system SHALL parse the first worksheet of an `.xlsx` file via ExcelJS into rows and headers.

### Requirement: Column mapping

The system SHALL map user-selected columns to fields: subject, teacher, studentsSet, duration (optional), and SHALL create missing teachers/subjects/students sets by name.

#### Scenario: Minimal activities CSV

- GIVEN rows with Subject, Teacher, Students
- WHEN mapped and applied
- THEN corresponding activities exist in the project

### Requirement: Preview before apply

The system SHALL show a preview of mapped rows and validation errors before mutating the project.
