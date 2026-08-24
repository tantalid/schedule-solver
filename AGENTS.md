# AGENTS.md — Schedule Solver

## Project

Browser-only (static / PWA) school timetable app replacing FET Timetabling for core workflows. Solver: Google OR-Tools **CP-SAT** via `or-tools-wasm` in a Web Worker. No backend.

## Spec-driven workflow (OpenSpec)

1. Explore if unclear: `/opsx-explore`
2. Propose a change: `/opsx-propose <name>`
3. Implement: `/opsx-apply`
4. Archive when done: `/opsx-archive`

Specs live in `openspec/specs/<domain>/spec.md`. Changes in `openspec/changes/<name>/`.

## Conventions

- Code, comments, OpenSpec artifacts: **English**
- UI default locale: **Ukrainian** (`uk`), also `en`
- Chat with the human may be Ukrainian; file edits stay English
- Import only `or-tools-wasm/cp-sat` (never the root barrel)
- Lazy-load the solver on first solve; default `numWorkers: 1` unless `crossOriginIsolated`
- Project file format: `.stt.json`, Zod-validated, `schemaVersion`
- FET import: supported core constraints only; always report unsupported tags in diagnostics

## Core MVP constraints

See `docs/fet-format.md` and `openspec/specs/constraints-core/spec.md`.

## Spikes

Research notes in `docs/spikes/`. Do not ship `spikes/*/node_modules` or `spikes/fet-format/tmp`.

## Commands

```bash
npm run dev
npm test
npm run build
npm run preview
```
