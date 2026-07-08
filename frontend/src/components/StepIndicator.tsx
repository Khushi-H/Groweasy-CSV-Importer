import type { WizardStep } from "@/types/crm";

const STEPS: { key: WizardStep; label: string }[] = [
  { key: "upload", label: "Upload CSV" },
  { key: "preview", label: "Preview" },
  { key: "processing", label: "AI Mapping" },
  { key: "result", label: "Result" },
];

export function StepIndicator({ current }: { current: WizardStep }) {
  const currentIndex = STEPS.findIndex((s) => s.key === current);

  return (
    <ol className="flex items-center w-full max-w-2xl mx-auto mb-10">
      {STEPS.map((step, i) => {
        const isDone = i < currentIndex;
        const isActive = i === currentIndex;
        return (
          <li key={step.key} className="flex items-center flex-1 last:flex-none">
            <div className="flex items-center gap-2 shrink-0">
              <span
                className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold shrink-0 transition-colors
                  ${isDone ? "bg-brand-500 text-white" : ""}
                  ${isActive ? "bg-brand-500 text-white ring-4 ring-brand-100 dark:ring-brand-500/20" : ""}
                  ${!isDone && !isActive ? "bg-black/5 dark:bg-white/10 text-black/40 dark:text-white/40" : ""}
                `}
              >
                {isDone ? "✓" : i + 1}
              </span>
              <span
                className={`text-sm font-medium whitespace-nowrap hidden sm:inline
                  ${isActive ? "text-ink-900 dark:text-white" : "text-black/40 dark:text-white/40"}
                `}
              >
                {step.label}
              </span>
            </div>
            {i < STEPS.length - 1 && (
              <span
                className={`h-px flex-1 mx-3 ${
                  isDone ? "bg-brand-500" : "bg-black/10 dark:bg-white/10"
                }`}
              />
            )}
          </li>
        );
      })}
    </ol>
  );
}
