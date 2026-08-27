# Spike 3 — CP-SAT timetable encoding

Date: 2026-08-24  
Script (removed): formerly `spikes/encoding/encode-and-solve.mjs`

## Encoding

- Boolean `start[a][t]` for each activity and feasible start slot
- `addExactlyOne` over starts of each activity
- For each (teacher|group, slot): `addAtMostOne` over starts that cover the slot (duration-aware)
- Soft objective: minimize count of late starts (hour ≥ 5) — optional
- Rooms deferred to product code (same AtMostOne pattern)

## Results (Node, `numWorkers: 1`)

| Size | Activities | Soft obj | Solve | Status |
| --- | ---: | --- | ---: | --- |
| smoke | 40 | no | ~0.6 s | OPTIMAL |
| medium | 200 | yes | ~30 s | FEASIBLE |
| full | 600 | yes | 120 s | UNKNOWN |
| full | 600 | **no** | **~3.6 s** | **OPTIMAL** |

Dense synthetic full instance is hard when optimizing soft penalties; **feasibility-first** finds a complete assignment quickly.

## Product implications

1. Encoding is viable for school-sized problems on CP-SAT WASM/Node.
2. Default solve mode: **feasibility first** (hard constraints only); optional second pass for soft weights.
3. Target capacity for MVP messaging: **~25 groups / ~60 teachers / ~800 activities** with progress UI + cancel.
4. Always show solve progress / allow cancel (`AbortSignal`, `maxTimeInSeconds`).
5. Room assignment can be joint or a second phase if it slows search.

## Decision

Proceed with this encoding in `solver-cpsat` capability.
