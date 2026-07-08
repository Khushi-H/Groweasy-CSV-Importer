"use client";

import { useState } from "react";
import { Menu, Rocket, MessageSquare, Users, UserPlus, Phone, Table2, Webhook, Building2 } from "lucide-react";
import { LeadsProvider, useLeads } from "@/context/LeadsContext";
import { Sidebar } from "@/components/Sidebar";
import { Logo } from "@/components/Logo";
import { DarkModeToggle } from "@/components/DarkModeToggle";
import { DashboardPage } from "@/components/DashboardPage";
import { LeadSourcesPage } from "@/components/LeadSourcesPage";
import { ManageLeadsPage } from "@/components/ManageLeadsPage";
import { ImportCsvModal } from "@/components/ImportCsvModal";
import { ComingSoonPage } from "@/components/ComingSoonPage";
import type { ViewKey } from "@/types/nav";

export default function Home() {
  return (
    <LeadsProvider>
      <AppShell />
    </LeadsProvider>
  );
}

function AppShell() {
  const [view, setView] = useState<ViewKey>("lead-sources");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [importModalOpen, setImportModalOpen] = useState(false);
  const { leads } = useLeads();

  function openImportModal() {
    setImportModalOpen(true);
  }

  // Upload is only ever triggered from the Lead Sources section - anywhere
  // else that wants to "import a CSV" just navigates there instead of
  // opening the modal directly.
  function goToLeadSources() {
    setView("lead-sources");
  }

  function goToManageLeads() {
    setImportModalOpen(false);
    setView("manage-leads");
  }

  return (
    <div className="min-h-screen flex">
      <Sidebar
        active={view}
        onSelect={setView}
        leadCount={leads.length}
        mobileOpen={mobileNavOpen}
        onCloseMobile={() => setMobileNavOpen(false)}
        collapsed={sidebarCollapsed}
        onToggleCollapsed={() => setSidebarCollapsed((c) => !c)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="lg:hidden flex items-center gap-3 h-16 px-4 border-b border-black/10 dark:border-white/10 bg-white dark:bg-ink-800 sticky top-0 z-20">
          <button
            onClick={() => setMobileNavOpen(true)}
            className="h-9 w-9 flex items-center justify-center rounded-lg hover:bg-black/5 dark:hover:bg-white/10"
          >
            <Menu size={20} />
          </button>
          <Logo size={28} />
          <span className="font-semibold">GrowEasy</span>
          <div className="ml-auto">
            <DarkModeToggle />
          </div>
        </header>

        <div className="hidden lg:flex justify-end px-6 pt-6">
          <DarkModeToggle />
        </div>

        <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 lg:py-4">
          {view === "dashboard" && <DashboardPage onImportClick={goToLeadSources} />}
          {view === "lead-sources" && <LeadSourcesPage onOpenImportModal={openImportModal} />}
          {view === "manage-leads" && <ManageLeadsPage onImportClick={goToLeadSources} />}
          {view === "generate-leads" && (
            <ComingSoonPage
              title="Generate Leads"
              subtitle="Run campaigns to generate fresh leads."
              icon={Rocket}
            />
          )}
          {view === "engage-leads" && (
            <ComingSoonPage
              title="Engage Leads"
              subtitle="Automated follow-ups and messaging sequences."
              icon={MessageSquare}
            />
          )}
          {view === "team-members" && (
            <ComingSoonPage
              title="Team Members"
              subtitle="Invite teammates and manage roles."
              icon={Users}
            />
          )}
          {view === "ad-accounts" && (
            <ComingSoonPage
              title="Ad Accounts"
              subtitle="Connect your advertising accounts."
              icon={UserPlus}
            />
          )}
          {view === "whatsapp-account" && (
            <ComingSoonPage
              title="WhatsApp Account"
              subtitle="Connect WhatsApp Business for lead engagement."
              icon={MessageSquare}
            />
          )}
          {view === "tele-calling" && (
            <ComingSoonPage
              title="Tele Calling"
              subtitle="Manage calling campaigns and agents."
              icon={Phone}
            />
          )}
          {view === "crm-fields" && (
            <ComingSoonPage
              title="CRM Fields"
              subtitle="Customize the fields captured for every lead."
              icon={Table2}
            />
          )}
          {view === "api-center" && (
            <ComingSoonPage
              title="API Center"
              subtitle="API keys and integration docs."
              icon={Webhook}
            />
          )}
          {view === "business-center" && (
            <ComingSoonPage
              title="Business Center"
              subtitle="Billing, plans, and business settings."
              icon={Building2}
            />
          )}
        </main>
      </div>

      {importModalOpen && (
        <ImportCsvModal
          onClose={() => setImportModalOpen(false)}
          onViewLeads={goToManageLeads}
        />
      )}
    </div>
  );
}