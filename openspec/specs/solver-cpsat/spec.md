# solver-cpsat Specification

## Purpose

Generate timetables with OR-Tools CP-SAT running in the browser.

## Requirements

### Requirement: Lazy load WASM

The system SHALL load `or-tools-wasm/cp-sat` only when the user starts a solve and SHALL show a loading state during first download.

### Requirement: Web Worker execution

The system SHALL run CP-SAT in a Web Worker so the UI thread remains responsive.

### Requirement: Encoding

The system SHALL encode activities as boolean start variables with ExactlyOne, and resource conflicts (teachers, students sets, rooms) as AtMostOne over covering starts.

### Requirement: Feasibility first

The system SHALL default to feasibility-first search (hard constraints) and MAY optionally optimize soft penalties in a subsequent pass.

### Requirement: Progress and cancel

The system SHALL stream solver logs/progress to the UI and SHALL allow cancelling an in-flight solve.

#### Scenario: Cancel

- GIVEN a running solve
- WHEN the user clicks Cancel
- THEN the worker stops and no partial assignment is applied unless a feasible solution was already reported

### Requirement: Time limit

The system SHALL accept a maximum solve time in seconds and SHALL return the best feasible solution found or a clear failure status (`INFEASIBLE`, `UNKNOWN`, error).

### Requirement: Worker count

The system SHALL default `numWorkers` to `1` and MAY increase workers only when `crossOriginIsolated` is true.
