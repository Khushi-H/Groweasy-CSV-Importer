"use client";

import { useMemo } from "react";
import { Users, TrendingUp, CheckCircle2, PhoneOff } from "lucide-react";
import { useLeads } from "@/context/LeadsContext";
import { StatusBadge } from "./StatusBadge";
import { PageHeader } from "./LeadSourcesPage";

export function DashboardPage({ onImportClick }: { onImportClick: () => void }) {
  const { leads } = useLeads();

  const stats = useMemo(() => {
    const total = leads.length;
    const good = leads.filter((l) => l.crm_status === "GOOD_LEAD_FOLLOW_UP").length;
    const sold = leads.filter((l) => l.crm_status === "SALE_DONE").length;
    const notConnected = leads.filter((l) => l.crm_status === "DID_NOT_CONNECT").length;
    return { total, good, sold, notConnected };
  }, [leads]);

  const recent = leads.slice(0, 5);

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="Dashboard"
        subtitle="A quick snapshot of your leads pipeline."
      />

      <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-8">
        <StatTile icon={Users} label="Total Leads" value={stats.total} tone="brand" />
        <StatTile icon={TrendingUp} label="Good Leads" value={stats.good} tone="blue" />
        <StatTile icon={CheckCircle2} label="Sale Done" value={stats.sold} tone="emerald" />
        <StatTile icon={PhoneOff} label="Not Connected" value={stats.notConnected} tone="amber" />
      </div>

      <div className="rounded-xl border border-black/10 dark:border-white/10 bg-white dark:bg-ink-800 shadow-card">
        <div className="flex items-center justify-between px-5 py-4 border-b border-black/10 dark:border-white/10">
          <h2 className="font-semibold">Recently Imported</h2>
          <button
            onClick={onImportClick}
            className="text-sm font-medium px-3.5 py-2 rounded-lg bg-brand-500 text-white hover:bg-brand-600 transition-colors"
          >
            Go to Lead Sources
          </button>
        </div>

        {recent.length === 0 ? (
          <div className="py-14 text-center text-sm text-black/40 dark:text-white/40">
            No leads imported yet — head to Lead Sources to upload your first CSV.
          </div>
        ) : (
          <ul className="divide-y divide-black/5 dark:divide-white/5">
            {recent.map((lead) => (
              <li key={lead._id} className="flex items-center gap-4 px-5 py-3.5">
                <div className="h-9 w-9 rounded-full bg-brand-50 dark:bg-brand-500/10 text-brand-600 dark:text-brand-300 flex items-center justify-center text-sm font-semibold shrink-0">
                  {(lead.name || "?").charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium truncate">{lead.name || "Unnamed lead"}</p>
                  <p className="text-xs text-black/40 dark:text-white/40 truncate">
                    {lead.email || lead.mobile_without_country_code || "—"}
                  </p>
                </div>
                <StatusBadge status={lead.crm_status} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function StatTile({
  icon: Icon,
  label,
  value,
  tone,
}: {
  icon: typeof Users;
  label: string;
  value: number;
  tone: "brand" | "blue" | "emerald" | "amber";
}) {
  const toneStyles: Record<string, string> = {
    brand: "bg-brand-50 dark:bg-brand-500/10 text-brand-600 dark:text-brand-300",
    blue: "bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-300",
    emerald: "bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-300",
    amber: "bg-amber-50 dark:bg-amber-500/10 text-amber-600 dark:text-amber-300",
  };
  return (
    <div className="rounded-xl border border-black/10 dark:border-white/10 bg-white dark:bg-ink-800 p-4 shadow-card">
      <div className={`h-9 w-9 rounded-lg flex items-center justify-center mb-3 ${toneStyles[tone]}`}>
        <Icon size={18} />
      </div>
      <p className="text-2xl font-semibold">{value}</p>
      <p className="text-xs text-black/40 dark:text-white/40 mt-0.5">{label}</p>
    </div>
  );
}