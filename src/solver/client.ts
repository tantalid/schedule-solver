import { encodeProject } from './encode';
import type { Project } from '@/domain/types';
import type {
  SolveOptions,
  SolveResult,
  SolverProgressEvent,
  WorkerInMessage,
  WorkerOutMessage,
} from './types';

export interface SolveHandle {
  promise: Promise<SolveResult>;
  cancel: () => void;
}

let requestSeq = 1;

export function solveTimetable(
  project: Project,
  options: SolveOptions = {},
  onProgress?: (event: SolverProgressEvent) => void,
): SolveHandle {
  const requestId = requestSeq++;
  const preferFeasibleFirst = options.preferFeasibleFirst ?? true;
  const plan = encodeProject(project, { preferFeasibleFirst });

  for (const w of plan.warnings) {
    onProgress?.({ type: 'log', message: w });
  }

  if (plan.exactlyOneGroups.length === 0) {
    const result: SolveResult = {
      ok: false,
      status: 'INFEASIBLE',
      assignments: [],
      message: 'No active activities to schedule',
    };
    return {
      promise: Promise.resolve(result),
      cancel: () => undefined,
    };
  }

  const worker = new Worker(new URL('./worker.ts', import.meta.url), {
    type: 'module',
  });

  let settled = false;
  let resolveFn: (r: SolveResult) => void = () => undefined;

  const promise = new Promise<SolveResult>((resolve) => {
    resolveFn = resolve;
  });

  const finish = (result: SolveResult) => {
    if (settled) return;
    settled = true;
    onProgress?.({ type: 'result', result });
    resolveFn(result);
    worker.terminate();
  };

  worker.onmessage = (event: MessageEvent<WorkerOutMessage>) => {
    const msg = event.data;
    if (msg.requestId !== requestId) return;
    if (msg.type === 'log') {
      onProgress?.({ type: 'log', message: msg.message });
    } else if (msg.type === 'progress') {
      onProgress?.({ type: 'progress', message: msg.message });
    } else if (msg.type === 'result') {
      finish(msg.result);
    } else if (msg.type === 'error') {
      finish({
        ok: false,
        status: 'ERROR',
        assignments: [],
        message: msg.message,
      });
      onProgress?.({ type: 'error', message: msg.message });
    }
  };

  worker.onerror = (err) => {
    finish({
      ok: false,
      status: 'ERROR',
      assignments: [],
      message: err.message || 'Worker error',
    });
  };

  const payload: WorkerInMessage = {
    type: 'solve',
    requestId,
    plan,
    options: { ...options, preferFeasibleFirst },
  };
  worker.postMessage(payload);

  return {
    promise,
    cancel: () => {
      worker.postMessage({ type: 'abort', requestId } satisfies WorkerInMessage);
      finish({
        ok: false,
        status: 'ABORTED',
        assignments: [],
        message: 'Cancelled by user',
      });
    },
  };
}
