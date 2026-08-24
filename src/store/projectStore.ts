import { create } from 'zustand';
import { createEmptyProject } from '@/domain/schema';
import { createSampleProject } from '@/domain/sampleProject';
import type { Assignment, Lock, Project } from '@/domain/types';
import {
  getCurrentProject,
  hasAnyProjects,
  saveProject,
} from '@/storage/repo';
import {
  downloadProjectFile,
  parseProjectFile,
  uploadProjectFile,
} from '@/storage/projectFile';

export interface DiagnosticMessage {
  level: 'info' | 'warning' | 'error';
  message: string;
}

interface ProjectState {
  project: Project | null;
  ready: boolean;
  diagnostics: DiagnosticMessage[];
  selectedActivityId: string | null;
  init: () => Promise<void>;
  newProject: (name?: string) => Promise<void>;
  loadSample: () => Promise<void>;
  setProject: (project: Project) => void;
  save: () => Promise<void>;
  downloadFile: () => void;
  openFile: (file: File) => Promise<void>;
  openJsonText: (text: string) => void;
  setTimetable: (assignments: Assignment[]) => void;
  placeActivity: (
    activityId: string,
    dayIndex: number,
    hourIndex: number,
    roomId?: string,
  ) => void;
  clearSlot: (activityId: string) => void;
  lockSlot: (activityId: string, permanent?: boolean) => void;
  unlockSlot: (activityId: string) => void;
  setSelectedActivityId: (id: string | null) => void;
  addDiagnostics: (messages: DiagnosticMessage[]) => void;
  clearDiagnostics: () => void;
  updateProject: (updater: (project: Project) => Project) => void;
}

function touch(project: Project): Project {
  return {
    ...project,
    meta: { ...project.meta, updatedAt: new Date().toISOString() },
  };
}

export const useProjectStore = create<ProjectState>((set, get) => ({
  project: null,
  ready: false,
  diagnostics: [],
  selectedActivityId: null,

  init: async () => {
    const existing = await getCurrentProject();
    if (existing) {
      set({ project: existing, ready: true });
      return;
    }
    const any = await hasAnyProjects();
    if (!any) {
      const sample = createSampleProject();
      await saveProject(sample);
      set({ project: sample, ready: true });
      return;
    }
    set({ project: createEmptyProject(), ready: true });
  },

  newProject: async (name = 'Untitled') => {
    const project = createEmptyProject(name);
    await saveProject(project);
    set({ project, diagnostics: [], selectedActivityId: null });
  },

  loadSample: async () => {
    const project = createSampleProject();
    await saveProject(project);
    set({ project, diagnostics: [], selectedActivityId: null });
  },

  setProject: (project) => set({ project: touch(project) }),

  save: async () => {
    const { project } = get();
    if (!project) return;
    const next = touch(project);
    await saveProject(next);
    set({ project: next });
  },

  downloadFile: () => {
    const { project } = get();
    if (!project) return;
    downloadProjectFile(project);
  },

  openFile: async (file) => {
    const project = await uploadProjectFile(file);
    await saveProject(project);
    set({
      project,
      diagnostics: [
        { level: 'info', message: `Opened ${file.name}` },
      ],
      selectedActivityId: null,
    });
  },

  openJsonText: (text) => {
    const project = parseProjectFile(text);
    set({ project: touch(project), selectedActivityId: null });
  },

  setTimetable: (assignments) => {
    const { project } = get();
    if (!project) return;
    set({
      project: touch({ ...project, timetable: assignments }),
    });
  },

  placeActivity: (activityId, dayIndex, hourIndex, roomId) => {
    const { project } = get();
    if (!project) return;
    const without = project.timetable.filter((a) => a.activityId !== activityId);
    const assignment: Assignment = { activityId, dayIndex, hourIndex, roomId };
    set({
      project: touch({ ...project, timetable: [...without, assignment] }),
    });
  },

  clearSlot: (activityId) => {
    const { project } = get();
    if (!project) return;
    set({
      project: touch({
        ...project,
        timetable: project.timetable.filter((a) => a.activityId !== activityId),
        locks: project.locks.filter((l) => l.activityId !== activityId),
      }),
    });
  },

  lockSlot: (activityId, permanent = false) => {
    const { project } = get();
    if (!project) return;
    const assignment = project.timetable.find((a) => a.activityId === activityId);
    if (!assignment) return;
    const lock: Lock = {
      activityId,
      dayIndex: assignment.dayIndex,
      hourIndex: assignment.hourIndex,
      roomId: assignment.roomId,
      permanent,
    };
    const locks = [
      ...project.locks.filter((l) => l.activityId !== activityId),
      lock,
    ];
    set({ project: touch({ ...project, locks }) });
  },

  unlockSlot: (activityId) => {
    const { project } = get();
    if (!project) return;
    set({
      project: touch({
        ...project,
        locks: project.locks.filter((l) => l.activityId !== activityId),
      }),
    });
  },

  setSelectedActivityId: (id) => set({ selectedActivityId: id }),

  addDiagnostics: (messages) =>
    set((s) => ({ diagnostics: [...s.diagnostics, ...messages] })),

  clearDiagnostics: () => set({ diagnostics: [] }),

  updateProject: (updater) => {
    const { project } = get();
    if (!project) return;
    set({ project: touch(updater(project)) });
  },
}));
