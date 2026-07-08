"use client";

import { useMemo, useState } from "react";
import Papa from "papaparse";
import {
  Search,
  Trash2,
  ChevronDown,
  ChevronUp,
  Inbox,
  Download,
  AlertTriangle,
} from "lucide-react";
import { useLeads, type StoredLead } from "@/context/LeadsContext";
import { CRM_FIELDS } from "@/types/crm";
import type { SkippedRecord } from "@/types/crm";
import { StatusBadge } from "./StatusBadge";
import { PageHeader } from "./LeadSourcesPage";
import { ConfirmDialog } from "./ConfirmDialog";

const PAGE_SIZE = 8;

const QUALITY_MAP: Record<string, { label: string; tone: string }> = {
  SALE_DONE: { label: "A+", tone: "text-emerald-600 dark:text-emerald-400" },
  GOOD_LEAD_FOLLOW_UP: { label: "A", tone: "text-blue-600 dark:text-blue-400" },
  DID_NOT_CONNECT: { label: "B", tone: "text-amber-600 dark:text-amber-400" },
  BAD_LEAD: { label: "C", tone: "text-red-600 dark:text-red-400" },
};

type Tab = "leads" | "skipped";

// What the "delete" confirmation dialog is currently open for.
type PendingDelete = { type: "clearAll" } | { type: "single"; id: string; name: string } | null;

export function ManageLeadsPage({ onImportClick }: { onImportClick: () => void }) {
  const { leads, clearLeads, removeLead, lastImportLog } = useLeads();
  const [tab, setTab] = useState<Tab>("leads");
  const [search, setSearch] = useState("");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<PendingDelete>(null);

  // Search matches lead name or email only (not phone).
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return leads;
    return leads.filter(
      (l) => l.email.toLowerCase().includes(q) || l.name.toLowerCase().includes(q)
    );
  }, [leads, search]);

  const stats = useMemo(() => {
    const total = leads.length;
    const good = leads.filter((l) => l.crm_status === "GOOD_LEAD_FOLLOW_UP").length;
    const sold = leads.filter((l) => l.crm_status === "SALE_DONE").length;
    const conversion = total ? Math.round((sold / total) * 100) : 0;
    return { total, good, sold, conversion };
  }, [leads]);

  const visible = filtered.slice(0, visibleCount);

  function downloadCsv() {
    const csv = Papa.unparse({
      fields: CRM_FIELDS as string[],
      data: filtered.map((r) => CRM_FIELDS.map((f) => r[f] ?? "")),
    });
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "groweasy_manage_leads_export.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  function confirmPendingDelete() {
    if (!pendingDelete) return;
    if (pendingDelete.type === "clearAll") {
      clearLeads();
    } else {
      removeLead(pendingDelete.id);
    }
    setPendingDelete(null);
  }

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="Manage Your Leads"
        subtitle="Monitor lead status, assign tasks, and close deals faster."
      />

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
        <StatCard label="Total Leads" value={stats.total} />
        <StatCard label="Good Leads" value={stats.good} tone="text-blue-600 dark:text-blue-400" />
        <StatCard label="Sale Done" value={stats.sold} tone="text-emerald-600 dark:text-emerald-400" />
        <StatCard label="Conversion" value={`${stats.conversion}%`} tone="text-brand-500" />
      </div>

      {lastImportLog && (
        <div className="mb-6 rounded-xl border border-black/10 dark:border-white/10 bg-black/[0.02] dark:bg-white/[0.03] px-4 py-3 flex items-center flex-wrap gap-x-4 gap-y-1 text-sm">
          <span className="font-medium">Last import:</span>
          <span className="text-black/60 dark:text-white/60 truncate">
            {lastImportLog.fileName}
          </span>
          <span className="text-black/40 dark:text-white/40">
            {new Date(lastImportLog.importedAt).toLocaleString(undefined, {
              day: "2-digit",
              month: "short",
              hour: "2-digit",
              minute: "2-digit",
            })}
          </span>
          <span className="ml-auto flex items-center gap-3 text-xs">
            <span className="text-emerald-600 dark:text-emerald-400 font-medium">
              {lastImportLog.totalImported} imported
            </span>
            <span className="text-amber-600 dark:text-amber-400 font-medium">
              {lastImportLog.totalSkipped} skipped
            </span>
            <span className="text-black/40 dark:text-white/40">
              of {lastImportLog.totalRows} rows
            </span>
          </span>
        </div>
      )}

      <div className="flex items-center justify-between mb-3 flex-wrap gap-3">
        <div className="inline-flex rounded-lg border border-black/10 dark:border-white/10 bg-white dark:bg-ink-800 p-1">
          <TabButton active={tab === "leads"} onClick={() => setTab("leads")}>
            Leads ({leads.length})
          </TabButton>
          {/* <TabButton active={tab === "skipped"} onClick={() => setTab("skipped")}>
            Last Import Skipped ({lastImportLog?.totalSkipped ?? 0})
          </TabButton> */}
          <TabButton active={tab === "skipped"} onClick={() => setTab("skipped")}>
  Total Skipped ({lastImportLog?.totalSkipped ?? 0})
</TabButton>
        </div>

        {tab === "leads" && (
          <div className="flex items-center gap-2">
            <div className="relative">
              <Search
                size={15}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-black/30 dark:text-white/30"
              />
              <input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setVisibleCount(PAGE_SIZE);
                }}
                placeholder="Search by email or lead name..."
                className="pl-9 pr-3 py-2 text-sm rounded-lg border border-black/10 dark:border-white/10 bg-white dark:bg-ink-800 focus:outline-none focus:ring-2 focus:ring-brand-500/30 w-64"
              />
            </div>
            {leads.length > 0 && (
              <button
                onClick={downloadCsv}
                className="inline-flex items-center gap-1.5 text-sm font-medium px-3 py-2 rounded-lg border border-black/10 dark:border-white/10 hover:bg-black/5 dark:hover:bg-white/5 text-black/60 dark:text-white/60"
              >
                <Download size={14} />
                Export
              </button>
            )}
            {leads.length > 0 && (
              <button
                onClick={() => setPendingDelete({ type: "clearAll" })}
                className="text-sm font-medium px-3 py-2 rounded-lg border border-black/10 dark:border-white/10 hover:bg-black/5 dark:hover:bg-white/5 text-black/60 dark:text-white/60"
              >
                Clear all
              </button>
            )}
          </div>
        )}
      </div>

      {tab === "leads" ? (
        leads.length === 0 ? (
          <EmptyLeadsState onImportClick={onImportClick} />
        ) : (
          <div className="rounded-xl border border-black/10 dark:border-white/10 bg-white dark:bg-ink-800 overflow-hidden">
            <div className="overflow-x-auto scrollbar-thin">
              <table className="w-full text-sm">
                <thead className="bg-black/[0.03] dark:bg-white/[0.06]">
                  <tr>
                    {[
                      "Lead Name",
                      "Email",
                      "Contact",
                      "Date Created",
                      "Company",
                      "Status",
                      "Quality",
                      "Lead Owner",
                      "Actions",
                    ].map((h) => (
                      <th
                        key={h}
                        className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-black/60 dark:text-white/60 whitespace-nowrap"
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {visible.map((lead, i) => (
                    <LeadRow
                      key={lead._id}
                      lead={lead}
                      striped={i % 2 === 1}
                      expanded={expandedId === lead._id}
                      onToggleExpand={() =>
                        setExpandedId(expandedId === lead._id ? null : lead._id)
                      }
                      onRequestDelete={() =>
                        setPendingDelete({
                          type: "single",
                          id: lead._id,
                          name: lead.name || lead.email || "this lead",
                        })
                      }
                    />
                  ))}
                </tbody>
              </table>
            </div>

            {visibleCount < filtered.length && (
              <div className="flex justify-center py-4 border-t border-black/5 dark:border-white/5">
                <button
                  onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
                  className="text-sm font-medium px-4 py-2 rounded-lg border border-black/10 dark:border-white/10 hover:bg-black/5 dark:hover:bg-white/5"
                >
                  Load more ({filtered.length - visibleCount} remaining)
                </button>
              </div>
            )}

            {filtered.length === 0 && (
              <div className="py-10 text-center text-sm text-black/40 dark:text-white/40">
                No leads match &ldquo;{search}&rdquo;.
              </div>
            )}
          </div>
        )
      ) : (
        <SkippedPanel lastImportLog={lastImportLog} />
      )}

      <ConfirmDialog
        open={pendingDelete !== null}
        title={pendingDelete?.type === "clearAll" ? "Delete all leads?" : "Delete this lead?"}
        description={
          pendingDelete?.type === "clearAll"
            ? "Are you sure you want to delete all data? This will remove every imported lead and cannot be undone."
            : pendingDelete?.type === "single"
            ? `Are you sure you want to delete "${pendingDelete.name}"? This cannot be undone.`
            : ""
        }
        confirmLabel="Delete"
        onConfirm={confirmPendingDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
}

function SkippedPanel({
  lastImportLog,
}: {
  lastImportLog: ReturnType<typeof useLeads>["lastImportLog"];
}) {
  // Union of every column that appears across the skipped rows, in the
  // order first seen - so the table always mirrors the source CSV's shape
  // exactly, however many (or few) columns it had.
  const headers = useMemo(() => {
    if (!lastImportLog) return [];
    const seen: string[] = [];
    for (const s of lastImportLog.skipped) {
      for (const key of Object.keys(s.row)) {
        if (!seen.includes(key)) seen.push(key);
      }
    }
    return seen;
  }, [lastImportLog]);

  if (!lastImportLog || lastImportLog.skipped.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-black/15 dark:border-white/15 bg-white dark:bg-ink-800 py-16 text-center">
        <div className="mx-auto mb-4 h-12 w-12 rounded-full bg-black/5 dark:bg-white/10 flex items-center justify-center text-black/30 dark:text-white/30">
          <Inbox size={22} />
        </div>
        <p className="font-medium">Nothing skipped</p>
        <p className="text-sm text-black/40 dark:text-white/40 mt-1">
          {lastImportLog
            ? "Every row from your last import had an email or mobile number."
            : "Import a CSV to see skipped-row details here."}
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-black/10 dark:border-white/10 bg-white dark:bg-ink-800 overflow-hidden">
      <div className="flex items-start gap-2 px-4 py-3 bg-amber-50 dark:bg-amber-500/10 border-b border-amber-200 dark:border-amber-500/20 text-amber-700 dark:text-amber-300 text-xs">
        <AlertTriangle size={14} className="mt-0.5 shrink-0" />
        <p>
          {/* These rows from <strong>{lastImportLog.fileName}</strong> were not imported.  */}
          These are all skipped rows accumulated across every import.Every
          original column from the CSV is shown below exactly as uploaded, with the reason it
          was skipped in the last column. Most commonly this means the row had neither an
          email nor a mobile number, or the AI request itself failed (an API-key or provider
          error will say so explicitly in the reason).
        </p>
      </div>
      <div className="overflow-auto scrollbar-thin" style={{ maxHeight: 520 }}>
        <table className="w-full text-sm">
          <thead className="sticky top-0 z-10 bg-black/[0.03] dark:bg-white/[0.06] backdrop-blur">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-black/60 dark:text-white/60 whitespace-nowrap">
                Row #
              </th>
              {headers.map((h) => (
                <th
                  key={h}
                  className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-black/60 dark:text-white/60 whitespace-nowrap"
                  title={h}
                >
                  {h}
                </th>
              ))}
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-black/60 dark:text-white/60 whitespace-nowrap">
                Reason
              </th>
            </tr>
          </thead>
          <tbody>
            {lastImportLog.skipped.map((s: SkippedRecord, i) => (
              <tr
                key={i}
                className={`border-t border-black/5 dark:border-white/5 align-top ${
                  i % 2 === 1 ? "bg-black/[0.015] dark:bg-white/[0.02]" : ""
                }`}
              >
                <td className="px-4 py-3 whitespace-nowrap text-black/50 dark:text-white/50">
                  {s.rowIndex + 1}
                </td>
                {headers.map((h) => (
                  <td
                    key={h}
                    className="px-4 py-3 whitespace-nowrap text-black/60 dark:text-white/60 max-w-[240px] truncate"
                    title={s.row[h] ?? ""}
                  >
                    {s.row[h] || "—"}
                  </td>
                ))}
                <td className="px-4 py-3 whitespace-nowrap">
                  <span className="inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-300">
                    {s.reason}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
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

function LeadRow({
  lead,
  striped,
  expanded,
  onToggleExpand,
  onRequestDelete,
}: {
  lead: StoredLead;
  striped: boolean;
  expanded: boolean;
  onToggleExpand: () => void;
  onRequestDelete: () => void;
}) {
  const quality = QUALITY_MAP[lead.crm_status] ?? { label: "—", tone: "text-black/30 dark:text-white/30" };

  return (
    <>
      <tr
        className={`border-t border-black/5 dark:border-white/5 ${
          striped ? "bg-black/[0.015] dark:bg-white/[0.02]" : ""
        }`}
      >
        <td className="px-4 py-3 whitespace-nowrap font-medium">{lead.name || "—"}</td>
        <td className="px-4 py-3 whitespace-nowrap text-black/60 dark:text-white/60">
          {lead.email || "—"}
        </td>
        <td className="px-4 py-3 whitespace-nowrap text-black/60 dark:text-white/60">
          {lead.country_code ? `+${lead.country_code} ` : ""}
          {lead.mobile_without_country_code || (!lead.country_code ? "—" : "")}
        </td>
        <td className="px-4 py-3 whitespace-nowrap text-black/60 dark:text-white/60">
          {formatDate(lead.created_at)}
        </td>
        <td className="px-4 py-3 whitespace-nowrap text-black/60 dark:text-white/60">
          {lead.company || "—"}
        </td>
        <td className="px-4 py-3 whitespace-nowrap">
          <StatusBadge status={lead.crm_status} />
        </td>
        <td className={`px-4 py-3 whitespace-nowrap font-semibold ${quality.tone}`}>
          {quality.label}
        </td>
        <td className="px-4 py-3 whitespace-nowrap text-black/60 dark:text-white/60">
          {lead.lead_owner || "—"}
        </td>
        <td className="px-4 py-3 whitespace-nowrap">
          <div className="flex items-center gap-1">
            <button
              onClick={onToggleExpand}
              className="h-7 w-7 flex items-center justify-center rounded-md hover:bg-black/5 dark:hover:bg-white/10 text-black/50 dark:text-white/50"
              title="View details"
            >
              {expanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
            </button>
            <button
              onClick={onRequestDelete}
              className="h-7 w-7 flex items-center justify-center rounded-md hover:bg-red-50 dark:hover:bg-red-500/10 text-black/40 dark:text-white/40 hover:text-red-500"
              title="Delete lead"
            >
              <Trash2 size={15} />
            </button>
          </div>
        </td>
      </tr>
      {expanded && (
        <tr className="border-t border-black/5 dark:border-white/5 bg-black/[0.015] dark:bg-white/[0.02]">
          <td colSpan={9} className="px-4 py-4">
            <div className="grid sm:grid-cols-3 gap-4 text-sm">
              <DetailField label="City / State / Country" value={[lead.city, lead.state, lead.country].filter(Boolean).join(", ")} />
              <DetailField label="Data Source" value={lead.data_source} />
              <DetailField label="Possession Time" value={lead.possession_time} />
              <DetailField label="Description" value={lead.description} span />
              <DetailField label="CRM Note" value={lead.crm_note} span />
            </div>
          </td>
        </tr>
      )}
    </>
  );
}

function DetailField({ label, value, span }: { label: string; value: string; span?: boolean }) {
  return (
    <div className={span ? "sm:col-span-3" : ""}>
      <p className="text-[11px] uppercase tracking-wide text-black/35 dark:text-white/35 mb-0.5">
        {label}
      </p>
      <p className="text-black/70 dark:text-white/70">{value || "—"}</p>
    </div>
  );
}

function StatCard({ label, value, tone }: { label: string; value: string | number; tone?: string }) {
  return (
    <div className="rounded-xl border border-black/10 dark:border-white/10 bg-white dark:bg-ink-800 px-4 py-3.5 shadow-card">
      <p className="text-xs text-black/40 dark:text-white/40 mb-1">{label}</p>
      <p className={`text-2xl font-semibold ${tone ?? "text-ink-900 dark:text-white"}`}>{value}</p>
    </div>
  );
}

function EmptyLeadsState({ onImportClick }: { onImportClick: () => void }) {
  return (
    <div className="rounded-xl border border-dashed border-black/15 dark:border-white/15 bg-white dark:bg-ink-800 py-16 text-center">
      <div className="mx-auto mb-4 h-12 w-12 rounded-full bg-black/5 dark:bg-white/10 flex items-center justify-center text-black/30 dark:text-white/30">
        <Inbox size={22} />
      </div>
      <p className="font-medium">No leads yet</p>
      <p className="text-sm text-black/40 dark:text-white/40 mt-1">
        Import a CSV from Lead Sources to see your leads here.
      </p>
      <button
        onClick={onImportClick}
        className="mt-4 text-sm font-medium px-4 py-2.5 rounded-lg bg-brand-500 text-white hover:bg-brand-600 transition-colors"
      >
        Go to Lead Sources
      </button>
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