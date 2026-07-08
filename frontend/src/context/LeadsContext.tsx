"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { CRM_FIELDS, type CrmRecord, type ImportResultEvent, type SkippedRecord } from "@/types/crm";

export interface StoredLead extends CrmRecord {
  _id: string;
  _importedAt: string;
}

interface ImportLogEntry {
  fileName: string;
  importedAt: string;
  totalRows: number;
  totalImported: number;
  totalSkipped: number;
  skipped: SkippedRecord[];
}

interface LeadsContextValue {
  leads: StoredLead[];
  lastImportLog: ImportLogEntry | null;
  addImportResult: (result: ImportResultEvent, fileName: string) => void;
  removeLead: (id: string) => void;
  clearLeads: () => void;
}

const LeadsContext = createContext<LeadsContextValue | null>(null);
const STORAGE_KEY = "groweasy-leads-v1";
const LOG_KEY = "groweasy-last-import-v1";

/**
 * Two leads are considered "the same person" if they share a normalized
 * email, OR (when email is missing on either side) share the same
 * country_code + mobile_without_country_code combination.
 */
function isSamePerson(
  a: Pick<CrmRecord, "email" | "country_code" | "mobile_without_country_code">,
  b: Pick<CrmRecord, "email" | "country_code" | "mobile_without_country_code">
): boolean {
  const emailA = a.email?.trim().toLowerCase();
  const emailB = b.email?.trim().toLowerCase();
  if (emailA && emailB && emailA === emailB) return true;

  const phoneA = `${a.country_code || ""}${a.mobile_without_country_code || ""}`.trim();
  const phoneB = `${b.country_code || ""}${b.mobile_without_country_code || ""}`.trim();
  if (phoneA && phoneB && phoneA === phoneB) return true;

  return false;
}

export function LeadsProvider({ children }: { children: React.ReactNode }) {
  const [leads, setLeads] = useState<StoredLead[]>([]);
  const [lastImportLog, setLastImportLog] = useState<ImportLogEntry | null>(null);
  const [hydrated, setHydrated] = useState(false);

  // Hydrate from localStorage once on mount (client-only).
  useEffect(() => {
    try {
      const storedLeads = localStorage.getItem(STORAGE_KEY);
      if (storedLeads) setLeads(JSON.parse(storedLeads));
      const storedLog = localStorage.getItem(LOG_KEY);
      if (storedLog) setLastImportLog(JSON.parse(storedLog));
    } catch {
      /* corrupt or unavailable storage - start fresh */
    } finally {
      setHydrated(true);
    }
  }, []);

  // Persist whenever leads change (after initial hydration to avoid
  // overwriting stored data with the empty initial state).
  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(leads));
    } catch {
      /* storage full or unavailable - fail silently, UI still works in-memory */
    }
  }, [leads, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      if (lastImportLog) localStorage.setItem(LOG_KEY, JSON.stringify(lastImportLog));
    } catch {
      /* ignore */
    }
  }, [lastImportLog, hydrated]);

  const addImportResult = useCallback((result: ImportResultEvent, fileName: string) => {
    const now = new Date().toISOString();

    setLeads((prev) => {
      // Work on a mutable copy so re-uploading the same (or an overlapping)
      // file merges into existing leads instead of creating duplicates.
      const working = [...prev];

      result.imported.forEach((record) => {
        const existingIndex = working.findIndex((l) => isSamePerson(l, record));

        if (existingIndex !== -1) {
          // Same person already exists - merge in any new, non-blank
          // values from this import, keep their original id/history.
          const existing = working[existingIndex];
          const merged: StoredLead = { ...existing };
          for (const field of CRM_FIELDS) {
            const incoming = record[field];
            if (incoming && incoming.trim() !== "") {
              merged[field] = incoming;
            }
          }
          merged._importedAt = now;
          working[existingIndex] = merged;
        } else {
          // Genuinely new lead - add it.
          working.unshift({
            ...record,
            _id: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
            _importedAt: now,
          });
        }
      });

      return working;
    });

  //   setLastImportLog({
  //     fileName,
  //     importedAt: now,
  //     totalRows: result.totalRows,
  //     totalImported: result.totalImported,
  //     totalSkipped: result.totalSkipped,
  //     skipped: result.skipped,
  //   });
  // }, []);
  setLastImportLog((prev) => ({
  fileName,
  importedAt: now,

  // Total imported across all imports
  totalRows: (prev?.totalRows ?? 0) + result.totalRows,
  totalImported: (prev?.totalImported ?? 0) + result.totalImported,

  // Total skipped across all imports
  totalSkipped: (prev?.totalSkipped ?? 0) + result.totalSkipped,

  // Keep skipped history from every import
  skipped: [...(prev?.skipped ?? []), ...result.skipped],
}));
}, []);
  const removeLead = useCallback((id: string) => {
    setLeads((prev) => prev.filter((l) => l._id !== id));
  }, []);

  const clearLeads = useCallback(() => {
    setLeads([]);
    setLastImportLog(null);
    try {
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem(LOG_KEY);
    } catch {
      /* ignore */
    }
  }, []);

  const value = useMemo(
    () => ({ leads, lastImportLog, addImportResult, removeLead, clearLeads }),
    [leads, lastImportLog, addImportResult, removeLead, clearLeads]
  );

  return <LeadsContext.Provider value={value}>{children}</LeadsContext.Provider>;
}

export function useLeads() {
  const ctx = useContext(LeadsContext);
  if (!ctx) throw new Error("useLeads must be used within a LeadsProvider");
  return ctx;
}