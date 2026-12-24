import { computeProjectSummary } from "@/lib/calculations";
import { penceToInputString, formatPercent } from "@/lib/money";
import type { CvrProject } from "@/types/cvr";

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportProjectToCsv(project: CvrProject): void {
  const summary = computeProjectSummary(project);

  const lines: string[] = [
    ["CVR & Interim Valuation Report", project.name].map(escapeCsvCell).join(","),
    ["Client", project.client, "Project Ref", project.projectRef].map(escapeCsvCell).join(","),
    ["Valuation Period", project.valuationPeriod, "Date", project.valuationDate].map(escapeCsvCell).join(","),
    ["Retention %", formatPercent(project.retentionBps, 2), "Prepared By", project.preparedBy].map(escapeCsvCell).join(","),
    "",
    [
      "Code",
      "Trade Package",
      "Subcontractor",
      "Original Value (GBP)",
      "Approved Variations (GBP)",
      "Pending Variations (GBP)",
      "Revised Value (GBP)",
      "% Complete",
      "Gross Valuation (GBP)",
      "Cost to Date (GBP)",
      "Cost to Complete (GBP)",
      "Forecast Final Cost (GBP)",
      "Variance (GBP)",
      "Margin %",
    ]
      .map(escapeCsvCell)
      .join(","),
  ];

  for (const m of summary.packages) {
    lines.push(
      [
        m.code,
        m.name,
        m.subcontractor,
        penceToInputString(m.originalValuePence),
        penceToInputString(m.approvedVariationsPence),
        penceToInputString(m.pendingVariationsPence),
        penceToInputString(m.revisedValuePence),
        formatPercent(m.percentCompleteBps, 1),
        penceToInputString(m.grossValuationPence),
        penceToInputString(m.ctdPence),
        penceToInputString(m.ctcPence),
        penceToInputString(m.forecastFinalCostPence),
        penceToInputString(m.variancePence),
        formatPercent(m.marginBps, 1),
      ]
        .map(escapeCsvCell)
        .join(",")
    );
  }

  lines.push(
    [
      "TOTAL",
      "Project Totals",
      "",
      penceToInputString(summary.totalOriginalValuePence),
      penceToInputString(summary.totalApprovedVariationsPence),
      penceToInputString(summary.totalPendingVariationsPence),
      penceToInputString(summary.totalRevisedValuePence),
      formatPercent(summary.overallPercentCompleteBps, 1),
      penceToInputString(summary.totalGrossValuationPence),
      penceToInputString(summary.totalCtdPence),
      penceToInputString(summary.totalCtcPence),
      penceToInputString(summary.totalForecastFinalCostPence),
      penceToInputString(summary.projectedMarginPence),
      formatPercent(summary.projectedMarginBps, 1),
    ]
      .map(escapeCsvCell)
      .join(",")
  );

  lines.push("");
  lines.push(["Interim Valuation Waterfall", "Amount (GBP)"].map(escapeCsvCell).join(","));
  lines.push(["Gross Valuation", penceToInputString(summary.totalGrossValuationPence)].map(escapeCsvCell).join(","));
  lines.push([`Less Retention (${formatPercent(summary.retentionBps, 1)})`, penceToInputString(-summary.retentionPence)].map(escapeCsvCell).join(","));
  lines.push(["Net Valuation", penceToInputString(summary.netValuationPence)].map(escapeCsvCell).join(","));
  lines.push(["Less Previously Certified", penceToInputString(-summary.previouslyCertifiedPence)].map(escapeCsvCell).join(","));
  lines.push(["Net Payment Due This Period (ex. VAT)", penceToInputString(summary.netPaymentDuePence)].map(escapeCsvCell).join(","));
  lines.push(["VAT @ 20%", penceToInputString(summary.vatAmountPence)].map(escapeCsvCell).join(","));
  lines.push(["Total Due inc. VAT", penceToInputString(summary.grossDueIncVatPence)].map(escapeCsvCell).join(","));

  // Variation Register sheet section
  lines.push("");
  lines.push(["Variation Register"].map(escapeCsvCell).join(","));
  lines.push(
    ["Package Code", "Trade Package", "Ref", "Description", "Status", "Value (GBP)", "Date", "Notes"]
      .map(escapeCsvCell)
      .join(",")
  );
  for (const pkg of project.packages) {
    for (const v of pkg.variations) {
      lines.push(
        [
          pkg.code,
          pkg.name,
          v.ref,
          v.description,
          v.status,
          penceToInputString(v.valuePence),
          v.createdAt,
          v.notes ?? "",
        ]
          .map(escapeCsvCell)
          .join(",")
      );
    }
  }

  const csvContent = "\uFEFF" + lines.join("\r\n");
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);

  const safeName = project.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const safePeriod = project.valuationPeriod.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const a = document.createElement("a");
  a.href = url;
  a.download = `cvr-${safeName || "project"}-${safePeriod || "val"}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
