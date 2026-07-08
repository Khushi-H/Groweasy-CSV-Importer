"use client";

import { FileSpreadsheet, Megaphone, MessageCircle, Phone } from "lucide-react";

const OTHER_SOURCES = [
  { name: "Facebook Lead Ads", icon: Megaphone, status: "Not Connected" as const },
  { name: "Google Ads", icon: FileSpreadsheet, status: "Not Connected" as const },
  { name: "WhatsApp", icon: MessageCircle, status: "Not Connected" as const },
  { name: "Telephony", icon: Phone, status: "Not Connected" as const },
];

export function LeadSourcesPage({ onOpenImportModal }: { onOpenImportModal: () => void }) {
  return (
    <div className="animate-fade-in">
      <PageHeader
        title="Lead Sources"
        subtitle="Connect, manage, and control all your lead channels from one dashboard."
      />

      <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
        <div className="rounded-xl border border-brand-500/30 bg-gradient-to-br from-brand-50 to-white dark:from-brand-500/10 dark:to-ink-800 p-5 shadow-card flex flex-col">
          <div className="h-10 w-10 rounded-lg bg-brand-500 flex items-center justify-center text-white mb-4">
            <FileSpreadsheet size={20} />
          </div>
          <h3 className="font-semibold mb-1">Import Leads via CSV</h3>
          <p className="text-sm text-black/50 dark:text-white/50 mb-4 flex-1">
            Upload any CSV export — AI automatically maps it to GrowEasy CRM format.
          </p>
          <button
            onClick={onOpenImportModal}
            className="w-full text-sm font-medium px-4 py-2.5 rounded-lg bg-brand-500 text-white hover:bg-brand-600 transition-colors"
          >
            Import CSV
          </button>
        </div>

        {OTHER_SOURCES.map((source) => (
          <div
            key={source.name}
            className="rounded-xl border border-black/10 dark:border-white/10 bg-white dark:bg-ink-800 p-5 shadow-card flex flex-col"
          >
            <div className="h-10 w-10 rounded-lg bg-black/[0.04] dark:bg-white/10 flex items-center justify-center text-black/60 dark:text-white/60 mb-4">
              <source.icon size={20} />
            </div>
            <h3 className="font-semibold mb-1">{source.name}</h3>
            <p className="text-sm text-black/40 dark:text-white/40 mb-4 flex-1">
              Status: <span className="text-black/50 dark:text-white/50">{source.status}</span>
            </p>
            <button
              disabled
              className="w-full text-sm font-medium px-4 py-2.5 rounded-lg border border-black/10 dark:border-white/10 text-black/40 dark:text-white/40 cursor-not-allowed"
            >
              Connect
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

export function PageHeader({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div className="mb-6">
      <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
      <p className="text-sm text-black/50 dark:text-white/50 mt-1">{subtitle}</p>
    </div>
  );
}
