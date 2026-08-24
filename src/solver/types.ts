import type { Assignment } from '@/domain/types';

export interface SolveOptions {
  maxTimeInSeconds?: number;
  /** Prefer feasibility-only model (skip soft objective). */
  preferFeasibleFirst?: boolean;
  numWorkers?: number;
}

export type SolveStatus =
  | 'OPTIMAL'
  | 'FEASIBLE'
  | 'INFEASIBLE'
  | 'MODEL_INVALID'
  | 'UNKNOWN'
  | 'ABORTED'
  | 'ERROR';

export interface SolveResult {
  ok: boolean;
  status: SolveStatus;
  assignments: Assignment[];
  message?: string;
  wallTimeSeconds?: number;
}

export type SolverProgressEvent =
  | { type: 'log'; message: string }
  | { type: 'progress'; message: string }
  | { type: 'result'; result: SolveResult }
  | { type: 'error'; message: string };

export type WorkerInMessage =
  | {
      type: 'solve';
      requestId: number;
      plan: import('./encode').EncodingPlan;
      options: SolveOptions;
    }
  | { type: 'abort'; requestId: number };

export type WorkerOutMessage =
  | { type: 'log'; requestId: number; message: string }
  | { type: 'progress'; requestId: number; message: string }
  | { type: 'result'; requestId: number; result: SolveResult }
  | { type: 'error'; requestId: number; message: string };
