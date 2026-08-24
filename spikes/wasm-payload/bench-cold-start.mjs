/**
 * Spike: measure or-tools-wasm CP-SAT cold start and solve on Node.
 * Browser threading (SharedArrayBuffer) requires COOP/COEP; Node does not.
 */
import { performance } from 'node:perf_hooks';
import { CpModel, CpSolver, CpSat } from 'or-tools-wasm/cp-sat';

function formatMs(ms) {
  return `${ms.toFixed(1)} ms`;
}

async function main() {
  const report = {
    package: 'or-tools-wasm@0.9.1',
    environment: 'node',
    crossOriginIsolated: typeof crossOriginIsolated !== 'undefined' ? crossOriginIsolated : 'n/a (node)',
    steps: {},
  };

  const t0 = performance.now();
  await CpSat.loadModule();
  report.steps.loadModuleMs = performance.now() - t0;

  const t1 = performance.now();
  const model = new CpModel();
  const x = model.newIntVar(0, 10, 'x');
  const y = model.newIntVar(0, 10, 'y');
  model.addLinearConstraint(x.plus(y), 5, 15);
  model.maximize(x.times(3).plus(y.times(2)));

  const solver = new CpSolver();
  const status = await solver.solve(model, { numWorkers: 1, maxTimeInSeconds: 5 });
  report.steps.firstSolveMs = performance.now() - t1;
  report.firstSolve = {
    status: solver.statusName(status),
    x: solver.value(x),
    y: solver.value(y),
    objective: solver.objectiveValue(),
  };

  const t2 = performance.now();
  const status2 = await solver.solve(model, { numWorkers: 1, maxTimeInSeconds: 5 });
  report.steps.warmSolveMs = performance.now() - t2;
  report.warmSolveStatus = solver.statusName(status2);

  // Multi-worker attempt (may differ on Node vs browser without COI)
  const t3 = performance.now();
  try {
    const status3 = await solver.solve(model, { numWorkers: 4, maxTimeInSeconds: 5 });
    report.steps.multiWorkerSolveMs = performance.now() - t3;
    report.multiWorker = { status: solver.statusName(status3), ok: true };
  } catch (err) {
    report.steps.multiWorkerSolveMs = performance.now() - t3;
    report.multiWorker = { ok: false, error: String(err) };
  }

  report.payloadEstimate = {
    cpSatWasmThreadedMb: 7.1,
    cpSatWasmAsyncifyMb: 11.41,
    cpSatJsGlueMb: 0.25,
    note: 'Browser loads only cp-sat entry + one runtime wasm when importing or-tools-wasm/cp-sat',
  };

  report.recommendations = {
    lazyLoad: true,
    reason:
      'Even at ~7–12 MB, first download should be deferred until user starts a solve; Cache API for repeat visits.',
    defaultNumWorkers: 1,
    coiServiceWorker:
      'Required on hosts without COOP/COEP (e.g. GitHub Pages) if SharedArrayBuffer / multi-thread is desired.',
  };

  console.log(JSON.stringify(report, null, 2));
  console.log('\nSummary:');
  console.log('  loadModule:', formatMs(report.steps.loadModuleMs));
  console.log('  firstSolve:', formatMs(report.steps.firstSolveMs));
  console.log('  warmSolve:', formatMs(report.steps.warmSolveMs));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
