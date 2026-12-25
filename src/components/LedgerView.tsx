"use client";

import React, { useCallback, useRef } from "react";
import {
  Copy,
  Layers,
  Plus,
  Trash2,
  AlertCircle,
  AlertTriangle,
  Keyboard,
} from "lucide-react";
import { EditableCell } from "@/components/EditableCell";
import { formatGBP, formatGBPCompact, formatPercent } from "@/lib/money";
import type { ProjectSummary, TradePackage } from "@/types/cvr";

interface LedgerViewProps {
  summary: ProjectSummary;
  onAddPackage: () => string;
  onUpdatePackage: (
    packageId: string,
    patch: Partial<
      Pick<
        TradePackage,
        "code" | "name" | "subcontractor" | "originalValuePence" | "percentCompleteBps" | "ctdPence" | "ctcPence"
      >
    >
  ) => void;
  onDeletePackage: (packageId: string) => void;
  onDuplicatePackage: (packageId: string) => void;
  onOpenVariations: (packageId: string) => void;
  onNotice?: (message: string, tone: "warning" | "error") => void;
}

// Editable column indices within each row:
// 0 = Code, 1 = Trade Package, 2 = Original Value, 3 = % Complete, 4 = CTD, 5 = CTC
const EDITABLE_COLS = 6;

export function LedgerView({
  summary,
  onAddPackage,
  onUpdatePackage,
  onDeletePackage,
  onDuplicatePackage,
  onOpenVariations,
  onNotice,
}: LedgerViewProps) {
  const tableRef = useRef<HTMLTableElement>(null);
  const rowCount = summary.packages.length;

  const focusCell = useCallback((row: number, col: number, startEditing: boolean) => {
    const container = tableRef.current;
    if (!container) return;
    const selector = `[data-cell-key="${row}:${col}"]`;
    const btn = container.querySelector<HTMLButtonElement>(selector);
    if (btn) {
      btn.focus();
      if (startEditing) {
        btn.click();
      }
    }
  }, []);

  const handleNavigate = useCallback(
    (row: number, col: number, deltaRow: number, deltaCol: number, startEditing: boolean) => {
      let nextRow = row + deltaRow;
      let nextCol = col + deltaCol;

      if (nextCol >= EDITABLE_COLS) {
        nextCol = 0;
        nextRow += 1;
      } else if (nextCol < 0) {
        nextCol = EDITABLE_COLS - 1;
        nextRow -= 1;
      }

      if (nextRow < 0 || nextRow >= rowCount) {
        // Stay on boundary cell cleanly
        requestAnimationFrame(() => focusCell(row, col, false));
        return;
      }

      requestAnimationFrame(() => focusCell(nextRow, nextCol, startEditing));
    },
    [focusCell, rowCount]
  );

  const handleAddAndFocus = () => {
    onAddPackage();
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        focusCell(rowCount, 1, true);
      });
    });
  };

  return (
    <div className="space-y-3">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <h2 className="text-[13px] font-semibold text-slate-900">
            Trade Package Ledger
          </h2>
          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 tabular-nums">
            {summary.packages.length} {summary.packages.length === 1 ? "package" : "packages"}
          </span>
          {summary.totalPendingCount > 0 && (
            <span className="hidden items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-medium text-amber-700 ring-1 ring-inset ring-amber-200 sm:inline-flex">
              <AlertCircle className="h-3 w-3" />
              {summary.totalPendingCount} pending VO
              {summary.totalPendingCount > 1 ? "s" : ""} (
              <span className="font-mono tabular-nums">
                {formatGBP(summary.totalPendingVariationsPence, { showSign: true, whole: true })}
              </span>{" "}
              risk/opp)
            </span>
          )}
        </div>

        <div className="flex items-center gap-3">
          <span className="hidden items-center gap-1.5 text-[11px] text-slate-400 md:inline-flex">
            <Keyboard className="h-3.5 w-3.5" />
            <span>
              <kbd className="rounded border border-slate-200 bg-white px-1 py-0.2 font-mono text-[10px] text-slate-500">
                Tab
              </kbd>{" "}
              next cell ·{" "}
              <kbd className="rounded border border-slate-200 bg-white px-1 py-0.2 font-mono text-[10px] text-slate-500">
                Enter
              </kbd>{" "}
              next row · accepts <code className="font-mono text-slate-500">k</code>/<code className="font-mono text-slate-500">m</code>
            </span>
          </span>

          <button
            type="button"
            onClick={handleAddAndFocus}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-[12px] font-medium text-slate-800 shadow-2xs transition-colors hover:border-slate-400 hover:bg-slate-50"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Package
          </button>
        </div>
      </div>

      {/* High-density Editable Ledger Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
        <div className="table-scroll overflow-x-auto">
          <table ref={tableRef} className="w-full min-w-[1300px] border-collapse text-left">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/90 text-[10.5px] font-semibold uppercase tracking-wider text-slate-500">
                <th className="w-[72px] py-2.5 pl-3 pr-1">Code</th>
                <th className="min-w-[210px] px-2 py-2.5">Trade Package</th>
                <th className="w-[128px] px-2 py-2.5 text-right whitespace-nowrap">Original Value</th>
                <th
                  title="Approved Variations (included in Revised Value)"
                  className="w-[168px] min-w-[168px] cursor-help px-2 py-2.5 text-right whitespace-nowrap underline decoration-slate-300 decoration-dotted underline-offset-2"
                >
                  Approved VOs
                </th>
                <th className="w-[128px] bg-slate-100/60 px-2.5 py-2.5 text-right whitespace-nowrap text-slate-700">
                  Revised Value
                </th>
                <th className="w-[82px] px-2 py-2.5 text-right whitespace-nowrap">% Complete</th>
                <th
                  title="Gross Valuation to Date (% Complete × Revised Value)"
                  className="w-[126px] cursor-help bg-slate-100/60 px-2.5 py-2.5 text-right whitespace-nowrap text-slate-700 underline decoration-slate-300 decoration-dotted underline-offset-2"
                >
                  Gross Val.
                </th>
                <th
                  title="Cost to Date (actual costs incurred)"
                  className="w-[124px] cursor-help px-2 py-2.5 text-right whitespace-nowrap underline decoration-slate-300 decoration-dotted underline-offset-2"
                >
                  Cost to Date
                </th>
                <th
                  title="Cost to Complete (forecast remaining cost)"
                  className="w-[124px] cursor-help px-2 py-2.5 text-right whitespace-nowrap underline decoration-slate-300 decoration-dotted underline-offset-2"
                >
                  Cost to Complete
                </th>
                <th
                  title="Forecast Final Cost (CTD + CTC)"
                  className="w-[128px] cursor-help bg-slate-100/60 px-2.5 py-2.5 text-right whitespace-nowrap text-slate-700 underline decoration-slate-300 decoration-dotted underline-offset-2"
                >
                  Forecast Final
                </th>
                <th className="w-[148px] min-w-[148px] px-3 py-2.5 text-right whitespace-nowrap">Variance £</th>
                <th className="w-[64px] min-w-[64px] max-w-[64px] py-2.5 pr-2" />
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {summary.packages.length === 0 ? (
                <tr>
                  <td colSpan={12} className="px-6 py-12 text-center">
                    <p className="text-[13px] font-medium text-slate-600">
                      No trade packages yet.
                    </p>
                    <p className="mt-1 text-[12px] text-slate-400">
                      Add your first package to start tracking CVR and interim valuation.
                    </p>
                    <button
                      type="button"
                      onClick={handleAddAndFocus}
                      className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-[12px] font-medium text-white hover:bg-slate-800"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add Package
                    </button>
                  </td>
                </tr>
              ) : (
                summary.packages.map((pkg, rowIndex) => {
                  const isSaving = pkg.variancePence >= 0;
                  const pct = Math.min(100, Math.max(0, pkg.percentCompleteBps / 100));

                  return (
                    <tr
                      key={pkg.id}
                      className="group transition-colors hover:bg-slate-50/70"
                    >
                      {/* Col 0: Code */}
                      <td className="py-1.5 pl-2 pr-0.5 align-middle">
                        <EditableCell
                          mode="text"
                          value={pkg.code}
                          rowIndex={rowIndex}
                          colIndex={0}
                          onNavigate={handleNavigate}
                          mono
                          onCommit={(val) =>
                            onUpdatePackage(pkg.id, { code: String(val).trim() || pkg.code })
                          }
                          ariaLabel={`Package code row ${rowIndex + 1}`}
                          className="font-medium text-slate-500"
                        />
                      </td>

                      {/* Col 1: Trade Package */}
                      <td className="px-0.5 py-1.5 align-middle">
                        <EditableCell
                          mode="text"
                          value={pkg.name}
                          rowIndex={rowIndex}
                          colIndex={1}
                          onNavigate={handleNavigate}
                          onCommit={(val) =>
                            onUpdatePackage(pkg.id, { name: String(val).trim() || "Untitled Package" })
                          }
                          ariaLabel={`Trade package name row ${rowIndex + 1}`}
                          className="font-medium text-slate-900"
                        />
                      </td>

                      {/* Col 2: Original Value */}
                      <td className="px-0.5 py-1.5 align-middle">
                        <EditableCell
                          mode="currency"
                          value={pkg.originalValuePence}
                          rowIndex={rowIndex}
                          colIndex={2}
                          onNavigate={handleNavigate}
                          onNotice={onNotice}
                          onCommit={(val) =>
                            onUpdatePackage(pkg.id, { originalValuePence: Number(val) })
                          }
                          ariaLabel={`Original value for ${pkg.name}`}
                          className="text-slate-700"
                        />
                      </td>

                      {/* Approved Variations (clickable to open Variation Drawer) */}
                      <td className="w-[168px] min-w-[168px] px-1.5 py-1.5 text-right align-middle">
                        <button
                          type="button"
                          onClick={() => onOpenVariations(pkg.id)}
                          title={`Open variation register for ${pkg.name}`}
                          className="inline-flex w-full items-center justify-end gap-1.5 whitespace-nowrap rounded-md border border-transparent px-2 py-1 text-right font-mono text-[12.5px] tabular-nums transition-all hover:border-slate-200 hover:bg-white hover:shadow-2xs"
                        >
                          {pkg.pendingCount > 0 && (
                            <span
                              title={`${pkg.pendingCount} pending variation(s): ${formatGBP(pkg.pendingVariationsPence, { showSign: true })}`}
                              className="inline-flex shrink-0 items-center rounded bg-amber-50 px-1 py-0.5 font-sans text-[10px] font-semibold text-amber-700 ring-1 ring-inset ring-amber-200"
                            >
                              {pkg.pendingCount}P
                            </span>
                          )}
                          <span
                            className={`whitespace-nowrap ${
                              pkg.approvedVariationsPence > 0
                                ? "font-medium text-slate-800"
                                : pkg.approvedVariationsPence < 0
                                ? "font-medium text-emerald-700"
                                : "text-slate-400"
                            }`}
                          >
                            {pkg.approvedVariationsPence === 0
                              ? "£0.00"
                              : formatGBP(pkg.approvedVariationsPence, { showSign: true })}
                          </span>
                          <Layers className="h-3 w-3 shrink-0 text-slate-300 transition-colors group-hover:text-slate-500" />
                        </button>
                      </td>

                      {/* Revised Value (auto) */}
                      <td
                        className={`px-2.5 py-1.5 text-right font-mono text-[12.5px] font-semibold tabular-nums align-middle whitespace-nowrap ${
                          pkg.revisedValuePence < 0
                            ? "bg-rose-50/70 text-rose-700"
                            : "bg-slate-50/70 text-slate-900"
                        }`}
                      >
                        {pkg.revisedValuePence < 0 ? (
                          <span
                            title="Warning: Approved omissions exceed Original Value — Revised Value is negative"
                            className="inline-flex items-center justify-end gap-1 rounded bg-rose-100/90 px-1.5 py-0.5 text-rose-800 ring-1 ring-inset ring-rose-300"
                          >
                            <AlertTriangle className="h-3 w-3 shrink-0 text-rose-600" />
                            <span>{formatGBP(pkg.revisedValuePence)}</span>
                          </span>
                        ) : (
                          formatGBP(pkg.revisedValuePence)
                        )}
                      </td>

                      {/* Col 3: % Complete */}
                      <td className="px-0.5 py-1.5 align-middle">
                        <div className="relative">
                          <EditableCell
                            mode="percent"
                            value={pkg.percentCompleteBps}
                            rowIndex={rowIndex}
                            colIndex={3}
                            onNavigate={handleNavigate}
                            onNotice={onNotice}
                            displayText={formatPercent(pkg.percentCompleteBps, 1)}
                            onCommit={(val) =>
                              onUpdatePackage(pkg.id, { percentCompleteBps: Number(val) })
                            }
                            ariaLabel={`% Complete for ${pkg.name}`}
                            className="text-slate-800"
                          />
                          <div className="mx-2 mt-0.5 h-1 overflow-hidden rounded-full bg-slate-100">
                            <div
                              className="h-full rounded-full bg-slate-800 transition-all duration-200"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      </td>

                      {/* Gross Valuation (auto) */}
                      <td className="bg-slate-50/70 px-2.5 py-1.5 text-right font-mono text-[12.5px] font-medium text-slate-800 tabular-nums align-middle">
                        {formatGBP(pkg.grossValuationPence)}
                      </td>

                      {/* Col 4: Cost to Date (CTD) */}
                      <td className="px-0.5 py-1.5 align-middle">
                        <EditableCell
                          mode="currency"
                          value={pkg.ctdPence}
                          rowIndex={rowIndex}
                          colIndex={4}
                          onNavigate={handleNavigate}
                          onNotice={onNotice}
                          onCommit={(val) =>
                            onUpdatePackage(pkg.id, { ctdPence: Number(val) })
                          }
                          ariaLabel={`Cost to date for ${pkg.name}`}
                          className="text-slate-700"
                        />
                      </td>

                      {/* Col 5: Cost to Complete (CTC) */}
                      <td className="px-0.5 py-1.5 align-middle">
                        <EditableCell
                          mode="currency"
                          value={pkg.ctcPence}
                          rowIndex={rowIndex}
                          colIndex={5}
                          onNavigate={handleNavigate}
                          onNotice={onNotice}
                          onCommit={(val) =>
                            onUpdatePackage(pkg.id, { ctcPence: Number(val) })
                          }
                          ariaLabel={`Cost to complete for ${pkg.name}`}
                          className="text-slate-700"
                        />
                      </td>

                      {/* Forecast Final Cost (auto) */}
                      <td className="bg-slate-50/70 px-2.5 py-1.5 text-right font-mono text-[12.5px] font-semibold text-slate-900 tabular-nums align-middle">
                        {formatGBP(pkg.forecastFinalCostPence)}
                      </td>

                      {/* Variance £ (auto, color-coded) */}
                      <td className="w-[148px] min-w-[148px] px-3 py-1.5 text-right align-middle whitespace-nowrap">
                        <div className="flex flex-col items-end">
                          <span
                            className={`inline-flex items-center whitespace-nowrap rounded-md px-2 py-0.5 font-mono text-[12px] font-semibold tabular-nums ${
                              pkg.variancePence === 0
                                ? "bg-slate-100 text-slate-600"
                                : isSaving
                                ? "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200/70"
                                : "bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-200/70"
                            }`}
                          >
                            {formatGBP(pkg.variancePence, { showSign: true })}
                          </span>
                          <span
                            className={`mt-0.5 whitespace-nowrap font-mono text-[10px] tabular-nums ${
                              pkg.variancePence === 0
                                ? "text-slate-400"
                                : isSaving
                                ? "text-emerald-600/80"
                                : "text-rose-600/80"
                            }`}
                          >
                            {formatPercent(pkg.marginBps, 1, { showSign: true })}
                          </span>
                        </div>
                      </td>

                      {/* Row Actions */}
                      <td className="w-[64px] min-w-[64px] max-w-[64px] py-1.5 pr-2 text-right align-middle">
                        <div className="flex w-full items-center justify-end gap-0.5 pointer-events-none opacity-0 transition-opacity group-hover:pointer-events-auto group-hover:opacity-100 focus-within:pointer-events-auto focus-within:opacity-100">
                          <button
                            type="button"
                            onClick={() => onDuplicatePackage(pkg.id)}
                            title="Duplicate package"
                            className="shrink-0 rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeletePackage(pkg.id)}
                            title="Delete package"
                            className="shrink-0 rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>

            {/* Totals Footer */}
            {summary.packages.length > 0 && (
              <tfoot>
                <tr className="border-t-2 border-slate-200 bg-slate-50 font-semibold text-slate-900">
                  <td className="py-2.5 pl-3 pr-1 font-mono text-[11px] uppercase tracking-wider text-slate-500">
                    TOT
                  </td>
                  <td className="px-2 py-2.5 text-[12.5px]">Project Totals</td>
                  <td className="px-2.5 py-2.5 text-right font-mono text-[12.5px] tabular-nums">
                    {formatGBP(summary.totalOriginalValuePence)}
                  </td>
                  <td className="w-[168px] min-w-[168px] px-2.5 py-2.5 text-right font-mono text-[12.5px] tabular-nums whitespace-nowrap">
                    <div className="flex flex-col items-end">
                      <span className="whitespace-nowrap">
                        {formatGBP(summary.totalApprovedVariationsPence, { showSign: true })}
                      </span>
                      {summary.totalPendingCount > 0 && (
                        <span className="font-sans text-[10px] font-medium text-amber-700 whitespace-nowrap">
                          Pend: {formatGBPCompact(summary.totalPendingVariationsPence)}
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="bg-slate-100/90 px-2.5 py-2.5 text-right font-mono text-[12.5px] tabular-nums">
                    {formatGBP(summary.totalRevisedValuePence)}
                  </td>
                  <td className="px-2.5 py-2.5 text-right font-mono text-[12.5px] tabular-nums">
                    {formatPercent(summary.overallPercentCompleteBps, 1)}
                  </td>
                  <td className="bg-slate-100/90 px-2.5 py-2.5 text-right font-mono text-[12.5px] tabular-nums">
                    {formatGBP(summary.totalGrossValuationPence)}
                  </td>
                  <td className="px-2.5 py-2.5 text-right font-mono text-[12.5px] tabular-nums">
                    {formatGBP(summary.totalCtdPence)}
                  </td>
                  <td className="px-2.5 py-2.5 text-right font-mono text-[12.5px] tabular-nums">
                    {formatGBP(summary.totalCtcPence)}
                  </td>
                  <td className="bg-slate-100/90 px-2.5 py-2.5 text-right font-mono text-[12.5px] tabular-nums">
                    {formatGBP(summary.totalForecastFinalCostPence)}
                  </td>
                  <td className="w-[148px] min-w-[148px] px-3 py-2.5 text-right whitespace-nowrap">
                    <div className="flex flex-col items-end">
                      <span
                        className={`whitespace-nowrap font-mono text-[12.5px] font-bold tabular-nums ${
                          summary.projectedMarginPence >= 0 ? "text-emerald-700" : "text-rose-700"
                        }`}
                      >
                        {formatGBP(summary.projectedMarginPence, { showSign: true })}
                      </span>
                      <span
                        className={`whitespace-nowrap font-mono text-[10px] font-medium tabular-nums ${
                          summary.projectedMarginPence >= 0 ? "text-emerald-600" : "text-rose-600"
                        }`}
                      >
                        {formatPercent(summary.projectedMarginBps, 2, { showSign: true })} margin
                      </span>
                    </div>
                  </td>
                  <td className="w-[64px] min-w-[64px] max-w-[64px] pr-2" />
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>

      {/* Compact Interim Valuation Reconciliation Bar under Ledger */}
      <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200/90 bg-white px-6 py-3.5 sm:grid-cols-5 sm:items-center sm:gap-6">
        <div className="pl-1">
          <p className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-400">
            Gross Valuation
          </p>
          <p className="mt-0.5 font-mono text-[13.5px] font-semibold text-slate-900 tabular-nums">
            {formatGBP(summary.totalGrossValuationPence)}
          </p>
        </div>
        <div className="sm:border-l sm:border-slate-100 sm:pl-6">
          <p className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-400">
            Less Retention ({formatPercent(summary.retentionBps, 1)})
          </p>
          <p className="mt-0.5 font-mono text-[13.5px] font-medium text-slate-700 tabular-nums">
            {formatGBP(-summary.retentionPence)}
          </p>
        </div>
        <div className="sm:border-l sm:border-slate-100 sm:pl-6">
          <p className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-400">
            Net Valuation
          </p>
          <p className="mt-0.5 font-mono text-[13.5px] font-semibold text-slate-900 tabular-nums">
            {formatGBP(summary.netValuationPence)}
          </p>
        </div>
        <div className="sm:border-l sm:border-slate-100 sm:pl-6">
          <p className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-400">
            Less Prev. Certified
          </p>
          <p className="mt-0.5 font-mono text-[13.5px] font-medium text-slate-700 tabular-nums">
            {formatGBP(-summary.previouslyCertifiedPence)}
          </p>
        </div>
        <div className="sm:border-l sm:border-slate-200 sm:pl-6">
          <p className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-500">
            Net Due This Month
          </p>
          <p
            className={`mt-0.5 font-mono text-[14.5px] font-bold tabular-nums ${
              summary.netPaymentDuePence >= 0 ? "text-slate-900" : "text-rose-700"
            }`}
          >
            {formatGBP(summary.netPaymentDuePence)}
          </p>
        </div>
      </div>
    </div>
  );
}
