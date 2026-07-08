import Papa from "papaparse";
import type { RawRow } from "@/types/crm";

export interface ParsedCsvPreview {
  headers: string[];
  rows: RawRow[];
  totalRows: number;
}

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5MB, matches backend + UI copy

export function validateCsvFile(file: File): string | null {
  const isCsvExt = file.name.toLowerCase().endsWith(".csv");
  const isCsvMime = file.type === "text/csv" || file.type === "application/vnd.ms-excel" || file.type === "";
  if (!isCsvExt || !isCsvMime) {
    return "Only .csv files are supported.";
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    const actualMb = (file.size / (1024 * 1024)).toFixed(2);
    return `File size is ${actualMb}MB, but the maximum allowed size is 5MB. Please upload a smaller CSV.`;
  }
  if (file.size === 0) {
    return "This file is empty.";
  }
  return null;
}

/**
 * Client-side parse used ONLY for the preview step. No AI, no network -
 * just turns the CSV into rows so the user can see what they're about to
 * import before confirming.
 */
export function parseCsvForPreview(file: File): Promise<ParsedCsvPreview> {
  return new Promise((resolve, reject) => {
    Papa.parse<RawRow>(file, {
      header: true,
      skipEmptyLines: true,
      transformHeader: (h) => h.trim(),
      complete: (results) => {
        if (!results.data.length) {
          reject(new Error("No data rows found in this CSV."));
          return;
        }
        const headers = results.meta.fields ?? Object.keys(results.data[0]);
        resolve({ headers, rows: results.data, totalRows: results.data.length });
      },
      error: (err) => reject(err),
    });
  });
}
