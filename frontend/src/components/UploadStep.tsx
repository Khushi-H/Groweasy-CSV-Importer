"use client";

import { useCallback, useRef, useState } from "react";
import { validateCsvFile } from "@/lib/csv";

interface UploadStepProps {
  onFileSelected: (file: File) => void;
  error: string | null;
}

const SAMPLE_CSV = `created_at,name,email,country_code,mobile_without_country_code,company,city,state,country,lead_owner,crm_status,crm_note,data_source,possession_time,description
2026-05-13 14:20:48,John Doe,john.doe@example.com,+91,9876543210,GrowEasy,Mumbai,Maharashtra,India,test@gmail.com,GOOD_LEAD_FOLLOW_UP,Client is asking to reschedule demo,,,
2026-05-13 14:25:30,Sarah Johnson,sarah.johnson@example.com,+91,9876543211,Tech Solutions,Bangalore,Karnataka,India,test@gmail.com,DID_NOT_CONNECT,"Person was busy, will try again next week",,,
2026-05-13 14:30:15,Rajesh Patel,rajesh.patel@example.com,+91,9876543212,Startup Inc,Delhi,Delhi,India,test@gmail.com,BAD_LEAD,Not interested in our services,,,
2026-05-13 14:35:22,Priya Singh,priya.singh@example.com,+91,9876543213,Enterprise Corp,Pune,Maharashtra,India,test@gmail.com,SALE_DONE,"Deal closed, onboarding in progress",,,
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

export function UploadStep({ onFileSelected, error }: UploadStepProps) {
  const [isDragActive, setIsDragActive] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFiles = useCallback(
    (files: FileList | null) => {
      const file = files?.[0];
      if (!file) return;
      const validationError = validateCsvFile(file);
      if (validationError) {
        setLocalError(validationError);
        return;
      }
      setLocalError(null);
      onFileSelected(file);
    },
    [onFileSelected]
  );

  const displayError = localError || error;

  return (
    <div className="animate-fade-in">
      <div className="text-center mb-6">
        <h1 className="text-2xl font-semibold tracking-tight">Import Leads via CSV</h1>
        <p className="text-sm text-black/50 dark:text-white/50 mt-1">
          Upload any lead export — Facebook, Google Ads, real-estate CRM, or a manual
          spreadsheet. AI will map it into GrowEasy CRM format for you.
        </p>
      </div>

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
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") inputRef.current?.click();
        }}
        className={`group cursor-pointer rounded-2xl border-2 border-dashed p-10 sm:p-14 text-center transition-all
          ${
            isDragActive
              ? "border-brand-500 bg-brand-50 dark:bg-brand-500/10 scale-[1.01]"
              : "border-black/15 dark:border-white/15 bg-white dark:bg-ink-800 hover:border-brand-300"
          }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".csv,text/csv"
          className="hidden"
          onChange={(e) => handleFiles(e.target.files)}
        />
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-brand-500/10 text-brand-500 group-hover:bg-brand-500/15 transition-colors">
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M12 16V4M12 4l4 4M12 4L8 8" />
            <path d="M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3" />
          </svg>
        </div>
        <p className="font-medium text-base">Drop your CSV file here</p>
        <p className="text-sm text-black/50 dark:text-white/50 mt-1">or click to browse files</p>
        <p className="mt-4 inline-flex items-center gap-1.5 text-xs text-black/40 dark:text-white/40 bg-black/[0.03] dark:bg-white/5 px-3 py-1.5 rounded-full">
          Supported file: .csv (max 5MB)
        </p>
      </div>

      {displayError && (
        <p className="mt-4 text-sm text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 rounded-lg px-4 py-2.5 animate-fade-in">
          {displayError}
        </p>
      )}

      <div className="mt-6 flex items-center justify-center">
        <button
          onClick={downloadSampleTemplate}
          className="inline-flex items-center gap-2 text-sm font-medium text-brand-600 dark:text-brand-300 hover:underline"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M12 15V3M12 15l-4-4M12 15l4-4" />
            <path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
          </svg>
          Download sample CSV template
        </button>
      </div>
    </div>
  );
}
