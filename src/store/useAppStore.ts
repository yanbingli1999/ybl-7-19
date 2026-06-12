import { create } from 'zustand';
import type { Project, ProjectWithVariables, Variable, SimulationResult } from '../../shared/types.js';

type ProjectMeta = Project & { variableCount: number; simulationCount: number; lastSimulationAt: string | null };

interface AppState {
  projects: ProjectMeta[];
  archivedProjects: ProjectMeta[];
  currentProject: ProjectWithVariables | null;
  simulations: SimulationResult[];
  currentSimulation: SimulationResult | null;
  loading: boolean;
  error: string | null;
  setLoading: (v: boolean) => void;
  setError: (v: string | null) => void;
  setProjects: (p: ProjectMeta[]) => void;
  setArchivedProjects: (p: ProjectMeta[]) => void;
  setCurrentProject: (p: ProjectWithVariables | null) => void;
  addVariable: (v: Variable) => void;
  updateVariable: (v: Variable) => void;
  removeVariable: (id: string) => void;
  setSimulations: (s: SimulationResult[]) => void;
  setCurrentSimulation: (s: SimulationResult | null) => void;
  addSimulation: (s: SimulationResult) => void;
  removeSimulation: (id: string) => void;
  moveToArchived: (id: string) => void;
  moveFromArchived: (id: string) => void;
  removeFromArchived: (id: string) => void;
}

export const useAppStore = create<AppState>((set) => ({
  projects: [],
  archivedProjects: [],
  currentProject: null,
  simulations: [],
  currentSimulation: null,
  loading: false,
  error: null,
  setLoading: (v) => set({ loading: v }),
  setError: (v) => set({ error: v }),
  setProjects: (p) => set({ projects: p }),
  setArchivedProjects: (p) => set({ archivedProjects: p }),
  setCurrentProject: (p) => set({ currentProject: p, currentSimulation: null, simulations: [] }),
  addVariable: (v) =>
    set((s) => ({
      currentProject: s.currentProject ? { ...s.currentProject, variables: [...s.currentProject.variables, v] } : null,
    })),
  updateVariable: (v) =>
    set((s) => ({
      currentProject: s.currentProject
        ? { ...s.currentProject, variables: s.currentProject.variables.map((x) => (x.id === v.id ? v : x)) }
        : null,
    })),
  removeVariable: (id) =>
    set((s) => ({
      currentProject: s.currentProject
        ? { ...s.currentProject, variables: s.currentProject.variables.filter((x) => x.id !== id) }
        : null,
    })),
  setSimulations: (s) => set({ simulations: s, currentSimulation: s[0] || null }),
  setCurrentSimulation: (s) => set({ currentSimulation: s }),
  addSimulation: (s) =>
    set((st) => ({
      simulations: [s, ...st.simulations],
      currentSimulation: s,
    })),
  removeSimulation: (id) =>
    set((st) => ({
      simulations: st.simulations.filter((s) => s.id !== id),
      currentSimulation: st.currentSimulation?.id === id ? null : st.currentSimulation,
    })),
  moveToArchived: (id) =>
    set((st) => {
      const item = st.projects.find(p => p.id === id);
      if (!item) return {};
      const archived = { ...item, archived: true, archivedAt: new Date().toISOString() } as ProjectMeta;
      return {
        projects: st.projects.filter(p => p.id !== id),
        archivedProjects: [archived, ...st.archivedProjects],
      };
    }),
  moveFromArchived: (id) =>
    set((st) => {
      const item = st.archivedProjects.find(p => p.id === id);
      if (!item) return {};
      const restored = { ...item, archived: false, archivedAt: null } as ProjectMeta;
      return {
        archivedProjects: st.archivedProjects.filter(p => p.id !== id),
        projects: [restored, ...st.projects],
      };
    }),
  removeFromArchived: (id) =>
    set((st) => ({
      archivedProjects: st.archivedProjects.filter(p => p.id !== id),
    })),
}));
