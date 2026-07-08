"use client";

import {
  LayoutGrid,
  Rocket,
  Inbox,
  MessageSquare,
  Users,
  Radio,
  UserPlus,
  Phone,
  Table2,
  Webhook,
  Building2,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  User,
} from "lucide-react";
import type { ViewKey } from "@/types/nav";
import { Logo } from "./Logo";

interface SidebarProps {
  active: ViewKey;
  onSelect: (view: ViewKey) => void;
  leadCount: number;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  collapsed: boolean;
  onToggleCollapsed: () => void;
}

const MAIN_ITEMS: { key: ViewKey; label: string; icon: typeof LayoutGrid }[] = [
  { key: "dashboard", label: "Dashboard", icon: LayoutGrid },
  { key: "generate-leads", label: "Generate Leads", icon: Rocket },
  { key: "manage-leads", label: "Manage Leads", icon: Inbox },
  { key: "engage-leads", label: "Engage Leads", icon: MessageSquare },
];

const CONTROL_CENTER_ITEMS: { key: ViewKey; label: string; icon: typeof LayoutGrid }[] = [
  { key: "team-members", label: "Team Members", icon: Users },
  { key: "lead-sources", label: "Lead Sources", icon: Radio },
  { key: "ad-accounts", label: "Ad Accounts", icon: UserPlus },
  { key: "whatsapp-account", label: "WhatsApp Account", icon: MessageSquare },
  { key: "tele-calling", label: "Tele Calling", icon: Phone },
  { key: "crm-fields", label: "CRM Fields", icon: Table2 },
  { key: "api-center", label: "API Center", icon: Webhook },
];

export function Sidebar({
  active,
  onSelect,
  leadCount,
  mobileOpen,
  onCloseMobile,
  collapsed,
  onToggleCollapsed,
}: SidebarProps) {
  // Collapse only applies on desktop (lg+). On mobile the drawer always
  // shows full width + labels regardless of the collapsed flag.
  const widthClass = collapsed ? "lg:w-[76px]" : "lg:w-64";

  return (
    <>
      {mobileOpen && (
        <div
          onClick={onCloseMobile}
          className="fixed inset-0 bg-black/40 z-30 lg:hidden animate-fade-in"
        />
      )}
      <aside
        className={`flex flex-col w-64 ${widthClass} shrink-0 h-screen fixed lg:sticky top-0 border-r border-black/10 dark:border-white/10 bg-white dark:bg-ink-800 z-40 transition-[transform,width] duration-200
          ${mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}`}
      >
        <div className="flex items-center gap-2 px-5 h-16 border-b border-black/10 dark:border-white/10">
          <Logo size={32} />
          <span
            className={`font-semibold tracking-tight text-[15px] truncate ${
              collapsed ? "lg:hidden" : ""
            }`}
          >
            GrowEasy
          </span>
        </div>

        <button
          onClick={() => {
            onSelect("dashboard");
            onCloseMobile();
          }}
          className={`flex items-center gap-2.5 mx-3 mt-4 px-3 py-2.5 rounded-lg hover:bg-black/[0.03] dark:hover:bg-white/5 transition-colors text-left ${
            collapsed ? "lg:justify-center lg:px-0" : ""
          }`}
        >
          <div className="h-8 w-8 rounded-full bg-black/5 dark:bg-white/10 flex items-center justify-center text-black/50 dark:text-white/60 shrink-0">
            <User size={16} />
          </div>
          <div className={`min-w-0 ${collapsed ? "lg:hidden" : ""}`}>
            <p className="text-sm font-medium truncate">Test Corp</p>
            <p className="text-[11px] text-black/40 dark:text-white/40 uppercase tracking-wide">
              Owner
            </p>
          </div>
          <ChevronRight
            size={14}
            className={`ml-auto text-black/30 dark:text-white/30 shrink-0 ${collapsed ? "lg:hidden" : ""}`}
          />
        </button>

        <nav className="flex-1 overflow-y-auto overflow-x-hidden px-3 mt-5 space-y-6 pb-4">
          <NavSection label="Main" collapsed={collapsed}>
            {MAIN_ITEMS.map((item) => (
              <NavButton
                key={item.key}
                item={item}
                active={active === item.key}
                collapsed={collapsed}
                badge={item.key === "manage-leads" ? leadCount : undefined}
                onClick={() => {
                  onSelect(item.key);
                  onCloseMobile();
                }}
              />
            ))}
          </NavSection>

          <NavSection label="Control Center" collapsed={collapsed}>
            {CONTROL_CENTER_ITEMS.map((item) => (
              <NavButton
                key={item.key}
                item={item}
                active={active === item.key}
                collapsed={collapsed}
                onClick={() => {
                  onSelect(item.key);
                  onCloseMobile();
                }}
              />
            ))}
          </NavSection>
        </nav>

        <button
          onClick={() => {
            onSelect("business-center");
            onCloseMobile();
          }}
          title="Business Center"
          className={`flex items-center gap-2.5 mx-3 mb-2 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
            collapsed ? "lg:justify-center lg:px-0" : ""
          } ${
            active === "business-center"
              ? "bg-brand-50 dark:bg-brand-500/10 text-brand-600 dark:text-brand-300"
              : "hover:bg-black/[0.03] dark:hover:bg-white/5 text-black/70 dark:text-white/70"
          }`}
        >
          <Building2 size={18} className="shrink-0" />
          <span className={collapsed ? "lg:hidden" : ""}>Business Center</span>
        </button>

        {/* Collapse toggle - a small icon sitting centered on the sidebar's
            right border, desktop only (mobile always uses the full drawer). */}
        <button
          onClick={onToggleCollapsed}
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="hidden lg:flex absolute top-1/2 -right-3 -translate-y-1/2 h-6 w-6 items-center justify-center rounded-full border border-black/10 dark:border-white/10 bg-white dark:bg-ink-800 text-black/40 dark:text-white/40 shadow-card hover:text-brand-600 dark:hover:text-brand-300 hover:border-brand-300 dark:hover:border-brand-500/40 transition-colors z-50"
        >
          {collapsed ? <ChevronsRight size={13} /> : <ChevronsLeft size={13} />}
        </button>
      </aside>
    </>
  );
}

function NavSection({
  label,
  collapsed,
  children,
}: {
  label: string;
  collapsed: boolean;
  children: React.ReactNode;
}) {
  return (
    <div>
      <p
        className={`px-3 mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-black/35 dark:text-white/30 ${
          collapsed ? "lg:hidden" : ""
        }`}
      >
        {label}
      </p>
      <div className="space-y-0.5">{children}</div>
    </div>
  );
}

function NavButton({
  item,
  active,
  onClick,
  badge,
  collapsed,
}: {
  item: { key: ViewKey; label: string; icon: typeof LayoutGrid };
  active: boolean;
  onClick: () => void;
  badge?: number;
  collapsed: boolean;
}) {
  const Icon = item.icon;
  return (
    <button
      onClick={onClick}
      title={collapsed ? item.label : undefined}
      className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
        collapsed ? "lg:justify-center lg:px-0" : ""
      } ${
        active
          ? "bg-brand-50 dark:bg-brand-500/10 text-brand-600 dark:text-brand-300"
          : "text-black/60 dark:text-white/60 hover:bg-black/[0.03] dark:hover:bg-white/5 hover:text-ink-900 dark:hover:text-white"
      }`}
    >
      <Icon size={18} className="shrink-0" />
      <span className={`truncate ${collapsed ? "lg:hidden" : ""}`}>{item.label}</span>
      {typeof badge === "number" && badge > 0 && (
        <span
          className={`text-[11px] font-semibold bg-brand-500 text-white rounded-full h-5 min-w-5 px-1 flex items-center justify-center ${
            collapsed ? "lg:hidden" : "ml-auto"
          }`}
        >
          {badge > 99 ? "99+" : badge}
        </span>
      )}
    </button>
  );
}