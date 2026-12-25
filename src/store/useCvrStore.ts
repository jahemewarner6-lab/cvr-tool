"use client";

import { create } from "zustand";
import { persist, createJSONStorage, type StateStorage } from "zustand/middleware";
import { createSeedProjects } from "@/lib/seedData";
import { validatePersistedState } from "@/lib/validation";
import type { CvrProject, TradePackage, Variation, VariationStatus } from "@/types/cvr";

const STORAGE_KEY = "uk-qs-cvr-storage-v1";

/** Track recovery events from corrupted/invalid localStorage so the UI can inform the user. */
let lastRecoveryReason: string | null = null;

export function consumeRecoveryNotice(): string | null {
  const notice = lastRecoveryReason;
  lastRecoveryReason = null;
  return notice;
}

function recordRecovery(reason: string): void {
  lastRecoveryReason = reason;
  console.warn(`[CVR Storage Recovery] ${reason} Resetting to sample UK construction data.`);
}

const safeStorage: StateStorage = {
  getItem: (name) => {
    if (typeof window === "undefined") return null;
    try {
      const raw = window.localStorage.getItem(name);
      if (raw === null) return null;

      // Pre-validate JSON syntax BEFORE Zustand persist calls JSON.parse,
      // preventing permanent hydration freezes on corrupted strings (CORR-01).
      const parsed: unknown = JSON.parse(raw);
      if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
        window.localStorage.removeItem(name);
        recordRecovery("Stored data was not a valid JSON object.");
        return null;
      }
      return raw;
    } catch {
      try {
        window.localStorage.removeItem(name);
      } catch {
        // Ignore storage removal errors
      }
      recordRecovery("Stored browser data was corrupted or unreadable.");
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

function toSafeRoundedInt(value: unknown, fallback = 0): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return fallback;
  const rounded = Math.round(value);
  return Number.isSafeInteger(rounded) ? rounded : fallback;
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
          updateActiveProject((project) => ({
            ...project,
            ...patch,
            retentionBps:
              patch.retentionBps !== undefined
                ? Math.max(0, Math.min(2500, toSafeRoundedInt(patch.retentionBps, project.retentionBps)))
                : project.retentionBps,
            previouslyCertifiedPence:
              patch.previouslyCertifiedPence !== undefined
                ? toSafeRoundedInt(patch.previouslyCertifiedPence, project.previouslyCertifiedPence)
                : project.previouslyCertifiedPence,
          }));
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
            packages: project.packages.map((pkg) => {
              if (pkg.id !== packageId) return pkg;
              return {
                ...pkg,
                ...patch,
                originalValuePence:
                  patch.originalValuePence !== undefined
                    ? toSafeRoundedInt(patch.originalValuePence, pkg.originalValuePence)
                    : pkg.originalValuePence,
                percentCompleteBps:
                  patch.percentCompleteBps !== undefined
                    ? Math.max(0, Math.min(10000, toSafeRoundedInt(patch.percentCompleteBps, pkg.percentCompleteBps)))
                    : pkg.percentCompleteBps,
                ctdPence:
                  patch.ctdPence !== undefined
                    ? toSafeRoundedInt(patch.ctdPence, pkg.ctdPence)
                    : pkg.ctdPence,
                ctcPence:
                  patch.ctcPence !== undefined
                    ? toSafeRoundedInt(patch.ctcPence, pkg.ctcPence)
                    : pkg.ctcPence,
              };
            }),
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
          const safeValue = toSafeRoundedInt(input.valuePence, 0);
          updateActiveProject((project) => ({
            ...project,
            packages: project.packages.map((pkg) => {
              if (pkg.id !== packageId) return pkg;
              const variation: Variation = {
                id,
                ref: input.ref?.trim() || nextVariationRef(pkg),
                description: input.description.trim() || "Variation instruction",
                status: input.status,
                valuePence: safeValue,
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
                variations: pkg.variations.map((v) => {
                  if (v.id !== variationId) return v;
                  return {
                    ...v,
                    ...patch,
                    valuePence:
                      patch.valuePence !== undefined
                        ? toSafeRoundedInt(patch.valuePence, v.valuePence)
                        : v.valuePence,
                  };
                }),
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
      name: STORAGE_KEY,
      version: 1,
      storage: createJSONStorage(() => safeStorage),
      partialize: (state) => ({
        projects: state.projects,
        activeProjectId: state.activeProjectId,
      }),
      merge: (persistedState, currentState) => {
        if (persistedState === undefined || persistedState === null) {
          return currentState;
        }
        const validation = validatePersistedState(persistedState);
        if (!validation.valid || !validation.projects || !validation.activeProjectId) {
          recordRecovery(validation.reason ?? "Invalid saved state detected.");
          if (typeof window !== "undefined") {
            try {
              window.localStorage.removeItem(STORAGE_KEY);
            } catch {
              // Ignore
            }
          }
          const fresh = createSeedProjects();
          return {
            ...currentState,
            projects: fresh,
            activeProjectId: fresh[0].id,
          };
        }
        return {
          ...currentState,
          projects: validation.projects,
          activeProjectId: validation.activeProjectId,
        };
      },
      onRehydrateStorage: () => (_state, error) => {
        if (error) {
          recordRecovery("Failed to restore saved data from localStorage.");
          if (typeof window !== "undefined") {
            try {
              window.localStorage.removeItem(STORAGE_KEY);
            } catch {
              // Ignore
            }
          }
        }
      },
    }
  )
);
