"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  bpsToInputString,
  formatGBP,
  formatPercent,
  parsePercentToBpsDetailed,
  parsePoundsToPenceDetailed,
  penceToInputString,
} from "@/lib/money";

export type EditableCellMode = "text" | "currency" | "percent";

interface EditableCellProps {
  mode: EditableCellMode;
  value: string | number;
  onCommit: (nextValue: string | number) => void;
  /** Optional callback for user-facing validation/clamping feedback notices. */
  onNotice?: (message: string, tone: "warning" | "error") => void;
  /** Row & column coordinates used for spreadsheet keyboard navigation */
  rowIndex?: number;
  colIndex?: number;
  onNavigate?: (row: number, col: number, deltaRow: number, deltaCol: number, startEditing: boolean) => void;
  align?: "left" | "right" | "center";
  placeholder?: string;
  className?: string;
  inputClassName?: string;
  mono?: boolean;
  /** Display formatter override for read mode */
  displayText?: string;
  ariaLabel?: string;
  minBps?: number;
  maxBps?: number;
}

export function EditableCell({
  mode,
  value,
  onCommit,
  onNotice,
  rowIndex,
  colIndex,
  onNavigate,
  align = mode === "text" ? "left" : "right",
  placeholder = "—",
  className = "",
  inputClassName = "",
  mono = mode !== "text",
  displayText,
  ariaLabel,
  minBps = 0,
  maxBps = 10000,
}: EditableCellProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const [invalid, setInvalid] = useState(false);
  const [rejectedFlash, setRejectedFlash] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const skipBlurRef = useRef(false);
  const seedKeyRef = useRef<string | null>(null);
  const flashTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const valueToDraft = (val: string | number): string => {
    if (mode === "currency") return penceToInputString(Number(val));
    if (mode === "percent") return bpsToInputString(Number(val));
    return String(val);
  };

  useEffect(() => {
    return () => {
      if (flashTimerRef.current) clearTimeout(flashTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (editing && inputRef.current) {
      inputRef.current.focus();
      if (seedKeyRef.current !== null) {
        const len = inputRef.current.value.length;
        inputRef.current.setSelectionRange(len, len);
        seedKeyRef.current = null;
      } else {
        inputRef.current.select();
      }
    }
  }, [editing]);

  const triggerRejectedFlash = () => {
    setRejectedFlash(true);
    if (flashTimerRef.current) clearTimeout(flashTimerRef.current);
    flashTimerRef.current = setTimeout(() => setRejectedFlash(false), 1600);
  };

  const startEditing = (initialDraft?: string) => {
    setInvalid(false);
    if (initialDraft !== undefined) {
      seedKeyRef.current = initialDraft;
      setDraft(initialDraft);
    } else {
      setDraft(valueToDraft(value));
    }
    setEditing(true);
  };

  const commitDraft = (allowRevertOnInvalid = false): boolean => {
    if (mode === "text") {
      const next = draft;
      if (next !== String(value)) onCommit(next);
      setInvalid(false);
      return true;
    }

    if (mode === "currency") {
      const result = parsePoundsToPenceDetailed(draft);
      if (!result.ok) {
        setInvalid(true);
        triggerRejectedFlash();
        onNotice?.(result.message, result.code === "empty" ? "warning" : "error");
        if (allowRevertOnInvalid) {
          setDraft(valueToDraft(value));
          return true;
        }
        return false;
      }
      if (result.pence !== Number(value)) onCommit(result.pence);
      setInvalid(false);
      return true;
    }

    const result = parsePercentToBpsDetailed(draft, minBps, maxBps);
    if (!result.ok) {
      setInvalid(true);
      triggerRejectedFlash();
      onNotice?.(result.message, result.code === "empty" ? "warning" : "error");
      if (allowRevertOnInvalid) {
        setDraft(valueToDraft(value));
        return true;
      }
      return false;
    }
    if (result.clamped) {
      const label =
        ariaLabel?.replace(/ for .*/, "").replace(/ percentage$/i, "") || "Value";
      const limit = result.rawBps > maxBps ? maxBps : minBps;
      onNotice?.(`${label} clamped to ${formatPercent(limit, 1)}`, "warning");
    }
    if (result.bps !== Number(value)) onCommit(result.bps);
    setInvalid(false);
    return true;
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape") {
      e.preventDefault();
      skipBlurRef.current = true;
      setInvalid(false);
      setEditing(false);
      requestAnimationFrame(() => buttonRef.current?.focus());
      return;
    }

    if (e.key === "Tab") {
      const ok = commitDraft(false);
      if (!ok) {
        e.preventDefault();
        return;
      }
      skipBlurRef.current = true;
      setEditing(false);
      if (onNavigate && rowIndex !== undefined && colIndex !== undefined) {
        e.preventDefault();
        onNavigate(rowIndex, colIndex, 0, e.shiftKey ? -1 : 1, true);
      }
      return;
    }

    if (e.key === "Enter") {
      e.preventDefault();
      const ok = commitDraft(false);
      if (!ok) return;
      skipBlurRef.current = true;
      setEditing(false);
      if (onNavigate && rowIndex !== undefined && colIndex !== undefined) {
        onNavigate(rowIndex, colIndex, e.shiftKey ? -1 : 1, 0, false);
      } else {
        requestAnimationFrame(() => buttonRef.current?.focus());
      }
    }
  };

  const handleButtonKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === "Enter" || e.key === "F2") {
      e.preventDefault();
      startEditing();
      return;
    }
    if (e.key === "Tab" && onNavigate && rowIndex !== undefined && colIndex !== undefined) {
      return;
    }
    if (onNavigate && rowIndex !== undefined && colIndex !== undefined) {
      if (e.key === "ArrowRight") {
        e.preventDefault();
        onNavigate(rowIndex, colIndex, 0, 1, false);
        return;
      }
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        onNavigate(rowIndex, colIndex, 0, -1, false);
        return;
      }
      if (e.key === "ArrowDown") {
        e.preventDefault();
        onNavigate(rowIndex, colIndex, 1, 0, false);
        return;
      }
      if (e.key === "ArrowUp") {
        e.preventDefault();
        onNavigate(rowIndex, colIndex, -1, 0, false);
        return;
      }
    }
    // Type-to-edit (like Excel/Linear tables)
    if (
      e.key.length === 1 &&
      !e.metaKey &&
      !e.ctrlKey &&
      !e.altKey
    ) {
      if (mode === "text" || /^[0-9.\-£(]$/.test(e.key)) {
        e.preventDefault();
        startEditing(e.key);
      }
    }
  };

  const alignClass =
    align === "right" ? "text-right justify-end" : align === "center" ? "text-center justify-center" : "text-left justify-start";

  const renderedText =
    displayText ??
    (mode === "currency"
      ? formatGBP(Number(value))
      : mode === "percent"
      ? formatPercent(Number(value), 1)
      : String(value));

  const cellKey =
    rowIndex !== undefined && colIndex !== undefined ? `${rowIndex}:${colIndex}` : undefined;

  if (editing) {
    return (
      <input
        ref={inputRef}
        type="text"
        inputMode={mode === "text" ? "text" : "decimal"}
        value={draft}
        aria-label={ariaLabel}
        aria-invalid={invalid || undefined}
        data-cell-input={cellKey}
        onChange={(e) => {
          setDraft(e.target.value);
          if (invalid) setInvalid(false);
        }}
        onBlur={() => {
          if (skipBlurRef.current) {
            skipBlurRef.current = false;
            return;
          }
          commitDraft(true);
          setInvalid(false);
          setEditing(false);
        }}
        onKeyDown={handleKeyDown}
        className={`w-full rounded-md bg-white px-2 py-1 text-[12.5px] leading-tight text-slate-900 outline-none ring-2 transition-shadow ${
          invalid
            ? "ring-rose-500 border-rose-500 bg-rose-50/40"
            : "ring-slate-900/20 border-slate-400 focus:ring-blue-500/40"
        } border ${mono ? "font-mono tabular-nums" : ""} ${
          align === "right" ? "text-right" : align === "center" ? "text-center" : "text-left"
        } ${inputClassName}`}
      />
    );
  }

  return (
    <button
      ref={buttonRef}
      type="button"
      data-cell-key={cellKey}
      aria-label={ariaLabel}
      onClick={() => startEditing()}
      onKeyDown={handleButtonKeyDown}
      title="Click or press Enter to edit"
      className={`group flex w-full items-center rounded-md px-2 py-1 text-[12.5px] leading-tight transition-colors hover:bg-slate-100/90 focus:outline-none focus:ring-2 focus:ring-blue-500/35 focus:bg-blue-50/40 ${
        rejectedFlash ? "ring-2 ring-rose-400 bg-rose-50/50" : ""
      } ${mono ? "font-mono tabular-nums" : ""} ${alignClass} ${className}`}
    >
      {renderedText ? (
        <span className="truncate">{renderedText}</span>
      ) : (
        <span className="text-slate-300">{placeholder}</span>
      )}
    </button>
  );
}
