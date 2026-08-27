import { create } from 'zustand';
import { createEmptyProject } from '@/domain/schema';
import { createSampleProject } from '@/domain/sampleProject';
import {
  cloneTimetable,
  collectTimetableConflicts,
} from '@/domain/timetableConflicts';
import {
  applyTimetableDrop,
  type DropFailReason,
} from '@/domain/timetableMove';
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
  undoStack: Assignment[][];
  lastValidTimetable: Assignment[] | null;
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
  dropLesson: (
    activityId: string,
    dayIndex: number,
    hourIndex: number,
    roomId?: string,
  ) => 'ok' | DropFailReason;
  undoTimetable: () => boolean;
  restoreLastValid: () => boolean;
  clearSlot: (activityId: string) => void;
  lockSlot: (activityId: string, permanent?: boolean) => void;
  unlockSlot: (activityId: string) => void;
  setSelectedActivityId: (id: string | null) => void;
  addDiagnostics: (messages: DiagnosticMessage[]) => void;
  clearDiagnostics: () => void;
  updateProject: (updater: (project: Project) => Project) => void;
}

const UNDO_CAP = 20;

function touch(project: Project): Project {
  return {
    ...project,
    meta: { ...project.meta, updatedAt: new Date().toISOString() },
  };
}

function withValidity(
  project: Project,
  lastValidTimetable: Assignment[] | null,
): { project: Project; lastValidTimetable: Assignment[] | null } {
  const next = touch(project);
  const clean = collectTimetableConflicts(next).length === 0;
  return {
    project: next,
    lastValidTimetable: clean
      ? cloneTimetable(next.timetable)
      : lastValidTimetable,
  };
}

export const useProjectStore = create<ProjectState>((set, get) => ({
  project: null,
  ready: false,
  diagnostics: [],
  selectedActivityId: null,
  undoStack: [],
  lastValidTimetable: null,

  init: async () => {
    const existing = await getCurrentProject();
    if (existing) {
      set({ ready: true, undoStack: [], ...withValidity(existing, null) });
      return;
    }
    const any = await hasAnyProjects();
    if (!any) {
      const sample = createSampleProject();
      await saveProject(sample);
      set({ ready: true, undoStack: [], ...withValidity(sample, null) });
      return;
    }
    set({
      ready: true,
      undoStack: [],
      ...withValidity(createEmptyProject(), null),
    });
  },

  newProject: async (name = 'Untitled') => {
    const project = createEmptyProject(name);
    await saveProject(project);
    set({
      diagnostics: [],
      selectedActivityId: null,
      undoStack: [],
      ...withValidity(project, null),
    });
  },

  loadSample: async () => {
    const project = createSampleProject();
    await saveProject(project);
    set({
      diagnostics: [],
      selectedActivityId: null,
      undoStack: [],
      ...withValidity(project, null),
    });
  },

  setProject: (project) =>
    set({ undoStack: [], ...withValidity(project, null) }),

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
      diagnostics: [{ level: 'info', message: `Opened ${file.name}` }],
      selectedActivityId: null,
      undoStack: [],
      ...withValidity(project, null),
    });
  },

  openJsonText: (text) => {
    const project = parseProjectFile(text);
    set({
      selectedActivityId: null,
      undoStack: [],
      ...withValidity(project, null),
    });
  },

  setTimetable: (assignments) => {
    const { project, lastValidTimetable } = get();
    if (!project) return;
    set(
      withValidity({ ...project, timetable: assignments }, lastValidTimetable),
    );
  },

  placeActivity: (activityId, dayIndex, hourIndex, roomId) => {
    const { project, undoStack, lastValidTimetable } = get();
    if (!project) return;
    const without = project.timetable.filter((a) => a.activityId !== activityId);
    const assignment: Assignment = { activityId, dayIndex, hourIndex, roomId };
    set({
      undoStack: [...undoStack, cloneTimetable(project.timetable)].slice(
        -UNDO_CAP,
      ),
      ...withValidity(
        { ...project, timetable: [...without, assignment] },
        lastValidTimetable,
      ),
    });
  },

  dropLesson: (activityId, dayIndex, hourIndex, roomId) => {
    const { project, undoStack, lastValidTimetable } = get();
    if (!project) return 'notFound';
    const result = applyTimetableDrop(
      project,
      activityId,
      dayIndex,
      hourIndex,
      roomId,
    );
    if (!result.ok) return result.reason;
    set({
      undoStack: [...undoStack, cloneTimetable(project.timetable)].slice(
        -UNDO_CAP,
      ),
      ...withValidity(
        { ...project, timetable: result.timetable },
        lastValidTimetable,
      ),
    });
    return 'ok';
  },

  undoTimetable: () => {
    const { project, undoStack, lastValidTimetable } = get();
    if (!project || undoStack.length === 0) return false;
    const previous = undoStack[undoStack.length - 1]!;
    set({
      undoStack: undoStack.slice(0, -1),
      ...withValidity(
        { ...project, timetable: cloneTimetable(previous) },
        lastValidTimetable,
      ),
    });
    return true;
  },

  restoreLastValid: () => {
    const { project, lastValidTimetable, undoStack } = get();
    if (!project || !lastValidTimetable) return false;
    set({
      undoStack: [...undoStack, cloneTimetable(project.timetable)].slice(
        -UNDO_CAP,
      ),
      ...withValidity(
        { ...project, timetable: cloneTimetable(lastValidTimetable) },
        lastValidTimetable,
      ),
    });
    return true;
  },

  clearSlot: (activityId) => {
    const { project, lastValidTimetable } = get();
    if (!project) return;
    set(
      withValidity(
        {
          ...project,
          timetable: project.timetable.filter((a) => a.activityId !== activityId),
          locks: project.locks.filter((l) => l.activityId !== activityId),
        },
        lastValidTimetable,
      ),
    );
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
    const { project, lastValidTimetable } = get();
    if (!project) return;
    set(withValidity(updater(project), lastValidTimetable));
  },
}));
