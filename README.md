# Schedule Solver

Browser-based school timetable generator (FET Timetabling alternative) using Google OR-Tools **CP-SAT** via `or-tools-wasm`. Offline-first static PWA — no backend.

## Quick start

```bash
npm install
npm run dev
```

Open the URL Vite prints. First solve downloads the CP-SAT WASM engine (~7–12 MB).

```bash
npm test
npm run build
npm run preview
```

## Spec-driven development

This repo uses [OpenSpec](https://openspec.dev/). Specs: `openspec/specs/`. Cursor commands: `/opsx-propose`, `/opsx-apply`, `/opsx-archive`.

See [AGENTS.md](AGENTS.md) and [docs/fet-format.md](docs/fet-format.md).

## Deploy

Static hosting with COOP/COEP headers (Cloudflare Pages / Netlify via `public/_headers`). For GitHub Pages, `public/coi-serviceworker.js` enables cross-origin isolation.

## Spikes

Technical research: `docs/spikes/`.
