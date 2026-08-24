import Dexie, { type Table } from 'dexie';
import type { Project } from '@/domain/types';

export interface ProjectRecord {
  id: string;
  name: string;
  updatedAt: string;
  data: Project;
}

export class ScheduleSolverDB extends Dexie {
  projects!: Table<ProjectRecord, string>;

  constructor() {
    super('ScheduleSolverDB');
    this.version(1).stores({
      projects: 'id, name, updatedAt',
    });
  }
}

export const db = new ScheduleSolverDB();
