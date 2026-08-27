# Spike 1 — or-tools-wasm CP-SAT payload & cold start

Date: 2026-08-24  
Package: `or-tools-wasm@0.9.1`  
Environment measured: Node.js 24 (browser payload sizes from package files)

## Payload sizes (browser CP-SAT only)

| Artifact | Size |
| --- | --- |
| `cp_sat_runtime.wasm` (threaded / SharedArrayBuffer) | **7.10 MB** |
| `cp_sat_runtime_asyncify.wasm` (fallback) | **11.41 MB** |
| `cp-sat.js` glue | ~0.25 MB |
| Full npm package unpacked | ~332 MB (all solvers × node/browser; not shipped to client if tree-shaken via `or-tools-wasm/cp-sat`) |

**Conclusion:** browser CP-SAT chunk is **well under the 50 MB threshold**. Lazy-load is still recommended for UX (first solve downloads ~7–12 MB), not because of hard size limits.

## Cold start (Node)

Script (removed): formerly `spikes/wasm-payload/bench-cold-start.mjs`

| Step | Time |
| --- | --- |
| `CpSat.loadModule()` | ~74 ms |
| First trivial solve | ~273 ms |
| Warm solve | ~1.3 ms |
| Multi-worker (`numWorkers: 4`) on Node | works (~23 ms) |

## Cross-origin isolation / threads

- Browser builds that use WASM threads need:
  - `Cross-Origin-Opener-Policy: same-origin`
  - `Cross-Origin-Embedder-Policy: require-corp`
- Without COOP/COEP, `SharedArrayBuffer` is unavailable → use asyncify runtime and/or `numWorkers: 1`.
- Hosts without custom headers (e.g. GitHub Pages): ship [`coi-serviceworker`](https://github.com/gzuidhof/coi-serviceworker). Prefer Cloudflare Pages / Netlify `_headers` when possible.

## Packaging note

`runtime_loader.js` embeds `new URL(..., import.meta.url)` for **all** solvers. Vite therefore emits every `.wasm` unless filtered. The app uses a Vite `generateBundle` plugin (`ortools-cpsat-only`) to drop non–CP-SAT assets from `dist/`.

**Dev server:** always set `optimizeDeps.exclude: ['or-tools-wasm']` (and `include: ['protobufjs']`). If Vite prebundles the package, runtime URLs break as `/node_modules/.vite/wasm/cp_sat_runtime.js` (404). After changing this, delete `node_modules/.vite` and restart `npm run dev`.

## Recommendations for the app

1. **Import only** `or-tools-wasm/cp-sat` (never the root barrel).
2. **Lazy-load** the solver module on first “Generate timetable” click; show “Loading solver engine…” UI.
3. **Cache** wasm via Vite build hashing + Cache API / service worker.
4. **Default `numWorkers: 1`**; bump when `crossOriginIsolated === true`.
5. Run solves in a **dedicated Web Worker** (`CpSat.setExecutor({ type: 'worker' })` or app-owned worker) so the UI stays responsive.
6. Support **AbortSignal** for cancel.
7. Keep the **ortools-cpsat-only** Vite plugin so deploy artifacts stay ~7–12 MB wasm, not 100+ MB.

## Decision

Proceed with browser-only CP-SAT. No Python backend required for MVP.
