"use client";

import React from "react";
import { AlertCircle, AlertTriangle, CheckCircle2 } from "lucide-react";

export type ToastTone = "success" | "warning" | "error";

interface ToastProps {
  message: string | null;
  tone?: ToastTone;
}

export function Toast({ message, tone = "success" }: ToastProps) {
  if (!message) return null;

  const icon =
    tone === "error" ? (
      <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
    ) : tone === "warning" ? (
      <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400" />
    ) : (
      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
    );

  const borderClass =
    tone === "error"
      ? "border-rose-700/80"
      : tone === "warning"
      ? "border-amber-600/80"
      : "border-slate-800";

  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      aria-live="polite"
      className={`no-print pointer-events-none fixed bottom-5 right-5 z-50 flex max-w-sm items-center gap-2 rounded-lg border ${borderClass} bg-slate-900 px-3.5 py-2 text-[12.5px] font-medium text-white shadow-lg`}
    >
      {icon}
      <span>{message}</span>
    </div>
  );
}
