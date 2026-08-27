## MODIFIED Requirements

### Requirement: Conflict highlights

When manual edits create overlaps, the system SHALL mark conflicting cells and SHALL show a persistent conflict summary (banner and list), not only an error toast. Marks SHALL remain until those conflicts are gone.

#### Scenario: Two lessons overlap after drop

- **GIVEN** a drop causes two activities to share a teacher in the same hour
- **WHEN** the timetable is shown
- **THEN** both cells are highlighted and the summary count is at least 1

## ADDED Requirements

### Requirement: Local timetable conflict report

After each manual placement, move, swap, or clear, the system SHALL recompute a local conflict report without running CP-SAT. The report SHALL include at least: teacher overlap, students-set overlap (exact `studentSetIds` on activities), room overlap, span covering a global break, and span covering a not-available slot for a listed teacher, students set, or assigned room. Soft constraint types (weight `< 100`) SHALL NOT appear as blocking errors in this report. Hard (`weight >= 100`) max-hours-daily and gap constraints SHALL be included when occupancy can be checked locally.

#### Scenario: Empty day after move is not a teacher overlap

- **GIVEN** a teacher had two lessons and one is moved to a free slot with no resource overlap
- **WHEN** the report is computed
- **THEN** that pair is not listed as an overlap

### Requirement: Conflict list and repair actions

The Timetable tab SHALL show the number of local conflicts and a list of human-readable items (uk default, en available). Choosing an item SHALL focus at least one involved cell. The system SHALL offer undo of the last successful move/swap/place and restore of the last conflict-free timetable snapshot from this session. Generate SHALL remain available while conflicts exist.

#### Scenario: Undo last drop

- **GIVEN** the user moved A from Monday/2 to Tuesday/1 creating a conflict
- **WHEN** the user activates Undo
- **THEN** A is back at Monday/2

#### Scenario: Restore last valid

- **GIVEN** a conflict-free timetable was shown, then several moves created conflicts
- **WHEN** the user activates Restore last valid
- **THEN** the timetable matches that snapshot and the conflict count is 0

#### Scenario: Generate still offered

- **GIVEN** the timetable has local conflicts
- **WHEN** the Timetable tab is shown
- **THEN** Generate is enabled (locks still apply as today)
