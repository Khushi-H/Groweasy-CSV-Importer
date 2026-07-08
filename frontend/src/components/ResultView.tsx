"use client";

import { useMemo, useState } from "react";
import Papa from "papaparse";
import type { CrmRecord, ImportResultEvent } from "@/types/crm";
import { CRM_FIELDS } from "@/types/crm";
import { StatusBadge } from "./StatusBadge";

interface ResultViewProps {
  result: ImportResultEvent;
  onReset: () => void;
}

type Tab = "imported" | "skipped";

export function ResultView({ result, onReset }: ResultViewProps) {
  const [tab, setTab] = useState<Tab>("imported");

  const successRate = result.totalRows
    ? Math.round((result.totalImported / result.totalRows) * 100)
    : 0;

  function downloadImportedCsv() {
    const csv = Papa.unparse({
      fields: CRM_FIELDS as string[],
      data: result.imported.map((r) => CRM_FIELDS.map((f) => r[f] ?? "")),
    });
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "groweasy_imported_leads.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="animate-fade-in">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
        <SummaryCard label="Total Rows" value={result.totalRows} tone="neutral" />
        <SummaryCard label="Imported" value={result.totalImported} tone="success" />
        <SummaryCard label="Skipped" value={result.totalSkipped} tone="warning" />
        <SummaryCard label="Success Rate" value={`${successRate}%`} tone="brand" />
      </div>

      <div className="flex items-center justify-between mb-3 flex-wrap gap-3">
        <div className="inline-flex rounded-lg border border-black/10 dark:border-white/10 bg-white dark:bg-ink-800 p-1">
          <TabButton active={tab === "imported"} onClick={() => setTab("imported")}>
            Imported ({result.totalImported})
          </TabButton>
          <TabButton active={tab === "skipped"} onClick={() => setTab("skipped")}>
            Skipped ({result.totalSkipped})
          </TabButton>
        </div>

        <div className="flex gap-2">
          {result.totalImported > 0 && (
            <button
              onClick={downloadImportedCsv}
              className="text-sm font-medium px-3.5 py-2 rounded-lg border border-black/10 dark:border-white/10 hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
            >
              Download CSV
            </button>
          )}
          <button
            onClick={onReset}
            className="text-sm font-medium px-3.5 py-2 rounded-lg bg-brand-500 text-white hover:bg-brand-600 transition-colors"
          >
            Import another file
          </button>
        </div>
      </div>

      {tab === "imported" ? (
        <ImportedTable records={result.imported} />
      ) : (
        <SkippedTable rows={result.skipped} />
      )}
    </div>
  );
}

function SummaryCard({
  label,
  value,
  tone,
}: {
  label: string;
  value: string | number;
  tone: "neutral" | "success" | "warning" | "brand";
}) {
  const toneStyles: Record<string, string> = {
    neutral: "text-ink-900 dark:text-white",
    success: "text-emerald-600 dark:text-emerald-400",
    warning: "text-amber-600 dark:text-amber-400",
    brand: "text-brand-500",
  };
  return (
    <div className="rounded-xl border border-black/10 dark:border-white/10 bg-white dark:bg-ink-800 px-4 py-3.5 shadow-card">
      <p className="text-xs text-black/40 dark:text-white/40 mb-1">{label}</p>
      <p className={`text-2xl font-semibold ${toneStyles[tone]}`}>{value}</p>
    </div>
  );
}

function TabButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={`text-sm font-medium px-3.5 py-1.5 rounded-md transition-colors ${
        active
          ? "bg-brand-500 text-white"
          : "text-black/50 dark:text-white/50 hover:text-ink-900 dark:hover:text-white"
      }`}
    >
      {children}
    </button>
  );
}

function ImportedTable({ records }: { records: CrmRecord[] }) {
  if (!records.length) {
    return <EmptyState message="No records were imported yet." />;
  }
  return (
    <div className="rounded-xl border border-black/10 dark:border-white/10 bg-white dark:bg-ink-800 overflow-hidden">
      <div className="overflow-auto scrollbar-thin" style={{ maxHeight: 480 }}>
        <table className="w-full text-sm">
          <thead className="sticky top-0 z-10 bg-black/[0.03] dark:bg-white/[0.06] backdrop-blur">
            <tr>
              {["Lead Name", "Email", "Contact", "Date Created", "Company", "Status", "Source"].map(
                (h) => (
                  <th
                    key={h}
                    className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-black/60 dark:text-white/60 whitespace-nowrap"
                  >
                    {h}
                  </th>
                )
              )}
            </tr>
          </thead>
          <tbody>
            {records.map((r, i) => (
              <tr
                key={i}
                className={`border-t border-black/5 dark:border-white/5 ${
                  i % 2 === 1 ? "bg-black/[0.015] dark:bg-white/[0.02]" : ""
                }`}
              >
                <td className="px-4 py-3 whitespace-nowrap font-medium">{r.name || "—"}</td>
                <td className="px-4 py-3 whitespace-nowrap text-black/60 dark:text-white/60">
                  {r.email || "—"}
                </td>
                <td className="px-4 py-3 whitespace-nowrap text-black/60 dark:text-white/60">
                  {r.country_code ? `+${r.country_code} ` : ""}
                  {r.mobile_without_country_code || (!r.country_code ? "—" : "")}
                </td>
                <td className="px-4 py-3 whitespace-nowrap text-black/60 dark:text-white/60">
                  {formatDate(r.created_at)}
                </td>
                <td className="px-4 py-3 whitespace-nowrap text-black/60 dark:text-white/60">
                  {r.company || "—"}
                </td>
                <td className="px-4 py-3 whitespace-nowrap">
                  <StatusBadge status={r.crm_status} />
                </td>
                <td className="px-4 py-3 whitespace-nowrap text-black/60 dark:text-white/60">
                  {r.data_source || "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function SkippedTable({ rows }: { rows: ImportResultEvent["skipped"] }) {
  if (!rows.length) {
    return <EmptyState message="Nothing was skipped — every row had an email or mobile number." />;
  }
  return (
    <div className="rounded-xl border border-black/10 dark:border-white/10 bg-white dark:bg-ink-800 overflow-hidden">
      <div className="overflow-auto scrollbar-thin" style={{ maxHeight: 480 }}>
        <table className="w-full text-sm">
          <thead className="sticky top-0 z-10 bg-black/[0.03] dark:bg-white/[0.06] backdrop-blur">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-black/60 dark:text-white/60">
                Row #
              </th>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-black/60 dark:text-white/60">
                Reason
              </th>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-black/60 dark:text-white/60">
                Original Row (raw)
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((s, i) => (
              <tr
                key={i}
                className={`border-t border-black/5 dark:border-white/5 align-top ${
                  i % 2 === 1 ? "bg-black/[0.015] dark:bg-white/[0.02]" : ""
                }`}
              >
                <td className="px-4 py-3 whitespace-nowrap text-black/50 dark:text-white/50">
                  {s.rowIndex + 1}
                </td>
                <td className="px-4 py-3">
                  <span className="inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-300">
                    {s.reason}
                  </span>
                </td>
                <td className="px-4 py-3 text-black/50 dark:text-white/50 max-w-md truncate">
                  {Object.values(s.row).filter(Boolean).join(" · ") || "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function EmptyState({ message }: { message: string }) {
  return (
    <div className="rounded-xl border border-dashed border-black/15 dark:border-white/15 bg-white dark:bg-ink-800 py-14 text-center text-sm text-black/40 dark:text-white/40">
      {message}
    </div>
  );
}

function formatDate(value: string) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleString(undefined, {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
