"use client";

import { useCallback, useRef, useState } from "react";
import { X, UploadCloud, FileText, Loader2, Download } from "lucide-react";
import { validateCsvFile, parseCsvForPreview, type ParsedCsvPreview } from "@/lib/csv";
import { importCsv } from "@/lib/api";
import { useLeads } from "@/context/LeadsContext";
import { PreviewTable } from "./PreviewTable";
import { ProcessingView } from "./ProcessingView";
import { ResultView } from "./ResultView";
import type { ImportProgressEvent, ImportResultEvent } from "@/types/crm";

type ModalStep = "idle" | "preview" | "processing" | "success";

// Same shape as the CRM schema - used only to generate a downloadable,
// ready-to-edit example so people importing for the first time know exactly
// which headers/values the AI mapper expects.
const SAMPLE_CSV = `created_at,name,email,country_code,mobile_without_country_code,company,city,state,country,lead_owner,crm_status,crm_note,data_source,possession_time,description
2026-05-13 14:20:48,John Doe,john.doe@example.com,91,9876543210,GrowEasy,Mumbai,Maharashtra,India,owner@groweasy.com,GOOD_LEAD_FOLLOW_UP,Client is asking to reschedule demo,,,
2026-05-13 14:25:30,Sarah Johnson,sarah.johnson@example.com,91,9876543211,Tech Solutions,Bangalore,Karnataka,India,owner@groweasy.com,DID_NOT_CONNECT,"Person was busy, will try again next week",,,
2026-05-13 14:30:15,Rajesh Patel,rajesh.patel@example.com,91,9876543212,Startup Inc,Delhi,Delhi,India,owner@groweasy.com,BAD_LEAD,Not interested in our services,,,
2026-05-13 14:35:22,Priya Singh,priya.singh@example.com,91,9876543213,Enterprise Corp,Pune,Maharashtra,India,owner@groweasy.com,SALE_DONE,"Deal closed, onboarding in progress",,,
`;

function downloadSampleTemplate() {
  const blob = new Blob([SAMPLE_CSV], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "groweasy_sample_crm_template.csv";
  link.click();
  URL.revokeObjectURL(url);
}

interface ImportCsvModalProps {
  onClose: () => void;
  onViewLeads: () => void;
}

export function ImportCsvModal({ onClose, onViewLeads }: ImportCsvModalProps) {
  const { addImportResult } = useLeads();
  const [step, setStep] = useState<ModalStep>("idle");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<ParsedCsvPreview | null>(null);
  const [progress, setProgress] = useState<ImportProgressEvent | null>(null);
  const [result, setResult] = useState<ImportResultEvent | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isDragActive, setIsDragActive] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFiles = useCallback(async (files: FileList | null) => {
    const selected = files?.[0];
    if (!selected) return;
    const validationError = validateCsvFile(selected);
    if (validationError) {
      setError(validationError);
      return;
    }
    setError(null);
    try {
      const parsed = await parseCsvForPreview(selected);
      setFile(selected);
      setPreview(parsed);
      setStep("preview");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not read this CSV file.");
    }
  }, []);

  async function handleConfirm() {
    if (!file) return;
    setError(null);
    setStep("processing");
    setProgress(null);
    try {
      const finalResult = await importCsv(file, { onProgress: setProgress });
      setResult(finalResult);
      addImportResult(finalResult, file.name);
      setStep("success");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong while processing your file."
      );
      setStep("preview");
    }
  }

  function handleReset() {
    setFile(null);
    setPreview(null);
    setProgress(null);
    setResult(null);
    setError(null);
    setStep("idle");
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 animate-fade-in">
      <div
        className={`w-full ${
          step === "success" ? "max-w-4xl" : step === "preview" || step === "processing" ? "max-w-3xl" : "max-w-lg"
        } bg-white dark:bg-ink-800 rounded-2xl shadow-modal animate-slide-up max-h-[90vh] flex flex-col`}
      >
        <div className="flex items-start justify-between px-6 pt-6 pb-4 shrink-0">
          <div>
            <h2 className="text-lg font-semibold">Import Leads via CSV</h2>
            <p className="text-sm text-black/50 dark:text-white/50 mt-0.5">
              Upload a CSV file to bulk import leads into your system.
            </p>
          </div>
          <button
            onClick={onClose}
            className="h-8 w-8 flex items-center justify-center rounded-full hover:bg-black/5 dark:hover:bg-white/10 transition-colors text-black/50 dark:text-white/50 shrink-0"
          >
            <X size={18} />
          </button>
        </div>

        <div className="px-6 overflow-y-auto scrollbar-thin flex-1">
          {step === "idle" && (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragActive(true);
              }}
              onDragLeave={() => setIsDragActive(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragActive(false);
                handleFiles(e.dataTransfer.files);
              }}
              onClick={() => inputRef.current?.click()}
              role="button"
              tabIndex={0}
              className={`cursor-pointer rounded-xl border-2 border-dashed p-10 text-center transition-all
                ${
                  isDragActive
                    ? "border-brand-500 bg-brand-50 dark:bg-brand-500/10"
                    : "border-black/15 dark:border-white/15 hover:border-brand-300"
                }`}
            >
              <input
                ref={inputRef}
                type="file"
                accept=".csv,text/csv"
                className="hidden"
                onChange={(e) => handleFiles(e.target.files)}
              />
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-brand-500/10 text-brand-500">
                <UploadCloud size={26} />
              </div>
              <p className="font-medium">Drop your CSV file here</p>
              <p className="text-sm text-black/50 dark:text-white/50 mt-1">
                or click to browse files
              </p>
              <p className="mt-4 inline-flex items-center gap-1.5 text-xs text-black/40 dark:text-white/40 bg-black/[0.03] dark:bg-white/5 px-3 py-1.5 rounded-full">
                Supported file: .csv (max 5MB)
              </p>
              <p className="mt-3 text-xs text-black/35 dark:text-white/35 max-w-sm mx-auto">
                Required headers: created_at, name, email, country_code,
                mobile_without_country_code, company, city, state, country, lead_owner,
                crm_status, crm_note. Template includes default + custom CRM fields to
                reduce upload errors.
              </p>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  downloadSampleTemplate();
                }}
                className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-brand-600 dark:text-brand-300 hover:underline"
              >
                <Download size={13} />
                Download Sample CSV Template
              </button>
            </div>
          )}

          {step === "preview" && preview && file && (
            <div className="pb-2">
              <div className="flex items-center gap-3 mb-4 rounded-lg border border-black/10 dark:border-white/10 px-4 py-3">
                <FileText size={18} className="text-brand-500 shrink-0" />
                <div className="min-w-0">
                  <p className="text-sm font-medium truncate">{file.name}</p>
                  <p className="text-xs text-black/40 dark:text-white/40">
                    {(file.size / 1024).toFixed(2)} KB · {preview.totalRows} rows
                  </p>
                </div>
                <button
                  onClick={handleReset}
                  className="ml-auto text-black/40 dark:text-white/40 hover:text-red-500 shrink-0"
                >
                  <X size={16} />
                </button>
              </div>
              <PreviewTable headers={preview.headers} rows={preview.rows} />
            </div>
          )}

          {step === "processing" && (
            <ProcessingView progress={progress} totalRows={preview?.totalRows ?? 0} />
          )}

          {step === "success" && result && (
            <div className="pb-2 animate-fade-in">
              <p className="text-sm text-black/60 dark:text-white/60 mb-4">
                {result.totalImported} of {result.totalRows} leads were mapped successfully.
                {result.totalSkipped > 0
                  ? ` ${result.totalSkipped} row(s) were skipped — open the "Skipped" tab below to see the exact reason for each one.`
                  : " Every row had an email or mobile number, so nothing was skipped."}
              </p>
              <ResultView result={result} onReset={handleReset} />
            </div>
          )}

          {error && (
            <p className="mt-4 mb-2 text-sm text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 rounded-lg px-4 py-2.5">
              {error}
            </p>
          )}
        </div>

        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-black/10 dark:border-white/10 shrink-0">
          {step === "idle" && (
            <>
              <ModalButton variant="ghost" onClick={onClose}>
                Cancel
              </ModalButton>
              <ModalButton variant="primary" disabled>
                Upload File
              </ModalButton>
            </>
          )}
          {step === "preview" && (
            <>
              <ModalButton variant="ghost" onClick={handleReset}>
                Cancel
              </ModalButton>
              <ModalButton variant="primary" onClick={handleConfirm}>
                Confirm & Import
              </ModalButton>
            </>
          )}
          {step === "processing" && (
            <ModalButton variant="ghost" disabled>
              <Loader2 size={16} className="animate-spin mr-1.5 inline" />
              Processing…
            </ModalButton>
          )}
          {step === "success" && (
            <>
              <ModalButton variant="ghost" onClick={onClose}>
                Close
              </ModalButton>
              <ModalButton variant="primary" onClick={onViewLeads}>
                View in Manage Leads
              </ModalButton>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function ModalButton({
  children,
  onClick,
  variant,
  disabled,
}: {
  children: React.ReactNode;
  onClick?: () => void;
  variant: "primary" | "ghost";
  disabled?: boolean;
}) {
  const base = "text-sm font-medium px-4 py-2.5 rounded-lg transition-colors";
  const styles =
    variant === "primary"
      ? "bg-brand-500 text-white hover:bg-brand-600 disabled:opacity-40 disabled:cursor-not-allowed"
      : "border border-black/10 dark:border-white/10 hover:bg-black/5 dark:hover:bg-white/5 disabled:opacity-40 disabled:cursor-not-allowed";
  return (
    <button onClick={onClick} disabled={disabled} className={`${base} ${styles}`}>
      {children}
    </button>
  );
}