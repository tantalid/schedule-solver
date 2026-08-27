## MODIFIED Requirements

### Requirement: Manual placement

The system SHALL allow placing an unassigned or selected activity into an empty cell (click or drop). The system SHALL allow moving an already placed activity by dragging its card onto another cell. Basic conflicts (teacher/students/room overlap and other local violations) SHALL be detected after the edit; they SHALL NOT by themselves roll back the placement except where a later requirement refuses the drop (locked target, duration does not fit the remaining hours of that day).

#### Scenario: Click still places into empty cell

- **GIVEN** an activity is selected and a cell is empty
- **WHEN** the user clicks that cell
- **THEN** the activity is assigned to that day and hour

## ADDED Requirements

### Requirement: Drag-and-drop move and swap

The system SHALL let the user drag a placed lesson card onto a grid cell. Dropping on an empty cell SHALL move that assignment’s start to the cell’s day and hour (and, in room view, MAY update `roomId` to the viewed room). Dropping on another unlocked lesson SHALL swap the two assignments’ starts when both durations fit the target days. A drop that would start an activity so that `hourIndex + duration` exceeds the day’s hours SHALL be refused with a message. Locked lessons SHALL NOT start a drag. Dropping onto a locked lesson SHALL be refused and SHALL leave both assignments unchanged.

#### Scenario: Move to empty cell

- **GIVEN** activity A is placed Monday hour 2 and is unlocked
- **WHEN** the user drags A onto Tuesday hour 1 (empty)
- **THEN** A’s assignment is Monday→Tuesday hour 1 and the previous cell is empty

#### Scenario: Swap two lessons

- **GIVEN** unlocked activities A and B occupy different cells and both durations fit the opposite day
- **WHEN** the user drops A onto B’s cell
- **THEN** A and B have exchanged start day/hour (rooms unchanged unless the drop is a room-view retarget)

#### Scenario: Locked lesson cannot be dragged

- **GIVEN** activity A is locked
- **WHEN** the user tries to drag A
- **THEN** A stays in its cell

#### Scenario: Drop on locked occupant refused

- **GIVEN** activity B is locked in a cell
- **WHEN** the user drops unlocked activity A onto B’s cell
- **THEN** both assignments are unchanged and the user is told the target is locked

#### Scenario: Duration does not fit

- **GIVEN** activity A has duration 2 and the day has 4 hours
- **WHEN** the user drops A onto hour index 3 (last hour)
- **THEN** the drop is refused and A is not moved
