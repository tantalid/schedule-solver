# export-reports Specification

## Purpose

Export timetables for sharing and printing.

## Requirements

### Requirement: CSV export

The system SHALL export assignments as CSV with columns for day, hour, subject, teachers, students, room.

### Requirement: Excel export

The system SHALL export an `.xlsx` workbook with at least one sheet of assignments.

### Requirement: HTML export

The system SHALL export a printable HTML timetable table.

### Requirement: Print

The system SHALL open a print-friendly view via the browser print dialog.

### Requirement: Downloads

Exports SHALL trigger a file download in the browser without a server.
