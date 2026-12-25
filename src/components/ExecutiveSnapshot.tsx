"use client";

import React from "react";
import { AlertTriangle } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { KpiStrip } from "@/components/KpiStrip";
import { formatGBP, formatGBPCompact, formatPercent } from "@/lib/money";
import type { CvrProject, ProjectSummary } from "@/types/cvr";

interface ExecutiveSnapshotProps {
  project: CvrProject;
  summary: ProjectSummary;
}

export function ExecutiveSnapshot({ project, summary }: ExecutiveSnapshotProps) {
  const isHighVolume = summary.packages.length > 12;

  const chartData = (() => {
    if (!isHighVolume) {
      return summary.packages.map((pkg) => ({
        label: `${pkg.code} ${pkg.name}`,
        fullName: `${pkg.code} — ${pkg.name}`,
        revised: Number((pkg.revisedValuePence / 100).toFixed(2)),
        forecast: Number((pkg.forecastFinalCostPence / 100).toFixed(2)),
        variancePence: pkg.variancePence,
      }));
    }

    // Aggregate beyond top 10 packages by Revised Value so bars never crush unreadable.
    const sorted = [...summary.packages].sort(
      (a, b) => b.revisedValuePence - a.revisedValuePence
    );
    const top10 = sorted.slice(0, 10);
    const rest = sorted.slice(10);

    let otherRevisedPence = 0;
    let otherForecastPence = 0;
    let otherVariancePence = 0;
    for (const pkg of rest) {
      otherRevisedPence += pkg.revisedValuePence;
      otherForecastPence += pkg.forecastFinalCostPence;
      otherVariancePence += pkg.variancePence;
    }

    return [
      ...top10.map((pkg) => ({
        label: `${pkg.code} ${pkg.name}`,
        fullName: `${pkg.code} — ${pkg.name}`,
        revised: Number((pkg.revisedValuePence / 100).toFixed(2)),
        forecast: Number((pkg.forecastFinalCostPence / 100).toFixed(2)),
        variancePence: pkg.variancePence,
      })),
      {
        label: `All Other Packages (${rest.length})`,
        fullName: `All Other Packages (${rest.length} trades aggregated)`,
        revised: Number((otherRevisedPence / 100).toFixed(2)),
        forecast: Number((otherForecastPence / 100).toFixed(2)),
        variancePence: otherVariancePence,
      },
    ];
  })();

  const maxWaterfall = Math.max(
    summary.totalGrossValuationPence,
    summary.previouslyCertifiedPence,
    100
  );
  const pctWidth = (pence: number) =>
    `${Math.max(0, Math.min(100, (Math.abs(pence) / maxWaterfall) * 100)).toFixed(1)}%`;

  const waterfallRows = [
    {
      label: "Gross Valuation to Date",
      sub: `${formatPercent(summary.overallPercentCompleteBps, 1)} of revised value`,
      amountPence: summary.totalGrossValuationPence,
      barColor: "bg-slate-800",
      textClass: "text-slate-900 font-semibold",
      isSubtotal: false,
      showSign: false,
    },
    {
      label: `Less Retention (${formatPercent(summary.retentionBps, 1)})`,
      sub: "Held against defects liability",
      amountPence: -summary.retentionPence,
      barColor: "bg-amber-400",
      textClass: "text-slate-700",
      isSubtotal: false,
      showSign: false,
    },
    {
      label: "Net Valuation",
      sub: "Gross less retention",
      amountPence: summary.netValuationPence,
      barColor: "bg-slate-500",
      textClass: "text-slate-900 font-semibold",
      isSubtotal: true,
      showSign: false,
    },
    {
      label: "Less Previously Certified",
      sub: "Cumulative net ex. VAT",
      amountPence: -summary.previouslyCertifiedPence,
      barColor: "bg-slate-300",
      textClass: "text-slate-700",
      isSubtotal: false,
      showSign: false,
    },
  ];

  return (
    <div
      className={`${
        isHighVolume ? "print-sheet-multi" : "print-sheet"
      } mx-auto w-full max-w-[1380px] rounded-2xl border border-slate-200 bg-white p-5 shadow-sm print:max-w-none print:rounded-none print:border-0 print:p-0 print:shadow-none sm:p-6`}
    >
      {/* Report Title Header */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-3 print:pb-2">
        <div>
          <div className="flex items-center gap-2">
            <span className="rounded bg-slate-900 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-widest text-white print:text-[9px]">
              CVR &amp; Interim Valuation
            </span>
            <span className="font-mono text-[11px] font-medium text-slate-500 print:text-[10px]">
              {project.projectRef}
            </span>
          </div>
          <h1 className="mt-1 text-[20px] font-bold tracking-tight text-slate-900 print:mt-0.5 print:text-[17px] print:leading-tight">
            {project.name}
          </h1>
          <p className="text-[12px] text-slate-500 print:text-[10.5px]">
            Client: <span className="font-medium text-slate-700">{project.client}</span>
            {" · "}
            Prepared by: <span className="font-medium text-slate-700">{project.preparedBy}</span>
          </p>
        </div>

        <div className="grid grid-cols-3 gap-x-5 gap-y-1 text-right text-[11.5px] print:gap-x-4 print:text-[10.5px]">
          <div>
            <p className="text-[9.5px] font-semibold uppercase tracking-wider text-slate-400">
              Valuation Period
            </p>
            <p className="whitespace-nowrap font-semibold text-slate-900">
              {project.valuationPeriod}
            </p>
          </div>
          <div>
            <p className="text-[9.5px] font-semibold uppercase tracking-wider text-slate-400">
              Valuation Date
            </p>
            <p className="whitespace-nowrap font-mono font-medium text-slate-800">
              {project.valuationDate}
            </p>
          </div>
          <div>
            <p className="text-[9.5px] font-semibold uppercase tracking-wider text-slate-400">
              Pending VOs (Risk)
            </p>
            <p className="whitespace-nowrap font-mono font-semibold text-amber-700">
              {formatGBP(summary.totalPendingVariationsPence, { showSign: true, whole: true })}
            </p>
          </div>
        </div>
      </div>

      {/* Compact KPI Strip */}
      <div className="mt-3 print:mt-2">
        <KpiStrip summary={summary} compact />
      </div>

      {/* Middle Row: Recharts Horizontal Bar Chart + Interim Valuation Waterfall */}
      <div className="mt-3.5 grid grid-cols-1 gap-3.5 lg:grid-cols-12 print:mt-2 print:grid-cols-12 print:gap-2.5">
        {/* Horizontal Bar Chart */}
        <section className="rounded-xl border border-slate-200/90 bg-slate-50/40 p-3.5 lg:col-span-7 print:col-span-7 print:bg-white print:p-2">
          <div className="mb-1.5 flex items-center justify-between gap-2 print:mb-1">
            <div>
              <h2 className="text-[12.5px] font-semibold text-slate-900 print:text-[11px]">
                Revised Value vs. Forecast Final Cost
              </h2>
              <p className="text-[10.5px] text-slate-500 print:text-[9.5px]">
                {isHighVolume
                  ? `Top 10 of ${summary.packages.length} packages by Revised Value + All Other (${summary.packages.length - 10})`
                  : "By trade package (GBP, ex. VAT)"}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-3 text-[10.5px] font-medium whitespace-nowrap print:text-[9.5px]">
              <span className="inline-flex items-center gap-1 text-emerald-700">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                {summary.savingPackageCount} saving
              </span>
              <span className="inline-flex items-center gap-1 text-rose-700">
                <span className="h-2 w-2 rounded-full bg-rose-500" />
                {summary.overrunPackageCount} overrun
              </span>
            </div>
          </div>

          <div className="h-[252px] w-full print:h-[188px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData}
                layout="vertical"
                margin={{ top: 2, right: 14, left: 4, bottom: 2 }}
                barGap={2}
              >
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e2e8f0" />
                <XAxis
                  type="number"
                  tickFormatter={(v) => formatGBPCompact(Number(v) * 100)}
                  tick={{ fontSize: 10, fill: "#64748b" }}
                  axisLine={{ stroke: "#cbd5e1" }}
                  tickLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="label"
                  width={195}
                  tick={{ fontSize: 10, fill: "#334155" }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: "rgba(148,163,184,0.12)" }}
                  contentStyle={{
                    borderRadius: "10px",
                    border: "1px solid #e2e8f0",
                    boxShadow: "0 4px 12px rgba(15,23,42,0.08)",
                    fontSize: "12px",
                  }}
                  labelFormatter={(_, payload) => {
                    const row = payload?.[0]?.payload as { fullName?: string } | undefined;
                    return row?.fullName ?? "";
                  }}
                  formatter={(value, name) => [
                    formatGBP(Math.round(Number(value ?? 0) * 100)),
                    name === "revised" ? "Revised Value" : "Forecast Final Cost",
                  ]}
                />
                <Legend
                  verticalAlign="top"
                  align="right"
                  wrapperStyle={{ fontSize: "10px", paddingBottom: "2px" }}
                  formatter={(value) =>
                    value === "revised" ? "Revised Value" : "Forecast Final Cost"
                  }
                />
                <Bar
                  dataKey="revised"
                  fill="#0f172a"
                  radius={[0, 3, 3, 0]}
                  barSize={10}
                  isAnimationActive={false}
                />
                <Bar
                  dataKey="forecast"
                  fill="#64748b"
                  radius={[0, 3, 3, 0]}
                  barSize={10}
                  isAnimationActive={false}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Interim Valuation Waterfall */}
        <section className="flex flex-col justify-between rounded-xl border border-slate-200/90 bg-slate-50/40 p-3.5 lg:col-span-5 print:col-span-5 print:bg-white print:p-2">
          <div>
            <div className="mb-2 flex items-center justify-between gap-2 print:mb-1.5">
              <div>
                <h2 className="text-[12.5px] font-semibold text-slate-900 print:text-[11px]">
                  Interim Valuation Waterfall
                </h2>
                <p className="text-[10.5px] text-slate-500 print:text-[9.5px]">
                  Certificate calculation ({project.valuationPeriod})
                </p>
              </div>
              <span className="shrink-0 rounded bg-white px-1.5 py-0.5 font-mono text-[9.5px] font-medium text-slate-500 ring-1 ring-inset ring-slate-200">
                GBP
              </span>
            </div>

            <div className="space-y-2.5 print:space-y-1.5">
              {waterfallRows.map((row) => (
                <div
                  key={row.label}
                  className={row.isSubtotal ? "border-t border-slate-200 pt-2 print:pt-1.5" : ""}
                >
                  <div className="flex items-baseline justify-between gap-2 text-[11.5px] print:text-[10px]">
                    <div className="min-w-0 truncate">
                      <span
                        className={
                          row.isSubtotal ? "font-semibold text-slate-900" : "text-slate-700"
                        }
                      >
                        {row.label}
                      </span>
                      <span className="ml-1 hidden text-[9.5px] text-slate-400 xl:inline print:hidden">
                        ({row.sub})
                      </span>
                    </div>
                    <span className={`shrink-0 whitespace-nowrap font-mono tabular-nums ${row.textClass}`}>
                      {formatGBP(row.amountPence, { showSign: row.showSign })}
                    </span>
                  </div>
                  <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-slate-200/60 print:mt-0.5 print:h-1.5">
                    <div
                      className={`h-full rounded-full ${row.barColor}`}
                      style={{ width: pctWidth(row.amountPence) }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Net Due Callout */}
          <div className="mt-3 rounded-lg bg-slate-900 px-3.5 py-2.5 text-white print:mt-2 print:px-3 print:py-1.5">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[9.5px] font-semibold uppercase tracking-wider text-slate-300 whitespace-nowrap print:text-[8.5px]">
                  Net Payment Due This Month (ex. VAT)
                </p>
                <p className="mt-0.5 text-[10px] text-slate-400 whitespace-nowrap print:text-[9px]">
                  + VAT @ 20%:{" "}
                  <span className="font-mono tabular-nums text-slate-200">
                    {formatGBP(summary.vatAmountPence)}
                  </span>{" "}
                  · Gross:{" "}
                  <span className="font-mono tabular-nums text-slate-200">
                    {formatGBP(summary.grossDueIncVatPence)}
                  </span>
                </p>
              </div>
              <p
                className={`shrink-0 whitespace-nowrap font-mono text-[17px] font-bold tracking-tight tabular-nums print:text-[15px] ${
                  summary.netPaymentDuePence >= 0 ? "text-white" : "text-rose-300"
                }`}
              >
                {formatGBP(summary.netPaymentDuePence)}
              </p>
            </div>
          </div>
        </section>
      </div>

      {/* Concise Trade Summary Table */}
      <section className="mt-3.5 overflow-hidden rounded-xl border border-slate-200 print:mt-2">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-3.5 py-2 print:px-2.5 print:py-1">
          <h2 className="text-[12px] font-semibold text-slate-900 print:text-[10.5px]">
            Trade Package Summary
          </h2>
          <span className="text-[10.5px] text-slate-500 print:text-[9px]">
            Approved VOs included in Revised Value · Pending VOs noted separately
          </span>
        </div>

        <div className="table-scroll overflow-x-auto">
          <table className="w-full min-w-[960px] border-collapse text-left text-[11.5px] print:min-w-0 print:text-[9.5px]">
            <thead>
              <tr className="border-b border-slate-200 bg-white text-[9.5px] font-semibold uppercase tracking-wider text-slate-500 print:text-[8.5px]">
                <th className="whitespace-nowrap py-1.5 pl-3 pr-2 print:py-1 print:pl-2">Code</th>
                <th className="whitespace-nowrap px-2 py-1.5 print:py-1">Trade Package</th>
                <th className="whitespace-nowrap px-2 py-1.5 text-right print:py-1">Original</th>
                <th
                  title="Approved Variations (included in Revised Value)"
                  className="cursor-help whitespace-nowrap px-2 py-1.5 text-right underline decoration-slate-300 decoration-dotted underline-offset-2 print:py-1 print:no-underline"
                >
                  Appr. VOs
                </th>
                <th className="whitespace-nowrap px-2 py-1.5 text-right print:py-1">Revised Value</th>
                <th className="whitespace-nowrap px-2 py-1.5 text-right print:py-1">% Comp.</th>
                <th
                  title="Gross Valuation to Date (% Complete × Revised Value)"
                  className="cursor-help whitespace-nowrap px-2 py-1.5 text-right underline decoration-slate-300 decoration-dotted underline-offset-2 print:py-1 print:no-underline"
                >
                  Gross Val.
                </th>
                <th
                  title="Cost to Date (actual costs incurred)"
                  className="cursor-help whitespace-nowrap px-2 py-1.5 text-right underline decoration-slate-300 decoration-dotted underline-offset-2 print:py-1 print:no-underline"
                >
                  CTD
                </th>
                <th
                  title="Cost to Complete (forecast remaining cost)"
                  className="cursor-help whitespace-nowrap px-2 py-1.5 text-right underline decoration-slate-300 decoration-dotted underline-offset-2 print:py-1 print:no-underline"
                >
                  CTC
                </th>
                <th
                  title="Forecast Final Cost (CTD + CTC)"
                  className="cursor-help whitespace-nowrap px-2 py-1.5 text-right underline decoration-slate-300 decoration-dotted underline-offset-2 print:py-1 print:no-underline"
                >
                  FFC
                </th>
                <th className="whitespace-nowrap px-2 py-1.5 text-right print:py-1">Variance £</th>
                <th className="whitespace-nowrap py-1.5 pl-2 pr-3 text-right print:py-1 print:pr-2">
                  Margin %
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {summary.packages.map((pkg) => {
                const isSaving = pkg.variancePence >= 0;
                return (
                  <tr key={pkg.id} className="hover:bg-slate-50/50">
                    <td className="whitespace-nowrap py-1.5 pl-3 pr-2 font-mono font-medium text-slate-500 print:py-[3px] print:pl-2">
                      {pkg.code}
                    </td>
                    <td className="whitespace-nowrap px-2 py-1.5 font-medium text-slate-900 print:py-[3px]">
                      <span className="inline-flex items-center gap-1.5">
                        <span>{pkg.name}</span>
                        {pkg.pendingCount > 0 && (
                          <>
                            {" "}
                            <span
                              title={`${pkg.pendingCount} pending variation(s) excluded from Revised Value`}
                              className="inline-flex items-center whitespace-nowrap rounded bg-amber-50 px-1.5 py-0.5 text-[9px] font-semibold leading-none text-amber-700 ring-1 ring-inset ring-amber-200/70 print:px-1 print:text-[8px]"
                            >
                              {pkg.pendingCount}P ({formatGBPCompact(pkg.pendingVariationsPence)})
                            </span>
                          </>
                        )}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-2 py-1.5 text-right font-mono tabular-nums text-slate-600 print:py-[3px]">
                      {formatGBP(pkg.originalValuePence, { whole: true })}
                    </td>
                    <td className="whitespace-nowrap px-2 py-1.5 text-right font-mono tabular-nums text-slate-700 print:py-[3px]">
                      {pkg.approvedVariationsPence === 0
                        ? "—"
                        : formatGBP(pkg.approvedVariationsPence, { showSign: true, whole: true })}
                    </td>
                    <td
                      className={`whitespace-nowrap px-2 py-1.5 text-right font-mono font-semibold tabular-nums print:py-[3px] ${
                        pkg.revisedValuePence < 0 ? "text-rose-700" : "text-slate-900"
                      }`}
                    >
                      {pkg.revisedValuePence < 0 ? (
                        <span
                          title="Warning: Approved omissions exceed Original Value — Revised Value is negative"
                          className="inline-flex items-center gap-1 rounded bg-rose-50 px-1 py-0.5 text-rose-700 ring-1 ring-inset ring-rose-200"
                        >
                          <AlertTriangle className="h-2.5 w-2.5 shrink-0" />
                          <span>{formatGBP(pkg.revisedValuePence, { whole: true })}</span>
                        </span>
                      ) : (
                        formatGBP(pkg.revisedValuePence, { whole: true })
                      )}
                    </td>
                    <td className="whitespace-nowrap px-2 py-1.5 text-right font-mono tabular-nums text-slate-700 print:py-[3px]">
                      {formatPercent(pkg.percentCompleteBps, 0)}
                    </td>
                    <td className="whitespace-nowrap px-2 py-1.5 text-right font-mono tabular-nums text-slate-700 print:py-[3px]">
                      {formatGBP(pkg.grossValuationPence, { whole: true })}
                    </td>
                    <td className="whitespace-nowrap px-2 py-1.5 text-right font-mono tabular-nums text-slate-600 print:py-[3px]">
                      {formatGBP(pkg.ctdPence, { whole: true })}
                    </td>
                    <td className="whitespace-nowrap px-2 py-1.5 text-right font-mono tabular-nums text-slate-600 print:py-[3px]">
                      {formatGBP(pkg.ctcPence, { whole: true })}
                    </td>
                    <td className="whitespace-nowrap px-2 py-1.5 text-right font-mono font-semibold tabular-nums text-slate-900 print:py-[3px]">
                      {formatGBP(pkg.forecastFinalCostPence, { whole: true })}
                    </td>
                    <td
                      className={`whitespace-nowrap px-2 py-1.5 text-right font-mono font-semibold tabular-nums print:py-[3px] ${
                        pkg.variancePence === 0
                          ? "text-slate-500"
                          : isSaving
                          ? "text-emerald-700"
                          : "text-rose-700"
                      }`}
                    >
                      {formatGBP(pkg.variancePence, { showSign: true, whole: true })}
                    </td>
                    <td
                      className={`whitespace-nowrap py-1.5 pl-2 pr-3 text-right font-mono font-medium tabular-nums print:py-[3px] print:pr-2 ${
                        pkg.variancePence === 0
                          ? "text-slate-400"
                          : isSaving
                          ? "text-emerald-600"
                          : "text-rose-600"
                      }`}
                    >
                      {formatPercent(pkg.marginBps, 1, { showSign: true })}
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-slate-300 bg-slate-50 font-semibold text-slate-900">
                <td className="whitespace-nowrap py-2 pl-3 pr-2 font-mono text-[10px] text-slate-500 print:py-1 print:pl-2 print:text-[8.5px]">
                  TOT
                </td>
                <td className="whitespace-nowrap px-2 py-2 print:py-1">Total Project</td>
                <td className="whitespace-nowrap px-2 py-2 text-right font-mono tabular-nums print:py-1">
                  {formatGBP(summary.totalOriginalValuePence, { whole: true })}
                </td>
                <td className="whitespace-nowrap px-2 py-2 text-right font-mono tabular-nums print:py-1">
                  {formatGBP(summary.totalApprovedVariationsPence, { showSign: true, whole: true })}
                </td>
                <td className="whitespace-nowrap px-2 py-2 text-right font-mono tabular-nums print:py-1">
                  {formatGBP(summary.totalRevisedValuePence, { whole: true })}
                </td>
                <td className="whitespace-nowrap px-2 py-2 text-right font-mono tabular-nums print:py-1">
                  {formatPercent(summary.overallPercentCompleteBps, 1)}
                </td>
                <td className="whitespace-nowrap px-2 py-2 text-right font-mono tabular-nums print:py-1">
                  {formatGBP(summary.totalGrossValuationPence, { whole: true })}
                </td>
                <td className="whitespace-nowrap px-2 py-2 text-right font-mono tabular-nums print:py-1">
                  {formatGBP(summary.totalCtdPence, { whole: true })}
                </td>
                <td className="whitespace-nowrap px-2 py-2 text-right font-mono tabular-nums print:py-1">
                  {formatGBP(summary.totalCtcPence, { whole: true })}
                </td>
                <td className="whitespace-nowrap px-2 py-2 text-right font-mono tabular-nums print:py-1">
                  {formatGBP(summary.totalForecastFinalCostPence, { whole: true })}
                </td>
                <td
                  className={`whitespace-nowrap px-2 py-2 text-right font-mono font-bold tabular-nums print:py-1 ${
                    summary.projectedMarginPence >= 0 ? "text-emerald-700" : "text-rose-700"
                  }`}
                >
                  {formatGBP(summary.projectedMarginPence, { showSign: true, whole: true })}
                </td>
                <td
                  className={`whitespace-nowrap py-2 pl-2 pr-3 text-right font-mono font-bold tabular-nums print:py-1 print:pr-2 ${
                    summary.projectedMarginPence >= 0 ? "text-emerald-700" : "text-rose-700"
                  }`}
                >
                  {formatPercent(summary.projectedMarginBps, 2, { showSign: true })}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </section>

      {/* Subtle Report Footer / Sign-off */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2 text-[10.5px] text-slate-400 print:mt-2 print:pt-1.5 print:text-[9px]">
        <p>
          All figures in GBP (£), excluding VAT unless stated. Pending variations ({summary.totalPendingCount} items,{" "}
          {formatGBP(summary.totalPendingVariationsPence, { showSign: true })}) are excluded from Revised Contract Value.
        </p>
        <p className="whitespace-nowrap font-medium text-slate-500">
          Commercial Review: ______________________ &nbsp;&nbsp; Date: ______________
        </p>
      </div>
    </div>
  );
}
