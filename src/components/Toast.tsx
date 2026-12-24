"use client";

import React from "react";
import { CheckCircle2 } from "lucide-react";

interface ToastProps {
  message: string | null;
}

export function Toast({ message }: ToastProps) {
  if (!message) return null;
  return (
    <div className="no-print pointer-events-none fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-lg border border-slate-800 bg-slate-900 px-3.5 py-2 text-[12.5px] font-medium text-white shadow-lg">
      <CheckCircle2 className="h-4 w-4 text-emerald-400" />
      <span>{message}</span>
    </div>
  );
}
