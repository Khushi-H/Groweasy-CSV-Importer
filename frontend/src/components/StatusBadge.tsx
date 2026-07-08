const STATUS_STYLES: Record<string, string> = {
  GOOD_LEAD_FOLLOW_UP:
    "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300",
  SALE_DONE: "bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-300",
  DID_NOT_CONNECT: "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300",
  BAD_LEAD: "bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-300",
};

const STATUS_LABELS: Record<string, string> = {
  GOOD_LEAD_FOLLOW_UP: "Good Lead",
  SALE_DONE: "Sale Done",
  DID_NOT_CONNECT: "Not Connected",
  BAD_LEAD: "Bad Lead",
};

export function StatusBadge({ status }: { status: string }) {
  if (!status) {
    return (
      <span className="inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium bg-black/5 dark:bg-white/10 text-black/40 dark:text-white/40">
        Unassigned
      </span>
    );
  }
  const style = STATUS_STYLES[status] ?? "bg-black/5 dark:bg-white/10 text-black/60 dark:text-white/60";
  const label = STATUS_LABELS[status] ?? status;
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ${style}`}>
      {label}
    </span>
  );
}
