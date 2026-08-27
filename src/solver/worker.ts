/// <reference lib="webworker" />
import type { Assignment } from '@/domain/types';
import { applyHoursAndGaps } from './applyHoursGaps';
import type { EncodingPlan } from './encode';
import type { SolveOptions, SolveResult, WorkerInMessage, WorkerOutMessage } from './types';

declare const self: DedicatedWorkerGlobalScope;

let abortedRequestId: number | null = null;

function post(msg: WorkerOutMessage): void {
  self.postMessage(msg);
}

async function solvePlan(
  requestId: number,
  plan: EncodingPlan,
  options: SolveOptions,
): Promise<SolveResult> {
  post({ type: 'progress', requestId, message: 'Loading CP-SAT WASM…' });
  const { CpModel, CpSolver } = await import('or-tools-wasm/cp-sat');

  if (abortedRequestId === requestId) {
    return { ok: false, status: 'ABORTED', assignments: [], message: 'Aborted' };
  }

  post({
    type: 'progress',
    requestId,
    message: `Building model (${plan.starts.length} start vars)…`,
  });

  const model = new CpModel();
  const varByKey = new Map<string, import('or-tools-wasm/cp-sat').BoolVar>();

  for (const start of plan.starts) {
    varByKey.set(start.key, model.newBoolVar(start.key));
  }

  for (const group of plan.exactlyOneGroups) {
    const lits = group
      .map((k) => varByKey.get(k))
      .filter((v): v is NonNullable<typeof v> => v != null);
    if (lits.length === 1) {
      model.addBoolAnd([lits[0]!]);
    } else if (lits.length > 1) {
      model.addExactlyOne(lits);
    }
  }

  for (const group of plan.atMostOneGroups) {
    const lits = group
      .map((k) => varByKey.get(k))
      .filter((v): v is NonNullable<typeof v> => v != null);
    if (lits.length > 1) model.addAtMostOne(lits);
  }

  const hoursGapsObj = applyHoursAndGaps(model, varByKey, plan);

  const penaltyTerms =
    !options.preferFeasibleFirst && plan.softPenalties.length > 0
      ? plan.softPenalties
          .map((p) => {
            const v = varByKey.get(p.startKey);
            return v ? { v, w: Math.max(1, Math.round(p.weight)) } : null;
          })
          .filter((x): x is { v: NonNullable<typeof x>['v']; w: number } => x != null)
      : [];

  let objective = hoursGapsObj;
  for (const term of penaltyTerms) {
    const piece = term.v.times(term.w);
    objective = objective ? objective.plus(piece) : piece;
  }
  if (objective) model.minimize(objective);

  if (abortedRequestId === requestId) {
    return { ok: false, status: 'ABORTED', assignments: [], message: 'Aborted' };
  }

  const solver = new CpSolver();
  solver.log_callback = (message: string) => {
    post({ type: 'log', requestId, message });
  };

  post({ type: 'progress', requestId, message: 'Solving…' });

  const status = await solver.solve(model, {
    numWorkers: options.numWorkers ?? 1,
    maxTimeInSeconds: options.maxTimeInSeconds ?? 30,
    logSearchProgress: true,
  });

  if (abortedRequestId === requestId) {
    return { ok: false, status: 'ABORTED', assignments: [], message: 'Aborted' };
  }

  const statusName = solver.statusName(status) as SolveResult['status'];
  const ok = statusName === 'OPTIMAL' || statusName === 'FEASIBLE';
  const assignments: Assignment[] = [];

  if (ok) {
    for (const start of plan.starts) {
      const lit = varByKey.get(start.key);
      if (!lit) continue;
      if (solver.value(lit) === 1) {
        assignments.push({
          activityId: start.activityId,
          dayIndex: start.dayIndex,
          hourIndex: start.hourIndex,
          roomId: start.roomId,
        });
      }
    }
  }

  return {
    ok,
    status: statusName || 'UNKNOWN',
    assignments,
    message: ok
      ? `Solved: ${statusName}, ${assignments.length} assignments`
      : `No solution: ${statusName}`,
    wallTimeSeconds: solver.wallTime,
  };
}

self.onmessage = (event: MessageEvent<WorkerInMessage>) => {
  const data = event.data;
  if (data.type === 'abort') {
    abortedRequestId = data.requestId;
    post({
      type: 'log',
      requestId: data.requestId,
      message: 'Abort requested…',
    });
    return;
  }

  if (data.type === 'solve') {
    const { requestId, plan, options } = data;
    abortedRequestId = null;
    void solvePlan(requestId, plan, options)
      .then((result) => {
        if (abortedRequestId === requestId) {
          post({
            type: 'result',
            requestId,
            result: {
              ok: false,
              status: 'ABORTED',
              assignments: [],
              message: 'Aborted',
            },
          });
          return;
        }
        post({ type: 'result', requestId, result });
      })
      .catch((err: unknown) => {
        const message = err instanceof Error ? err.message : String(err);
        post({ type: 'error', requestId, message });
      });
  }
};
