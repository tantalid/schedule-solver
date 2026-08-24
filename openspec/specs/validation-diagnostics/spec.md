# validation-diagnostics Specification

## Purpose

Surface data and import/solve problems clearly to the user.

## Requirements

### Requirement: Import diagnostics

The system SHALL present structured diagnostics after FET or tabular import (warnings, unsupported constraints, row errors).

### Requirement: Pre-solve validation

The system SHALL validate that active activities have feasible start candidates (duration fits day, not fully blocked by unavailable times) before solving and SHALL list offenders.

### Requirement: Solve failure messages

On `INFEASIBLE` or timeout without a solution, the system SHALL show a human-readable status and last solver log lines.

### Requirement: Conflict highlights

When manual edits create overlaps, the system SHALL mark conflicting cells or show an error toast.
