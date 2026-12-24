"use client";

import { create } from "zustand";
import { persist, createJSONStorage, type StateStorage } from "zustand/middleware";
import { createSeedProjects } from "@/lib/seedData";
import type { CvrProject, TradePackage, Variation, VariationStatus } from "@/types/cvr";

const safeStorage: StateStorage = {
  getItem: (name) => {
    if (typeof window === "undefined") return null;
    try {
      return window.localStorage.getItem(name);
    } catch {
      return null;
    }
  },
  setItem: (name, value) => {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.setItem(name, value);
    } catch {
      // Ignore storage quota errors cleanly
    }
  },
  removeItem: (name) => {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.removeItem(name);
    } catch {
      // Ignore
    }
  },
};

function makeId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
}

function nextPackageCode(packages: TradePackage[]): string {
  const numeric = packages
    .map((p) => Number.parseInt(p.code, 10))
    .filter((n) => Number.isFinite(n));
  const max = numeric.length > 0 ? Math.max(...numeric) : 0;
  return String(max + 10).padStart(3, "0");
}

function nextVariationRef(pkg: TradePackage): string {
  const count = pkg.variations.length + 1;
  return `VAR-${pkg.code}-${String(count).padStart(2, "0")}`;
}

export interface CvrState {
  projects: CvrProject[];
  activeProjectId: string;

  // Project management
  setActiveProject: (projectId: string) => void;
  createProject: (name?: string) => string;
  deleteProject: (projectId: string) => void;
  updateProjectMeta: (
    patch: Partial<
      Pick<
        CvrProject,
        | "name"
        | "client"
        | "projectRef"
        | "valuationPeriod"
        | "valuationDate"
        | "retentionBps"
        | "previouslyCertifiedPence"
        | "preparedBy"
      >
    >
  ) => void;

  // Package management
  addPackage: () => string;
  updatePackage: (
    packageId: string,
    patch: Partial<
      Pick<
        TradePackage,
        "code" | "name" | "subcontractor" | "originalValuePence" | "percentCompleteBps" | "ctdPence" | "ctcPence"
      >
    >
  ) => void;
  deletePackage: (packageId: string) => void;
  duplicatePackage: (packageId: string) => void;

  // Variation management
  addVariation: (
    packageId: string,
    input: { ref?: string; description: string; status: VariationStatus; valuePence: number; notes?: string }
  ) => string;
  updateVariation: (
    packageId: string,
    variationId: string,
    patch: Partial<Pick<Variation, "ref" | "description" | "status" | "valuePence" | "notes">>
  ) => void;
  deleteVariation: (packageId: string, variationId: string) => void;

  // Reset to realistic UK sample data
  resetSampleData: () => void;
}

const seed = createSeedProjects();

export const useCvrStore = create<CvrState>()(
  persist(
    (set, get) => {
      const updateActiveProject = (updater: (project: CvrProject) => CvrProject) => {
        const now = new Date().toISOString();
        set((state) => ({
          projects: state.projects.map((p) =>
            p.id === state.activeProjectId ? { ...updater(p), updatedAt: now } : p
          ),
        }));
      };

      return {
        projects: seed,
        activeProjectId: seed[0].id,

        setActiveProject: (projectId) => {
          if (get().projects.some((p) => p.id === projectId)) {
            set({ activeProjectId: projectId });
          }
        },

        createProject: (name) => {
          const id = makeId("proj");
          const today = new Date().toISOString().slice(0, 10);
          const monthLabel = new Date().toLocaleDateString("en-GB", {
            month: "short",
            year: "numeric",
          });
          const newProject: CvrProject = {
            id,
            name: name?.trim() || "New UK Construction Project",
            client: "Client Name Ltd",
            projectRef: `PRJ-${new Date().getFullYear()}-001`,
            valuationPeriod: `Val #01 - ${monthLabel}`,
            valuationDate: today,
            retentionBps: 500,
            previouslyCertifiedPence: 0,
            preparedBy: "Senior QS",
            updatedAt: new Date().toISOString(),
            packages: [
              {
                id: makeId("pkg"),
                code: "010",
                name: "Site Preliminaries",
                subcontractor: "Direct / Site Team",
                originalValuePence: 25000000,
                percentCompleteBps: 0,
                ctdPence: 0,
                ctcPence: 25000000,
                variations: [],
              },
              {
                id: makeId("pkg"),
                code: "020",
                name: "Groundworks & Substructure",
                subcontractor: "TBC",
                originalValuePence: 45000000,
                percentCompleteBps: 0,
                ctdPence: 0,
                ctcPence: 45000000,
                variations: [],
              },
            ],
          };
          set((state) => ({
            projects: [...state.projects, newProject],
            activeProjectId: id,
          }));
          return id;
        },

        deleteProject: (projectId) => {
          const state = get();
          if (state.projects.length <= 1) return;
          const remaining = state.projects.filter((p) => p.id !== projectId);
          set({
            projects: remaining,
            activeProjectId:
              state.activeProjectId === projectId ? remaining[0].id : state.activeProjectId,
          });
        },

        updateProjectMeta: (patch) => {
          updateActiveProject((project) => ({ ...project, ...patch }));
        },

        addPackage: () => {
          const id = makeId("pkg");
          updateActiveProject((project) => ({
            ...project,
            packages: [
              ...project.packages,
              {
                id,
                code: nextPackageCode(project.packages),
                name: "New Trade Package",
                subcontractor: "",
                originalValuePence: 0,
                percentCompleteBps: 0,
                ctdPence: 0,
                ctcPence: 0,
                variations: [],
              },
            ],
          }));
          return id;
        },

        updatePackage: (packageId, patch) => {
          updateActiveProject((project) => ({
            ...project,
            packages: project.packages.map((pkg) =>
              pkg.id === packageId ? { ...pkg, ...patch } : pkg
            ),
          }));
        },

        deletePackage: (packageId) => {
          updateActiveProject((project) => ({
            ...project,
            packages: project.packages.filter((pkg) => pkg.id !== packageId),
          }));
        },

        duplicatePackage: (packageId) => {
          updateActiveProject((project) => {
            const index = project.packages.findIndex((p) => p.id === packageId);
            if (index === -1) return project;
            const source = project.packages[index];
            const copy: TradePackage = {
              ...source,
              id: makeId("pkg"),
              code: nextPackageCode(project.packages),
              name: `${source.name} (Copy)`,
              variations: source.variations.map((v) => ({ ...v, id: makeId("var") })),
            };
            const next = [...project.packages];
            next.splice(index + 1, 0, copy);
            return { ...project, packages: next };
          });
        },

        addVariation: (packageId, input) => {
          const id = makeId("var");
          const today = new Date().toISOString().slice(0, 10);
          updateActiveProject((project) => ({
            ...project,
            packages: project.packages.map((pkg) => {
              if (pkg.id !== packageId) return pkg;
              const variation: Variation = {
                id,
                ref: input.ref?.trim() || nextVariationRef(pkg),
                description: input.description.trim() || "Variation instruction",
                status: input.status,
                valuePence: Math.round(input.valuePence),
                createdAt: today,
                notes: input.notes?.trim() || undefined,
              };
              return { ...pkg, variations: [...pkg.variations, variation] };
            }),
          }));
          return id;
        },

        updateVariation: (packageId, variationId, patch) => {
          updateActiveProject((project) => ({
            ...project,
            packages: project.packages.map((pkg) => {
              if (pkg.id !== packageId) return pkg;
              return {
                ...pkg,
                variations: pkg.variations.map((v) =>
                  v.id === variationId ? { ...v, ...patch } : v
                ),
              };
            }),
          }));
        },

        deleteVariation: (packageId, variationId) => {
          updateActiveProject((project) => ({
            ...project,
            packages: project.packages.map((pkg) => {
              if (pkg.id !== packageId) return pkg;
              return {
                ...pkg,
                variations: pkg.variations.filter((v) => v.id !== variationId),
              };
            }),
          }));
        },

        resetSampleData: () => {
          const fresh = createSeedProjects();
          set({
            projects: fresh,
            activeProjectId: fresh[0].id,
          });
        },
      };
    },
    {
      name: "uk-qs-cvr-storage-v1",
      version: 1,
      storage: createJSONStorage(() => safeStorage),
      partialize: (state) => ({
        projects: state.projects,
        activeProjectId: state.activeProjectId,
      }),
    }
  )
);
