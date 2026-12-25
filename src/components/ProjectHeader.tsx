"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Building2,
  ChevronDown,
  Download,
  FileSpreadsheet,
  FolderPlus,
  Printer,
  RotateCcw,
  Table2,
  Trash2,
  Check,
  FileBarChart2,
} from "lucide-react";
import { EditableCell } from "@/components/EditableCell";
import { formatGBP, formatPercent } from "@/lib/money";
import type { ActiveView, CvrProject } from "@/types/cvr";

interface ProjectHeaderProps {
  projects: CvrProject[];
  activeProject: CvrProject;
  activeView: ActiveView;
  onChangeView: (view: ActiveView) => void;
  onSelectProject: (projectId: string) => void;
  onCreateProject: () => void;
  onDeleteProject: (projectId: string) => void;
  onResetSampleData: () => void;
  onUpdateMeta: (
    patch: Partial<
      Pick<
        CvrProject,
        "name" | "client" | "projectRef" | "valuationPeriod" | "retentionBps" | "previouslyCertifiedPence"
      >
    >
  ) => void;
  onExportCsv: () => void;
  onExportPdf: () => void;
  onNotice?: (message: string, tone: "warning" | "error") => void;
}

export function ProjectHeader({
  projects,
  activeProject,
  activeView,
  onChangeView,
  onSelectProject,
  onCreateProject,
  onDeleteProject,
  onResetSampleData,
  onUpdateMeta,
  onExportCsv,
  onExportPdf,
  onNotice,
}: ProjectHeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  return (
    <header className="no-print sticky top-0 z-30 border-b border-slate-200/90 bg-white/95 backdrop-blur-md">
      <div className="mx-auto max-w-[1600px] px-4 sm:px-6">
        {/* Top Row: Brand, Project Switcher / Editable Title, View Toggle, Exports */}
        <div className="flex flex-wrap items-center justify-between gap-3 py-2.5">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            {/* Compact Brand Mark */}
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-900 text-white shadow-sm">
              <FileSpreadsheet className="h-4 w-4" />
            </div>

            {/* Project Name + Switcher */}
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <div className="min-w-0 w-auto max-w-[580px]">
                  <EditableCell
                    mode="text"
                    value={activeProject.name}
                    onCommit={(val) =>
                      onUpdateMeta({ name: String(val).trim() || "Untitled Project" })
                    }
                    ariaLabel="Project Name"
                    className="-ml-2 py-0.5 text-[15px] font-semibold tracking-tight text-slate-900 hover:bg-slate-100"
                    inputClassName="min-w-[320px] sm:min-w-[420px] text-[15px] font-semibold tracking-tight"
                  />
                </div>

                {/* Project Switcher Menu */}
                <div ref={menuRef} className="relative">
                  <button
                    type="button"
                    onClick={() => setMenuOpen((o) => !o)}
                    aria-label="Switch or manage projects"
                    className="flex h-7 items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 text-[11px] font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
                  >
                    <Building2 className="h-3 w-3" />
                    <span className="hidden sm:inline">Projects</span>
                    <ChevronDown className="h-3 w-3" />
                  </button>

                  {menuOpen && (
                    <div className="absolute left-0 top-9 z-50 w-72 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg ring-1 ring-slate-900/5">
                      <div className="border-b border-slate-100 px-3 py-2">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                          Saved Projects ({projects.length})
                        </p>
                      </div>
                      <div className="max-h-60 overflow-y-auto py-1">
                        {projects.map((p) => {
                          const isActive = p.id === activeProject.id;
                          return (
                            <div
                              key={p.id}
                              className={`group flex items-center justify-between gap-2 px-3 py-2 transition-colors ${
                                isActive ? "bg-slate-50" : "hover:bg-slate-50/70"
                              }`}
                            >
                              <button
                                type="button"
                                onClick={() => {
                                  onSelectProject(p.id);
                                  setMenuOpen(false);
                                }}
                                className="flex min-w-0 flex-1 items-start gap-2 text-left"
                              >
                                <Check
                                  className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                                    isActive ? "text-emerald-600" : "text-transparent"
                                  }`}
                                />
                                <div className="min-w-0">
                                  <p className="truncate text-[12.5px] font-medium text-slate-900">
                                    {p.name}
                                  </p>
                                  <p className="truncate text-[11px] text-slate-500">
                                    {p.valuationPeriod} · {p.packages.length} packages
                                  </p>
                                </div>
                              </button>
                              {projects.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() => onDeleteProject(p.id)}
                                  title="Delete project"
                                  className="rounded p-1 text-slate-400 opacity-0 transition-all hover:bg-rose-50 hover:text-rose-600 group-hover:opacity-100"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>
                          );
                        })}
                      </div>
                      <div className="border-t border-slate-100 bg-slate-50/60 p-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            onCreateProject();
                            setMenuOpen(false);
                          }}
                          className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-[12px] font-medium text-slate-700 transition-colors hover:bg-white hover:text-slate-900"
                        >
                          <FolderPlus className="h-3.5 w-3.5 text-slate-500" />
                          New blank project
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onResetSampleData();
                            setMenuOpen(false);
                          }}
                          className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-[12px] font-medium text-slate-600 transition-colors hover:bg-white hover:text-rose-600"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          Reset sample data
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Compact inline editable meta controls */}
              <div className="mt-0.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11.5px] text-slate-500">
                <div className="flex items-center gap-1">
                  <span className="font-medium text-slate-400">Period:</span>
                  <div className="w-[140px]">
                    <EditableCell
                      mode="text"
                      value={activeProject.valuationPeriod}
                      onCommit={(val) =>
                        onUpdateMeta({ valuationPeriod: String(val).trim() || "Val #01" })
                      }
                      ariaLabel="Valuation Period"
                      className="px-1.5 py-0.5 text-[11.5px] font-medium text-slate-700"
                      inputClassName="text-[11.5px] py-0.5 px-1.5"
                    />
                  </div>
                </div>

                <div className="flex items-center gap-1">
                  <span className="font-medium text-slate-400">Retention:</span>
                  <div className="w-[64px]">
                    <EditableCell
                      mode="percent"
                      value={activeProject.retentionBps}
                      displayText={formatPercent(activeProject.retentionBps, 1)}
                      onCommit={(val) => onUpdateMeta({ retentionBps: Number(val) })}
                      onNotice={onNotice}
                      ariaLabel="Retention percentage"
                      minBps={0}
                      maxBps={2500}
                      className="px-1.5 py-0.5 text-[11.5px] font-medium text-slate-700"
                      inputClassName="text-[11.5px] py-0.5 px-1.5"
                    />
                  </div>
                </div>

                <div className="flex items-center gap-1">
                  <span className="font-medium text-slate-400">Prev. Certified:</span>
                  <div className="w-[116px]">
                    <EditableCell
                      mode="currency"
                      value={activeProject.previouslyCertifiedPence}
                      displayText={formatGBP(activeProject.previouslyCertifiedPence)}
                      onCommit={(val) => onUpdateMeta({ previouslyCertifiedPence: Number(val) })}
                      onNotice={onNotice}
                      ariaLabel="Previously Certified amount"
                      className="px-1.5 py-0.5 text-[11.5px] font-medium text-slate-700"
                      inputClassName="text-[11.5px] py-0.5 px-1.5"
                    />
                  </div>
                </div>

                <span className="hidden items-center gap-1.5 text-[11px] text-slate-400 xl:inline-flex">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  Saved locally
                </span>
              </div>
            </div>
          </div>

          {/* Right Controls: View Toggle + Exports */}
          <div className="flex items-center gap-2">
            {/* View Segmented Control */}
            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100/80 p-0.5">
              <button
                type="button"
                onClick={() => onChangeView("ledger")}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[12px] font-medium transition-all ${
                  activeView === "ledger"
                    ? "bg-white text-slate-900 shadow-sm ring-1 ring-slate-900/5"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <Table2 className="h-3.5 w-3.5" />
                <span>Ledger View</span>
              </button>
              <button
                type="button"
                onClick={() => onChangeView("snapshot")}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[12px] font-medium transition-all ${
                  activeView === "snapshot"
                    ? "bg-white text-slate-900 shadow-sm ring-1 ring-slate-900/5"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <FileBarChart2 className="h-3.5 w-3.5" />
                <span>1-Page Executive Snapshot</span>
              </button>
            </div>

            <div className="h-5 w-px bg-slate-200" />

            <button
              type="button"
              onClick={onExportCsv}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[12px] font-medium text-slate-700 shadow-2xs transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900"
            >
              <Download className="h-3.5 w-3.5 text-slate-500" />
              <span className="hidden md:inline">Export CSV</span>
            </button>

            <button
              type="button"
              onClick={onExportPdf}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-[12px] font-medium text-white shadow-2xs transition-colors hover:bg-slate-800"
            >
              <Printer className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Export PDF</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
