import type { Project } from '@/domain/types';
import { db, type ProjectRecord } from './db';

export const CURRENT_PROJECT_ID = 'current';

export async function listProjects(): Promise<ProjectRecord[]> {
  return db.projects.orderBy('updatedAt').reverse().toArray();
}

export async function getProject(id: string): Promise<Project | null> {
  const row = await db.projects.get(id);
  return row?.data ?? null;
}

export async function getCurrentProject(): Promise<Project | null> {
  return getProject(CURRENT_PROJECT_ID);
}

export async function saveProject(
  project: Project,
  id: string = CURRENT_PROJECT_ID,
): Promise<void> {
  const updatedAt = new Date().toISOString();
  const data: Project = {
    ...project,
    meta: { ...project.meta, updatedAt },
  };
  await db.projects.put({
    id,
    name: data.meta.name,
    updatedAt,
    data,
  });
}

export async function deleteProject(id: string): Promise<void> {
  await db.projects.delete(id);
}

export async function hasAnyProjects(): Promise<boolean> {
  const count = await db.projects.count();
  return count > 0;
}
