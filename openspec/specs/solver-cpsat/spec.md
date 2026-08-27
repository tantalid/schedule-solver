# solver-cpsat Specification

## Purpose

Generate timetables with OR-Tools CP-SAT running in the browser.

## Requirements

### Requirement: Lazy load WASM

The system SHALL load `or-tools-wasm/cp-sat` only when the user starts a solve and SHALL show a loading state during first download.

### Requirement: Web Worker execution

The system SHALL run CP-SAT in a Web Worker so the UI thread remains responsive.

### Requirement: Encoding

The system SHALL encode activities as boolean start variables with ExactlyOne, and resource conflicts (teachers, students sets, rooms) as AtMostOne over covering starts. The system SHALL also encode per-slot occupancy for teachers and students sets from those same covering-start buckets (exact `teacherIds` / `studentSetIds` on the activity), enforce hard max-hours-daily as a per-day occupancy sum, and enforce hard student daily gaps and teacher weekly gaps from occupancy on countable hours (excluding breaks and that resource’s not-available hours). Occupancy SHALL NOT invent parent-set covering starts that conflict encoding does not use.

#### Scenario: Occupancy follows duration

- **GIVEN** an activity of duration 2 that starts at hour 3
- **WHEN** occupancy is built
- **THEN** that resource is occupied in hours 3 and 4 of that day

#### Scenario: Occupancy keys match conflict buckets

- **GIVEN** an activity lists student set `g1a` only
- **WHEN** occupancy groups are built
- **THEN** covering starts appear under `students:g1a` and not under a parent year id unless that year id is also listed on the activity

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

### Requirement: Hard hours and gaps apply in feasibility-first

When `preferFeasibleFirst` is true (Generate and the solver client default), the system SHALL still add hard (`weight >= 100`) `teacherMaxHoursDaily`, `studentsMaxHoursDaily`, `studentsMaxGapsPerDay`, and `teacherMaxGapsPerWeek` constraints to the CP-SAT model. The system SHALL omit the soft (weight `< 100`) forms of those constraints from the feasibility-first model. The system SHALL NOT substitute a late-hour heuristic for these types. Locks and hard preferred starting times SHALL keep restricting start domains as they do today.

#### Scenario: Generate respects hard zero windows

- **GIVEN** a project with hard `studentsMaxGapsPerDay` of `0` for class `5-A` and no pins that force a window
- **WHEN** Generate runs with the default feasibility-first option
- **THEN** the returned timetable has 0 gaps for `5-A` on every day

#### Scenario: Locked window is infeasible

- **GIVEN** hard `studentsMaxGapsPerDay` of `0` for class `5-A` and locks (or hard preferred starting times) that force a mid-day empty countable hour between two pinned lessons
- **WHEN** Generate runs
- **THEN** the result is `INFEASIBLE` (or otherwise not `ok`) and the previous timetable is not replaced with a violating assignment

### Requirement: Soft hours and gaps use slack

When soft optimization is enabled (`preferFeasibleFirst` false), the system SHALL encode weight `< 100` max-hours and gap constraints as slack on the same occupancy sums, minimized in the objective (higher FET weight → higher penalty per unit of excess). Hard copies SHALL remain hard.

#### Scenario: Soft gap excess is optimized

- **GIVEN** `studentsMaxGapsPerDay` with `maxGaps` `0` and weight `95` and no hard constraint forbidding windows
- **WHEN** solving with soft optimization enabled
- **THEN** the solver remains feasible if windows exist and prefers solutions with fewer gaps

### Requirement: Encode counts in solve log

The system SHALL write how many max-hours and gap constraint instances were added to the model (hard vs skipped-soft) into the solve log stream.

#### Scenario: Journal shows encoded constraints

- **GIVEN** five hard `studentsMaxGapsPerDay` rows
- **WHEN** the user generates
- **THEN** the journal includes a line indicating those gap constraints were encoded
