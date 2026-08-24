# app-shell Specification

## Purpose

Application chrome: offline PWA, i18n, and static hosting constraints.

## Requirements

### Requirement: Static offline app

The system SHALL run entirely in the browser without a backend API.

### Requirement: PWA

The system SHALL register a service worker (vite-plugin-pwa) for offline shell caching; OR-Tools WASM SHALL be cached on demand and MUST NOT be required in the precache manifest.

### Requirement: Cross-origin isolation

Dev and production hosts SHALL send COOP/COEP headers when possible. The app SHALL ship `coi-serviceworker` as a fallback for hosts without custom headers.

### Requirement: Internationalization

The system SHALL default UI language to Ukrainian and SHALL support English switching.

#### Scenario: Language toggle

- GIVEN the UI in Ukrainian
- WHEN the user selects English
- THEN navigation labels render in English

### Requirement: Navigation

The system SHALL provide navigation among Data, Constraints, Timetable, Import/Export, and Solve areas.
