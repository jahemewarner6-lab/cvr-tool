import type { CvrProject, TradePackage, Variation, VariationStatus } from "@/types/cvr";

const VALID_VARIATION_STATUSES = new Set<VariationStatus>([
  "Pending",
  "Approved",
  "Rejected",
]);

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isStrictSafeInteger(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && Number.isSafeInteger(Math.round(value));
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

export function validateVariation(raw: unknown): Variation | null {
  if (!isPlainObject(raw)) return null;
  if (!isNonEmptyString(raw.id)) return null;
  if (typeof raw.ref !== "string") return null;
  if (typeof raw.description !== "string") return null;
  if (typeof raw.status !== "string" || !VALID_VARIATION_STATUSES.has(raw.status as VariationStatus)) {
    return null;
  }
  if (!isStrictSafeInteger(raw.valuePence)) return null;

  return {
    id: raw.id,
    ref: raw.ref,
    description: raw.description,
    status: raw.status as VariationStatus,
    valuePence: Math.round(raw.valuePence),
    createdAt: typeof raw.createdAt === "string" ? raw.createdAt : new Date().toISOString().slice(0, 10),
    notes: typeof raw.notes === "string" ? raw.notes : undefined,
  };
}

export function validatePackage(raw: unknown): TradePackage | null {
  if (!isPlainObject(raw)) return null;
  if (!isNonEmptyString(raw.id)) return null;
  if (typeof raw.code !== "string") return null;
  if (typeof raw.name !== "string") return null;
  if (!isStrictSafeInteger(raw.originalValuePence)) return null;
  if (!isStrictSafeInteger(raw.percentCompleteBps)) return null;
  if (!isStrictSafeInteger(raw.ctdPence)) return null;
  if (!isStrictSafeInteger(raw.ctcPence)) return null;
  if (!Array.isArray(raw.variations)) return null;

  const variations: Variation[] = [];
  for (const item of raw.variations) {
    const valid = validateVariation(item);
    if (!valid) return null;
    variations.push(valid);
  }

  return {
    id: raw.id,
    code: raw.code,
    name: raw.name,
    subcontractor: typeof raw.subcontractor === "string" ? raw.subcontractor : "",
    originalValuePence: Math.round(raw.originalValuePence),
    percentCompleteBps: Math.max(0, Math.min(10000, Math.round(raw.percentCompleteBps))),
    ctdPence: Math.round(raw.ctdPence),
    ctcPence: Math.round(raw.ctcPence),
    variations,
  };
}

export function validateProject(raw: unknown): CvrProject | null {
  if (!isPlainObject(raw)) return null;
  if (!isNonEmptyString(raw.id)) return null;
  if (!isNonEmptyString(raw.name)) return null;
  if (!Array.isArray(raw.packages)) return null;
  if (!isStrictSafeInteger(raw.retentionBps)) return null;
  if (!isStrictSafeInteger(raw.previouslyCertifiedPence)) return null;

  const packages: TradePackage[] = [];
  for (const item of raw.packages) {
    const valid = validatePackage(item);
    if (!valid) return null;
    packages.push(valid);
  }

  return {
    id: raw.id,
    name: raw.name,
    client: typeof raw.client === "string" ? raw.client : "Client Name Ltd",
    projectRef: typeof raw.projectRef === "string" ? raw.projectRef : "PRJ-001",
    valuationPeriod: typeof raw.valuationPeriod === "string" ? raw.valuationPeriod : "Val #01",
    valuationDate:
      typeof raw.valuationDate === "string"
        ? raw.valuationDate
        : new Date().toISOString().slice(0, 10),
    retentionBps: Math.max(0, Math.min(2500, Math.round(raw.retentionBps))),
    previouslyCertifiedPence: Math.round(raw.previouslyCertifiedPence),
    preparedBy: typeof raw.preparedBy === "string" ? raw.preparedBy : "Senior QS",
    updatedAt: typeof raw.updatedAt === "string" ? raw.updatedAt : new Date().toISOString(),
    packages,
  };
}

export interface PersistedValidationResult {
  valid: boolean;
  projects?: CvrProject[];
  activeProjectId?: string;
  reason?: string;
}

/**
 * Strictly validates persisted Zustand CVR state loaded from localStorage.
 * Rejects malformed objects, non-array/empty projects, missing packages/variations,
 * and string/NaN/unsafe-integer numeric fields to prevent crashes or silent corruption.
 */
export function validatePersistedState(persisted: unknown): PersistedValidationResult {
  if (!isPlainObject(persisted)) {
    return { valid: false, reason: "Persisted state is not a valid object." };
  }

  if (!Array.isArray(persisted.projects) || persisted.projects.length === 0) {
    return { valid: false, reason: "Persisted projects list is missing or empty." };
  }

  const projects: CvrProject[] = [];
  for (const rawProject of persisted.projects) {
    const validProject = validateProject(rawProject);
    if (!validProject) {
      return { valid: false, reason: "One or more projects contain missing or invalid fields." };
    }
    projects.push(validProject);
  }

  const requestedId =
    typeof persisted.activeProjectId === "string" ? persisted.activeProjectId : undefined;
  const activeProjectId =
    requestedId && projects.some((p) => p.id === requestedId) ? requestedId : projects[0].id;

  return {
    valid: true,
    projects,
    activeProjectId,
  };
}
