"use client";

import { useEffect, useRef, useState } from "react";
import type { ImportProgressEvent } from "@/types/crm";

interface ProcessingViewProps {
  progress: ImportProgressEvent | null;
  totalRows: number;
}

export function ProcessingView({ progress, totalRows }: ProcessingViewProps) {
  const isRetrying = progress?.status === "retrying";
  const isFailed = progress?.status === "failed";

  // The backend only reports progress once per BATCH (there's no way to
  // know how far along a single in-flight AI call is), so with only one
  // batch - which is every small/test CSV - the bar would otherwise sit
  // at 0% for the whole AI call and then jump straight to 100% the
  // instant it finishes. That reads as "broken", not "in progress". To
  // fix that we animate the bar smoothly toward (but never past) this
  // batch's share of the total while we wait, then snap to the real,
  // backend-reported percentage the moment that batch's "done" event
  // actually arrives - so the number on screen is never faked, only the
  // in-between motion is.
  const confirmedPercent = progress
    ? Math.min(100, (progress.processedRows / Math.max(progress.totalRows, 1)) * 100)
    : 0;
  const batchSharePercent = progress
    ? (progress.batchSize / Math.max(progress.totalRows, 1)) * 100
    : 0;
  const simulationCeiling = Math.min(99, confirmedPercent + batchSharePercent * 0.85);

  const [displayPercent, setDisplayPercent] = useState(0);

  useEffect(() => {
    const isMidBatch = progress?.status === "processing" || progress?.status === "retrying";

    if (!isMidBatch) {
      // No AI call currently in flight (not started yet, a batch just
      // finished, or a batch failed) - show the real number, instantly.
      setDisplayPercent(confirmedPercent);
      return;
    }

    setDisplayPercent((prev) => Math.max(prev, confirmedPercent));

    const interval = setInterval(() => {
      setDisplayPercent((prev) => {
        if (prev >= simulationCeiling) return prev;
        // Ease toward the ceiling: bigger steps early on, smaller as we
        // approach it, so it never visibly "finishes" before the AI does.
        const remaining = simulationCeiling - prev;
        const step = Math.max(0.3, remaining * 0.06);
        return Math.min(simulationCeiling, prev + step);
      });
    }, 150);

    return () => clearInterval(interval);
    // Re-run whenever we move to a new batch, a new retry attempt, or the
    // batch's status changes - each of those should re-anchor the animation.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [progress?.batchIndex, progress?.attempt, progress?.status]);

  const percent = Math.round(displayPercent);

  return (
    <div className="animate-fade-in text-center py-10">
      <div className="mx-auto mb-6 h-14 w-14 relative">
        <div className="absolute inset-0 rounded-full border-4 border-brand-100 dark:border-brand-500/20" />
        <div className="absolute inset-0 rounded-full border-4 border-transparent border-t-brand-500 animate-spin" />
      </div>

      <h2 className="text-lg font-semibold">AI is mapping your leads…</h2>
      <p className="text-sm text-black/50 dark:text-white/50 mt-1">
        {progress
          ? `Batch ${progress.batchIndex} of ${progress.totalBatches} · ${progress.processedRows.toLocaleString()} / ${totalRows.toLocaleString()} rows processed`
          : `Preparing ${totalRows.toLocaleString()} row(s) for processing…`}
      </p>

      <div className="max-w-md mx-auto mt-6">
        <div className="h-2.5 rounded-full bg-black/5 dark:bg-white/10 overflow-hidden">
          <div
            className="h-full bg-brand-500 rounded-full transition-all duration-300 ease-out"
            style={{ width: `${percent}%` }}
          />
        </div>
        <p className="text-xs text-black/40 dark:text-white/40 mt-2">{percent}% complete</p>
      </div>

      {isRetrying && (
        <p className="mt-4 inline-flex items-center gap-2 text-xs font-medium text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/20 rounded-full px-3 py-1.5 animate-fade-in">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M21 12a9 9 0 1 1-2.64-6.36" />
            <path d="M21 3v6h-6" />
          </svg>
          {progress?.message || "Retrying a batch that failed…"}
        </p>
      )}

      {isFailed && (
        <p className="mt-4 inline-flex items-center gap-2 text-xs font-medium text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 rounded-full px-3 py-1.5 animate-fade-in">
          {progress?.message || "A batch failed and its rows were skipped."}
        </p>
      )}
    </div>
  );
}