export type VariationStatus = "Pending" | "Approved" | "Rejected";

export interface Variation {
  id: string;
  ref: string;
  description: string;
  status: VariationStatus;
  /** Value in integer pence (can be negative for omissions). */
  valuePence: number;
  createdAt: string;
  notes?: string;
}

export interface TradePackage {
  id: string;
  code: string;
  name: string;
  subcontractor?: string;
  /** Original contract sum / tender budget in integer pence. */
  originalValuePence: number;
  /** Progress percentage in basis points (0 to 10000 = 0.00% to 100.00%). */
  percentCompleteBps: number;
  /** Actual Cost to Date (CTD) in integer pence. */
  ctdPence: number;
  /** Forecast Cost to Complete (CTC) in integer pence. */
  ctcPence: number;
  variations: Variation[];
}

export interface CvrProject {
  id: string;
  name: string;
  client: string;
  projectRef: string;
  valuationPeriod: string;
  valuationDate: string;
  /** Retention rate in basis points (e.g. 500 = 5.00%). */
  retentionBps: number;
  /** Cumulative net amount previously certified (ex. VAT) in integer pence. */
  previouslyCertifiedPence: number;
  /** Prepared by / QS name shown on the 1-page snapshot. */
  preparedBy: string;
  packages: TradePackage[];
  updatedAt: string;
}

export type ActiveView = "ledger" | "snapshot";

export interface PackageMetrics {
  id: string;
  code: string;
  name: string;
  subcontractor: string;
  originalValuePence: number;
  approvedVariationsPence: number;
  pendingVariationsPence: number;
  pendingAdditionsPence: number;
  pendingOmissionsPence: number;
  rejectedVariationsPence: number;
  variationCount: number;
  pendingCount: number;
  approvedCount: number;
  rejectedCount: number;
  revisedValuePence: number;
  percentCompleteBps: number;
  grossValuationPence: number;
  ctdPence: number;
  ctcPence: number;
  forecastFinalCostPence: number;
  /** Revised Value - Forecast Final Cost. Positive = saving/profit, negative = overrun/loss. */
  variancePence: number;
  marginBps: number;
  /** Gross Valuation - CTD (earned value margin to date). */
  toDateVariancePence: number;
}

export interface ProjectSummary {
  packages: PackageMetrics[];
  totalOriginalValuePence: number;
  totalApprovedVariationsPence: number;
  totalPendingVariationsPence: number;
  totalPendingAdditionsPence: number;
  totalPendingOmissionsPence: number;
  totalRejectedVariationsPence: number;
  totalRevisedValuePence: number;
  overallPercentCompleteBps: number;
  totalGrossValuationPence: number;
  totalCtdPence: number;
  totalCtcPence: number;
  totalForecastFinalCostPence: number;
  projectedMarginPence: number;
  projectedMarginBps: number;
  retentionBps: number;
  retentionPence: number;
  netValuationPence: number;
  previouslyCertifiedPence: number;
  netPaymentDuePence: number;
  vatRateBps: number;
  vatAmountPence: number;
  grossDueIncVatPence: number;
  totalPendingCount: number;
  overrunPackageCount: number;
  savingPackageCount: number;
}
