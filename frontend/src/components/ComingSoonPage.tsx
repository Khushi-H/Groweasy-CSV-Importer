import type { LucideIcon } from "lucide-react";
import { PageHeader } from "./LeadSourcesPage";

interface ComingSoonPageProps {
  title: string;
  subtitle: string;
  icon: LucideIcon;
}

export function ComingSoonPage({ title, subtitle, icon: Icon }: ComingSoonPageProps) {
  return (
    <div className="animate-fade-in">
      <PageHeader title={title} subtitle={subtitle} />
      <div className="rounded-xl border border-dashed border-black/15 dark:border-white/15 bg-white dark:bg-ink-800 py-20 text-center">
        <div className="mx-auto mb-4 h-12 w-12 rounded-full bg-black/5 dark:bg-white/10 flex items-center justify-center text-black/30 dark:text-white/30">
          <Icon size={22} />
        </div>
        <p className="font-medium">Coming soon</p>
        <p className="text-sm text-black/40 dark:text-white/40 mt-1">
          This section isn&apos;t part of the CSV importer scope for this build.
        </p>
      </div>
    </div>
  );
}
