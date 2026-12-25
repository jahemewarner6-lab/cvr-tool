"use client";

import React, { useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Plus,
  Trash2,
  X,
  XCircle,
  Clock,
} from "lucide-react";
import { EditableCell } from "@/components/EditableCell";
import { computePackageMetrics } from "@/lib/calculations";
import { formatGBP, parsePoundsToPenceDetailed } from "@/lib/money";
import type { TradePackage, Variation, VariationStatus } from "@/types/cvr";

interface VariationDrawerProps {
  pkg: TradePackage | null;
  onClose: () => void;
  onNotice?: (message: string, tone: "warning" | "error") => void;
  onAddVariation: (
    packageId: string,
    input: { ref?: string; description: string; status: VariationStatus; valuePence: number; notes?: string }
  ) => void;
  onUpdateVariation: (
    packageId: string,
    variationId: string,
    patch: Partial<Pick<Variation, "ref" | "description" | "status" | "valuePence" | "notes">>
  ) => void;
  onDeleteVariation: (packageId: string, variationId: string) => void;
}

const STATUS_OPTIONS: VariationStatus[] = ["Pending", "Approved", "Rejected"];

const STATUS_BADGE_STYLES: Record<VariationStatus, string> = {
  Approved: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  Pending: "bg-amber-50 text-amber-700 ring-amber-200",
  Rejected: "bg-slate-100 text-slate-500 ring-slate-200",
};

export function VariationDrawer({
  pkg,
  onClose,
  onNotice,
  onAddVariation,
  onUpdateVariation,
  onDeleteVariation,
}: VariationDrawerProps) {
  const [refInput, setRefInput] = useState("");
  const [descInput, setDescInput] = useState("");
  const [statusInput, setStatusInput] = useState<VariationStatus>("Pending");
  const [valueInput, setValueInput] = useState("");
  const [notesInput, setNotesInput] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [filter, setFilter] = useState<VariationStatus | "All">("All");

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && pkg) onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [pkg, onClose]);

  if (!pkg) return null;

  const metrics = computePackageMetrics(pkg);
  const visibleVariations =
    filter === "All"
      ? pkg.variations
      : pkg.variations.filter((v) => v.status === filter);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!descInput.trim()) {
      setFormError("Enter a short description for this variation.");
      return;
    }
    const parsed = parsePoundsToPenceDetailed(valueInput.trim() === "" ? "0" : valueInput);
    if (!parsed.ok) {
      setFormError(parsed.message);
      return;
    }
    onAddVariation(pkg.id, {
      ref: refInput,
      description: descInput,
      status: statusInput,
      valuePence: parsed.pence,
      notes: notesInput,
    });
    setRefInput("");
    setDescInput("");
    setValueInput("");
    setNotesInput("");
    setStatusInput("Pending");
    setFormError(null);
  };

  return (
    <div className="no-print fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <button
        type="button"
        aria-label="Close variation drawer"
        onClick={onClose}
        className="fixed inset-0 bg-slate-900/25 backdrop-blur-[1px] transition-opacity"
      />

      {/* Drawer Panel */}
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={`Variation Register for ${pkg.name}`}
        className="relative z-10 flex h-full w-full max-w-[540px] flex-col border-l border-slate-200 bg-white shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-5 py-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-slate-600">
                {pkg.code}
              </span>
              <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                Variation Register
              </span>
            </div>
            <h2 className="mt-1 truncate text-[16px] font-semibold text-slate-900">
              {pkg.name}
            </h2>
            <p className="mt-0.5 text-[12px] text-slate-500">
              Original Sum:{" "}
              <span className="font-mono font-medium text-slate-700 tabular-nums">
                {formatGBP(pkg.originalValuePence)}
              </span>
              {" · "}
              Revised:{" "}
              <span className="font-mono font-semibold text-slate-900 tabular-nums">
                {formatGBP(metrics.revisedValuePence)}
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close drawer"
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Negative Revised Value Warning Banner */}
        {metrics.revisedValuePence < 0 && (
          <div
            role="alert"
            className="flex items-start gap-2.5 border-b border-rose-200 bg-rose-50 px-5 py-2.5 text-[12px] text-rose-800"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
            <div>
              <p className="font-semibold text-rose-900">
                Negative Revised Value Warning
              </p>
              <p className="text-[11.5px] text-rose-700">
                Approved omissions exceed the Original Contract Sum, leaving a Revised Value of{" "}
                <span className="font-mono font-semibold tabular-nums">
                  {formatGBP(metrics.revisedValuePence)}
                </span>
                . Review omission values before issuing this valuation.
              </p>
            </div>
          </div>
        )}

        {/* Summary Cards: Approved (in Revised Value) vs Pending (Risk/Opportunity) */}
        <div className="grid grid-cols-3 gap-2.5 border-b border-slate-100 bg-slate-50/70 px-5 py-3">
          <div className="rounded-lg border border-emerald-200/80 bg-white px-3 py-2">
            <div className="flex items-center gap-1 text-[10.5px] font-semibold uppercase tracking-wider text-emerald-700">
              <CheckCircle2 className="h-3 w-3" />
              Approved
            </div>
            <p className="mt-1 font-mono text-[13.5px] font-semibold text-slate-900 tabular-nums">
              {formatGBP(metrics.approvedVariationsPence, { showSign: metrics.approvedVariationsPence !== 0 })}
            </p>
            <p className="text-[10.5px] text-slate-400">
              {metrics.approvedCount} in Revised Value
            </p>
          </div>

          <div className="rounded-lg border border-amber-200/90 bg-amber-50/40 px-3 py-2">
            <div className="flex items-center gap-1 text-[10.5px] font-semibold uppercase tracking-wider text-amber-700">
              <AlertTriangle className="h-3 w-3" />
              Pending Risk/Opp
            </div>
            <p className="mt-1 font-mono text-[13.5px] font-semibold text-amber-900 tabular-nums">
              {formatGBP(metrics.pendingVariationsPence, { showSign: metrics.pendingVariationsPence !== 0 })}
            </p>
            <p className="text-[10.5px] text-amber-700/80">
              {metrics.pendingCount} excluded from value
            </p>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white px-3 py-2">
            <div className="flex items-center gap-1 text-[10.5px] font-semibold uppercase tracking-wider text-slate-500">
              <XCircle className="h-3 w-3" />
              Rejected
            </div>
            <p className="mt-1 font-mono text-[13.5px] font-medium text-slate-500 tabular-nums">
              {formatGBP(metrics.rejectedVariationsPence)}
            </p>
            <p className="text-[10.5px] text-slate-400">
              {metrics.rejectedCount} item{metrics.rejectedCount === 1 ? "" : "s"}
            </p>
          </div>
        </div>

        {/* Scrollable Variations List */}
        <div className="flex-1 overflow-y-auto px-5 py-4">
          {/* Status Filter Tabs */}
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-[11.5px]">
              {(["All", ...STATUS_OPTIONS] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setFilter(tab)}
                  className={`rounded-md px-2.5 py-1 font-medium transition-colors ${
                    filter === tab
                      ? "bg-white text-slate-900 shadow-2xs"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
            <span className="text-[11px] text-slate-400">
              Click any cell to edit
            </span>
          </div>

          {visibleVariations.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/40 px-4 py-8 text-center">
              <Clock className="mx-auto h-5 w-5 text-slate-300" />
              <p className="mt-2 text-[12.5px] font-medium text-slate-600">
                No {filter === "All" ? "" : filter.toLowerCase() + " "}variations recorded
              </p>
              <p className="mt-0.5 text-[11.5px] text-slate-400">
                Add a CVI, EWN, AI, or VE item below. Use negative values for omissions.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {visibleVariations.map((v) => (
                <div
                  key={v.id}
                  className={`rounded-xl border p-3 transition-colors ${
                    v.status === "Rejected"
                      ? "border-slate-200 bg-slate-50/60 opacity-80"
                      : v.status === "Pending"
                      ? "border-amber-200/80 bg-white"
                      : "border-slate-200 bg-white"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 flex-1 items-center gap-1.5">
                      <div className="w-[88px] shrink-0">
                        <EditableCell
                          mode="text"
                          value={v.ref}
                          mono
                          onCommit={(val) =>
                            onUpdateVariation(pkg.id, v.id, {
                              ref: String(val).trim() || v.ref,
                            })
                          }
                          ariaLabel="Variation reference"
                          className="bg-slate-100/80 px-1.5 py-0.5 text-[11.5px] font-semibold text-slate-700"
                          inputClassName="text-[11.5px] px-1.5 py-0.5"
                        />
                      </div>

                      {/* Quick Status Selector */}
                      <select
                        value={v.status}
                        aria-label={`Status for ${v.ref}`}
                        onChange={(e) =>
                          onUpdateVariation(pkg.id, v.id, {
                            status: e.target.value as VariationStatus,
                          })
                        }
                        className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset outline-none cursor-pointer ${STATUS_BADGE_STYLES[v.status]}`}
                      >
                        {STATUS_OPTIONS.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Value & Delete */}
                    <div className="flex items-center gap-1">
                      <div className="w-[116px]">
                        <EditableCell
                          mode="currency"
                          value={v.valuePence}
                          displayText={formatGBP(v.valuePence, { showSign: true })}
                          onCommit={(val) =>
                            onUpdateVariation(pkg.id, v.id, { valuePence: Number(val) })
                          }
                          onNotice={onNotice}
                          ariaLabel={`Value for ${v.ref}`}
                          className={`px-1.5 py-0.5 text-[12.5px] font-semibold ${
                            v.status === "Rejected"
                              ? "text-slate-400 line-through"
                              : v.valuePence < 0
                              ? "text-emerald-700"
                              : "text-slate-900"
                          }`}
                          inputClassName="text-[12.5px] px-1.5 py-0.5"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => onDeleteVariation(pkg.id, v.id)}
                        title="Delete variation"
                        className="rounded p-1 text-slate-300 transition-colors hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Description */}
                  <div className="mt-1.5">
                    <EditableCell
                      mode="text"
                      value={v.description}
                      onCommit={(val) =>
                        onUpdateVariation(pkg.id, v.id, {
                          description: String(val).trim() || v.description,
                        })
                      }
                      ariaLabel={`Description for ${v.ref}`}
                      className="px-1.5 py-0.5 text-[12.5px] font-medium text-slate-800"
                      inputClassName="text-[12.5px] px-1.5 py-0.5"
                    />
                  </div>

                  {/* Optional notes & date */}
                  <div className="mt-1 flex items-center justify-between gap-2 px-1.5 text-[11px] text-slate-400">
                    <div className="min-w-0 flex-1">
                      <EditableCell
                        mode="text"
                        value={v.notes ?? ""}
                        placeholder="Add note / AI ref..."
                        onCommit={(val) =>
                          onUpdateVariation(pkg.id, v.id, {
                            notes: String(val).trim() || undefined,
                          })
                        }
                        ariaLabel={`Notes for ${v.ref}`}
                        className="-ml-1.5 px-1.5 py-0 text-[11px] text-slate-500"
                        inputClassName="text-[11px] px-1.5 py-0.5"
                      />
                    </div>
                    <span className="shrink-0 font-mono">{v.createdAt}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Add Variation Form */}
        <form
          onSubmit={handleCreate}
          className="border-t border-slate-200 bg-slate-50/90 px-5 py-4"
        >
          <p className="mb-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Add New Variation
          </p>
          <div className="grid grid-cols-12 gap-2">
            <input
              type="text"
              value={refInput}
              onChange={(e) => setRefInput(e.target.value)}
              placeholder="CVI-010"
              className="col-span-3 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-[12px] text-slate-900 placeholder:text-slate-400 outline-none focus:border-slate-400 focus:ring-2 focus:ring-blue-500/20"
            />
            <select
              value={statusInput}
              onChange={(e) => setStatusInput(e.target.value as VariationStatus)}
              className="col-span-4 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-[12px] font-medium text-slate-800 outline-none focus:border-slate-400 focus:ring-2 focus:ring-blue-500/20"
            >
              {STATUS_OPTIONS.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={valueInput}
              onChange={(e) => {
                setValueInput(e.target.value);
                if (formError) setFormError(null);
              }}
              placeholder="£ Value (e.g. 12.5k)"
              className="col-span-5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-right font-mono text-[12px] text-slate-900 placeholder:text-slate-400 outline-none focus:border-slate-400 focus:ring-2 focus:ring-blue-500/20"
            />
            <input
              type="text"
              value={descInput}
              onChange={(e) => {
                setDescInput(e.target.value);
                if (formError) setFormError(null);
              }}
              placeholder="Description (e.g. Additional steelwork connection plates)"
              className="col-span-12 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[12.5px] text-slate-900 placeholder:text-slate-400 outline-none focus:border-slate-400 focus:ring-2 focus:ring-blue-500/20"
            />
            <input
              type="text"
              value={notesInput}
              onChange={(e) => setNotesInput(e.target.value)}
              placeholder="Optional note (e.g. EA Instruction ref, daywork status)"
              className="col-span-8 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[12px] text-slate-700 placeholder:text-slate-400 outline-none focus:border-slate-400 focus:ring-2 focus:ring-blue-500/20"
            />
            <button
              type="submit"
              className="col-span-4 inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-[12px] font-medium text-white transition-colors hover:bg-slate-800"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Item
            </button>
          </div>
          {formError && (
            <p className="mt-2 text-[11.5px] font-medium text-rose-600">{formError}</p>
          )}
        </form>
      </aside>
    </div>
  );
}
