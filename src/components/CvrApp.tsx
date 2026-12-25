"use client";

import React, { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { ExecutiveSnapshot } from "@/components/ExecutiveSnapshot";
import { KpiStrip } from "@/components/KpiStrip";
import { LedgerView } from "@/components/LedgerView";
import { ProjectHeader } from "@/components/ProjectHeader";
import { Toast, type ToastTone } from "@/components/Toast";
import { VariationDrawer } from "@/components/VariationDrawer";
import { computeProjectSummary } from "@/lib/calculations";
import { exportProjectToCsv } from "@/lib/csv";
import { consumeRecoveryNotice, useCvrStore } from "@/store/useCvrStore";
import type { ActiveView } from "@/types/cvr";

function useHydrated(): boolean {
  return useSyncExternalStore(
    (callback) => useCvrStore.persist.onFinishHydration(callback),
    () => useCvrStore.persist.hasHydrated(),
    () => false
  );
}

export function CvrApp() {
  const hydrated = useHydrated();
  const [activeView, setActiveView] = useState<ActiveView>("ledger");
  const [drawerPackageId, setDrawerPackageId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; tone: ToastTone } | null>(null);
  const [pendingPrint, setPendingPrint] = useState(false);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const projects = useCvrStore((s) => s.projects);
  const activeProjectId = useCvrStore((s) => s.activeProjectId);
  const setActiveProject = useCvrStore((s) => s.setActiveProject);
  const createProject = useCvrStore((s) => s.createProject);
  const deleteProject = useCvrStore((s) => s.deleteProject);
  const updateProjectMeta = useCvrStore((s) => s.updateProjectMeta);
  const addPackage = useCvrStore((s) => s.addPackage);
  const updatePackage = useCvrStore((s) => s.updatePackage);
  const deletePackage = useCvrStore((s) => s.deletePackage);
  const duplicatePackage = useCvrStore((s) => s.duplicatePackage);
  const addVariation = useCvrStore((s) => s.addVariation);
  const updateVariation = useCvrStore((s) => s.updateVariation);
  const deleteVariation = useCvrStore((s) => s.deleteVariation);
  const resetSampleData = useCvrStore((s) => s.resetSampleData);

  const activeProject = useMemo(
    () => projects.find((p) => p.id === activeProjectId) ?? projects[0],
    [projects, activeProjectId]
  );

  const summary = useMemo(
    () => computeProjectSummary(activeProject),
    [activeProject]
  );

  const drawerPackage = useMemo(
    () => activeProject.packages.find((p) => p.id === drawerPackageId) ?? null,
    [activeProject, drawerPackageId]
  );

  const showToast = (message: string, tone: ToastTone = "success") => {
    setToast({ message, tone });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), tone === "success" ? 2600 : 3800);
  };

  useEffect(() => {
    if (!hydrated) return;
    const notice = consumeRecoveryNotice();
    if (notice) {
      const id = setTimeout(() => {
        setToast({
          message: `Storage recovered: ${notice} Loaded default sample project.`,
          tone: "warning",
        });
        if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
        toastTimerRef.current = setTimeout(() => setToast(null), 5000);
      }, 0);
      return () => clearTimeout(id);
    }
  }, [hydrated]);

  const handleExportCsv = () => {
    exportProjectToCsv(activeProject);
    showToast("Exported CVR & Variation Register to CSV");
  };

  useEffect(() => {
    if (!pendingPrint || activeView !== "snapshot" || !hydrated) return;

    let cancelled = false;
    let timerId: ReturnType<typeof setTimeout> | null = null;
    let rafId1 = 0;
    let rafId2 = 0;

    // Wait two animation frames after React commits the Snapshot view & latest data
    // so Recharts ResponsiveContainer finishes measuring and rendering its SVG.
    rafId1 = requestAnimationFrame(() => {
      rafId2 = requestAnimationFrame(() => {
        timerId = setTimeout(() => {
          if (cancelled) return;
          setPendingPrint(false);
          window.print();
        }, 80);
      });
    });

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId1);
      cancelAnimationFrame(rafId2);
      if (timerId) clearTimeout(timerId);
    };
  }, [pendingPrint, activeView, hydrated, activeProject.updatedAt]);

  const handleExportPdf = () => {
    setDrawerPackageId(null);
    if (activeView !== "snapshot") {
      setActiveView("snapshot");
    }
    setPendingPrint(true);
  };

  const handleDeletePackage = (packageId: string) => {
    if (drawerPackageId === packageId) setDrawerPackageId(null);
    deletePackage(packageId);
    showToast("Trade package removed");
  };

  const handleReset = () => {
    setDrawerPackageId(null);
    resetSampleData();
    showToast("Sample UK construction projects restored");
  };

  if (!hydrated) {
    return (
      <div className="min-h-screen bg-[#F8FAFC]">
        <div className="h-[72px] border-b border-slate-200 bg-white" />
        <main className="mx-auto max-w-[1600px] px-4 py-6 sm:px-6">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
            {Array.from({ length: 5 }).map((_, i) => (
              <div
                key={i}
                className="h-[92px] animate-pulse rounded-xl border border-slate-200 bg-white"
              />
            ))}
          </div>
          <div className="mt-6 h-[380px] animate-pulse rounded-xl border border-slate-200 bg-white" />
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 print:bg-white">
      <ProjectHeader
        projects={projects}
        activeProject={activeProject}
        activeView={activeView}
        onChangeView={setActiveView}
        onSelectProject={(id) => {
          setDrawerPackageId(null);
          setActiveProject(id);
        }}
        onCreateProject={() => {
          setDrawerPackageId(null);
          createProject();
          showToast("Created new project");
        }}
        onDeleteProject={(id) => {
          setDrawerPackageId(null);
          deleteProject(id);
          showToast("Project deleted");
        }}
        onResetSampleData={handleReset}
        onUpdateMeta={updateProjectMeta}
        onExportCsv={handleExportCsv}
        onExportPdf={handleExportPdf}
        onNotice={showToast}
      />

      <main className="mx-auto max-w-[1600px] px-4 py-5 sm:px-6 print:max-w-none print:p-0">
        {activeView === "ledger" ? (
          <div className="space-y-5">
            <KpiStrip summary={summary} />
            <LedgerView
              summary={summary}
              onAddPackage={addPackage}
              onUpdatePackage={updatePackage}
              onDeletePackage={handleDeletePackage}
              onDuplicatePackage={duplicatePackage}
              onOpenVariations={(id) => setDrawerPackageId(id)}
              onNotice={showToast}
            />
          </div>
        ) : (
          <ExecutiveSnapshot project={activeProject} summary={summary} />
        )}
      </main>

      <VariationDrawer
        key={drawerPackage?.id ?? "closed"}
        pkg={drawerPackage}
        onClose={() => setDrawerPackageId(null)}
        onNotice={showToast}
        onAddVariation={addVariation}
        onUpdateVariation={updateVariation}
        onDeleteVariation={deleteVariation}
      />

      <Toast message={toast?.message ?? null} tone={toast?.tone ?? "success"} />
    </div>
  );
}
