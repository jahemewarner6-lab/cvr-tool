"use client";

import React from "react";
import { ArrowDownRight, ArrowUpRight, AlertCircle } from "lucide-react";
import { formatGBP, formatPercent } from "@/lib/money";
import type { ProjectSummary } from "@/types/cvr";

interface KpiStripProps {
  summary: ProjectSummary;
  compact?: boolean;
}

export function KpiStrip({ summary, compact = false }: KpiStripProps) {
  const isMarginPositive = summary.projectedMarginPence >= 0;
  const isPaymentPositive = summary.netPaymentDuePence >= 0;
  const ctdRatio =
    summary.totalForecastFinalCostPence > 0
      ? Math.round((summary.totalCtdPence * 10000) / summary.totalForecastFinalCostPence)
      : 0;

  const cardPad = compact ? "px-3 py-2 print:px-2.5 print:py-1.5" : "px-4 py-3.5";
  const valueClass = compact ? "text-[15px] print:text-[14px]" : "text-[19px] sm:text-[20px]";

  return (
    <div
      className={`grid grid-cols-2 lg:grid-cols-5 print:grid-cols-5 ${
        compact ? "gap-2.5 print:gap-2" : "gap-3"
      }`}
    >
      {/* 1. Total Revised Contract Value */}
      <div className={`rounded-xl border border-slate-200/90 bg-white ${cardPad} shadow-[0_1px_2px_rgba(15,23,42,0.03)]`}>
        <div className="flex items-center justify-between gap-1.5">
          <span className="text-[10.5px] font-medium uppercase tracking-wider text-slate-500 whitespace-nowrap print:text-[9px]">
            Revised Contract Value
          </span>
        </div>
        <p className={`mt-1 font-mono ${valueClass} font-semibold tracking-tight text-slate-900 tabular-nums whitespace-nowrap print:mt-0.5`}>
          {formatGBP(summary.totalRevisedValuePence)}
        </p>
        <div className="mt-1 flex items-center justify-between gap-1 text-[10.5px] text-slate-500 whitespace-nowrap print:mt-0.5 print:text-[9.5px]">
          <span className="tabular-nums">
            Orig: {formatGBP(summary.totalOriginalValuePence, { whole: true })}
          </span>
          {summary.totalApprovedVariationsPence !== 0 && (
            <span
              className={`font-mono font-medium tabular-nums ${
                summary.totalApprovedVariationsPence >= 0 ? "text-slate-700" : "text-emerald-600"
              }`}
            >
              {formatGBP(summary.totalApprovedVariationsPence, { showSign: true, whole: true })} VO
            </span>
          )}
        </div>
      </div>

      {/* 2. Total Cost to Date (CTD) */}
      <div className={`rounded-xl border border-slate-200/90 bg-white ${cardPad} shadow-[0_1px_2px_rgba(15,23,42,0.03)]`}>
        <div className="flex items-center justify-between gap-1.5">
          <span className="text-[10.5px] font-medium uppercase tracking-wider text-slate-500 whitespace-nowrap print:text-[9px]">
            Cost to Date (CTD)
          </span>
          <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[9.5px] font-medium text-slate-600 tabular-nums whitespace-nowrap">
            {formatPercent(summary.overallPercentCompleteBps, 0)} val
          </span>
        </div>
        <p className={`mt-1 font-mono ${valueClass} font-semibold tracking-tight text-slate-900 tabular-nums whitespace-nowrap print:mt-0.5`}>
          {formatGBP(summary.totalCtdPence)}
        </p>
        <div className="mt-1 flex items-center justify-between gap-1 text-[10.5px] text-slate-500 whitespace-nowrap print:mt-0.5 print:text-[9.5px]">
          <span className="tabular-nums">
            CTC: {formatGBP(summary.totalCtcPence, { whole: true })}
          </span>
          <span className="font-mono tabular-nums">{formatPercent(ctdRatio, 1)} spent</span>
        </div>
      </div>

      {/* 3. Forecast Final Cost */}
      <div className={`rounded-xl border border-slate-200/90 bg-white ${cardPad} shadow-[0_1px_2px_rgba(15,23,42,0.03)]`}>
        <div className="flex items-center justify-between gap-1.5">
          <span className="text-[10.5px] font-medium uppercase tracking-wider text-slate-500 whitespace-nowrap print:text-[9px]">
            Forecast Final Cost
          </span>
          {summary.totalPendingCount > 0 && (
            <span
              title="Pending variations excluded from Revised Value"
              className="inline-flex items-center gap-0.5 rounded bg-amber-50 px-1.5 py-0.5 text-[9.5px] font-medium text-amber-700 ring-1 ring-inset ring-amber-200/80 whitespace-nowrap"
            >
              <AlertCircle className="h-2.5 w-2.5 shrink-0" />
              {summary.totalPendingCount} pend.
            </span>
          )}
        </div>
        <p className={`mt-1 font-mono ${valueClass} font-semibold tracking-tight text-slate-900 tabular-nums whitespace-nowrap print:mt-0.5`}>
          {formatGBP(summary.totalForecastFinalCostPence)}
        </p>
        <div className="mt-1 flex items-center justify-between gap-1 text-[10.5px] text-slate-500 whitespace-nowrap print:mt-0.5 print:text-[9.5px]">
          <span>
            {summary.overrunPackageCount > 0
              ? `${summary.overrunPackageCount} pkg${summary.overrunPackageCount > 1 ? "s" : ""} overrun`
              : "All on budget"}
          </span>
          <span className="font-mono tabular-nums">
            Risk: {formatGBP(summary.totalPendingVariationsPence, { showSign: true, whole: true })}
          </span>
        </div>
      </div>

      {/* 4. Projected Margin (£ and %) */}
      <div
        className={`rounded-xl border ${cardPad} shadow-[0_1px_2px_rgba(15,23,42,0.03)] ${
          isMarginPositive
            ? "border-emerald-200/80 bg-emerald-50/40"
            : "border-rose-200/80 bg-rose-50/40"
        }`}
      >
        <div className="flex items-center justify-between gap-1.5">
          <span
            className={`text-[10.5px] font-medium uppercase tracking-wider whitespace-nowrap print:text-[9px] ${
              isMarginPositive ? "text-emerald-700" : "text-rose-700"
            }`}
          >
            Projected Margin
          </span>
          <span
            className={`inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums whitespace-nowrap ${
              isMarginPositive
                ? "bg-emerald-100/90 text-emerald-700"
                : "bg-rose-100/90 text-rose-700"
            }`}
          >
            {isMarginPositive ? (
              <ArrowUpRight className="h-3 w-3 shrink-0" />
            ) : (
              <ArrowDownRight className="h-3 w-3 shrink-0" />
            )}
            {formatPercent(summary.projectedMarginBps, 2)}
          </span>
        </div>
        <p
          className={`mt-1 font-mono ${valueClass} font-semibold tracking-tight tabular-nums whitespace-nowrap print:mt-0.5 ${
            isMarginPositive ? "text-emerald-700" : "text-rose-700"
          }`}
        >
          {formatGBP(summary.projectedMarginPence, { showSign: true })}
        </p>
        <div
          className={`mt-1 flex items-center justify-between gap-1 text-[10.5px] whitespace-nowrap print:mt-0.5 print:text-[9.5px] ${
            isMarginPositive ? "text-emerald-700/80" : "text-rose-700/80"
          }`}
        >
          <span>{isMarginPositive ? "Forecast saving" : "Forecast overrun"}</span>
          <span className="font-mono tabular-nums">
            Rev − FFC
          </span>
        </div>
      </div>

      {/* 5. Net Payment Due This Period */}
      <div className={`col-span-2 lg:col-span-1 print:col-span-1 rounded-xl border border-slate-900 bg-slate-900 ${cardPad} text-white shadow-sm`}>
        <div className="flex items-center justify-between gap-1.5">
          <span className="text-[10.5px] font-medium uppercase tracking-wider text-slate-300 whitespace-nowrap print:text-[9px]">
            Net Payment Due
          </span>
          <span className="rounded bg-white/10 px-1.5 py-0.5 text-[9.5px] font-medium text-slate-200 whitespace-nowrap">
            ex. VAT
          </span>
        </div>
        <p
          className={`mt-1 font-mono ${valueClass} font-semibold tracking-tight tabular-nums whitespace-nowrap print:mt-0.5 ${
            isPaymentPositive ? "text-white" : "text-rose-300"
          }`}
        >
          {formatGBP(summary.netPaymentDuePence)}
        </p>
        <div className="mt-1 flex items-center justify-between gap-1 text-[10.5px] text-slate-400 whitespace-nowrap print:mt-0.5 print:text-[9.5px]">
          <span className="tabular-nums">
            Ret: {formatPercent(summary.retentionBps, 1)}
          </span>
          <span className="font-mono tabular-nums">
            inc. VAT: {formatGBP(summary.grossDueIncVatPence, { whole: true })}
          </span>
        </div>
      </div>
    </div>
  );
}
