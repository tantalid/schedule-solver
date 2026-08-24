import { projectSchema } from '@/domain/schema';
import type { Project } from '@/domain/types';

export const PROJECT_FILE_EXTENSION = '.stt.json';

export function serializeProject(project: Project): string {
  const parsed = projectSchema.parse(project);
  return `${JSON.stringify(parsed, null, 2)}\n`;
}

export function parseProjectFile(text: string): Project {
  let raw: unknown;
  try {
    raw = JSON.parse(text) as unknown;
  } catch {
    throw new Error('Invalid project file: not valid JSON');
  }
  return projectSchema.parse(raw);
}

export function downloadProjectFile(project: Project, filename?: string): void {
  const blob = new Blob([serializeProject(project)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download =
    filename ??
    `${sanitizeFilename(project.meta.name)}${PROJECT_FILE_EXTENSION}`;
  a.click();
  URL.revokeObjectURL(url);
}

export async function uploadProjectFile(file: File): Promise<Project> {
  const text = await file.text();
  return parseProjectFile(text);
}

function sanitizeFilename(name: string): string {
  return name.replace(/[<>:"/\\|?*]+/g, '_').trim() || 'project';
}
