import { applyBps, ratioToBps } from "@/lib/money";
import type { CvrProject, PackageMetrics, ProjectSummary, TradePackage } from "@/types/cvr";

const UK_VAT_RATE_BPS = 2000; // 20.00%

export function computePackageMetrics(pkg: TradePackage): PackageMetrics {
  let approvedVariationsPence = 0;
  let pendingVariationsPence = 0;
  let pendingAdditionsPence = 0;
  let pendingOmissionsPence = 0;
  let rejectedVariationsPence = 0;
  let pendingCount = 0;
  let approvedCount = 0;
  let rejectedCount = 0;

  for (const v of pkg.variations) {
    if (v.status === "Approved") {
      approvedVariationsPence += v.valuePence;
      approvedCount += 1;
    } else if (v.status === "Pending") {
      pendingVariationsPence += v.valuePence;
      pendingCount += 1;
      if (v.valuePence >= 0) pendingAdditionsPence += v.valuePence;
      else pendingOmissionsPence += v.valuePence;
    } else {
      rejectedVariationsPence += v.valuePence;
      rejectedCount += 1;
    }
  }

  const revisedValuePence = pkg.originalValuePence + approvedVariationsPence;
  const grossValuationPence = applyBps(revisedValuePence, pkg.percentCompleteBps);
  const forecastFinalCostPence = pkg.ctdPence + pkg.ctcPence;
  const variancePence = revisedValuePence - forecastFinalCostPence;
  const marginBps = ratioToBps(variancePence, revisedValuePence);
  const toDateVariancePence = grossValuationPence - pkg.ctdPence;

  return {
    id: pkg.id,
    code: pkg.code,
    name: pkg.name,
    subcontractor: pkg.subcontractor ?? "",
    originalValuePence: pkg.originalValuePence,
    approvedVariationsPence,
    pendingVariationsPence,
    pendingAdditionsPence,
    pendingOmissionsPence,
    rejectedVariationsPence,
    variationCount: pkg.variations.length,
    pendingCount,
    approvedCount,
    rejectedCount,
    revisedValuePence,
    percentCompleteBps: pkg.percentCompleteBps,
    grossValuationPence,
    ctdPence: pkg.ctdPence,
    ctcPence: pkg.ctcPence,
    forecastFinalCostPence,
    variancePence,
    marginBps,
    toDateVariancePence,
  };
}

export function computeProjectSummary(project: CvrProject): ProjectSummary {
  const packages = project.packages.map(computePackageMetrics);

  let totalOriginalValuePence = 0;
  let totalApprovedVariationsPence = 0;
  let totalPendingVariationsPence = 0;
  let totalPendingAdditionsPence = 0;
  let totalPendingOmissionsPence = 0;
  let totalRejectedVariationsPence = 0;
  let totalRevisedValuePence = 0;
  let totalGrossValuationPence = 0;
  let totalCtdPence = 0;
  let totalCtcPence = 0;
  let totalForecastFinalCostPence = 0;
  let totalPendingCount = 0;
  let overrunPackageCount = 0;
  let savingPackageCount = 0;

  for (const m of packages) {
    totalOriginalValuePence += m.originalValuePence;
    totalApprovedVariationsPence += m.approvedVariationsPence;
    totalPendingVariationsPence += m.pendingVariationsPence;
    totalPendingAdditionsPence += m.pendingAdditionsPence;
    totalPendingOmissionsPence += m.pendingOmissionsPence;
    totalRejectedVariationsPence += m.rejectedVariationsPence;
    totalRevisedValuePence += m.revisedValuePence;
    totalGrossValuationPence += m.grossValuationPence;
    totalCtdPence += m.ctdPence;
    totalCtcPence += m.ctcPence;
    totalForecastFinalCostPence += m.forecastFinalCostPence;
    totalPendingCount += m.pendingCount;
    if (m.variancePence < 0) overrunPackageCount += 1;
    else if (m.variancePence > 0) savingPackageCount += 1;
  }

  const overallPercentCompleteBps = ratioToBps(totalGrossValuationPence, totalRevisedValuePence);
  const projectedMarginPence = totalRevisedValuePence - totalForecastFinalCostPence;
  const projectedMarginBps = ratioToBps(projectedMarginPence, totalRevisedValuePence);

  const retentionPence = applyBps(totalGrossValuationPence, project.retentionBps);
  const netValuationPence = totalGrossValuationPence - retentionPence;
  const netPaymentDuePence = netValuationPence - project.previouslyCertifiedPence;
  const vatAmountPence = netPaymentDuePence > 0 ? applyBps(netPaymentDuePence, UK_VAT_RATE_BPS) : 0;
  const grossDueIncVatPence = netPaymentDuePence + vatAmountPence;

  return {
    packages,
    totalOriginalValuePence,
    totalApprovedVariationsPence,
    totalPendingVariationsPence,
    totalPendingAdditionsPence,
    totalPendingOmissionsPence,
    totalRejectedVariationsPence,
    totalRevisedValuePence,
    overallPercentCompleteBps,
    totalGrossValuationPence,
    totalCtdPence,
    totalCtcPence,
    totalForecastFinalCostPence,
    projectedMarginPence,
    projectedMarginBps,
    retentionBps: project.retentionBps,
    retentionPence,
    netValuationPence,
    previouslyCertifiedPence: project.previouslyCertifiedPence,
    netPaymentDuePence,
    vatRateBps: UK_VAT_RATE_BPS,
    vatAmountPence,
    grossDueIncVatPence,
    totalPendingCount,
    overrunPackageCount,
    savingPackageCount,
  };
}
