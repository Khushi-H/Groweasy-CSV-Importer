import {
  CRM_FIELDS,
  CRM_STATUS_VALUES,
  DATA_SOURCE_VALUES,
  type CrmRecord,
} from "../types/crm";

/**
 * Takes whatever the AI returned for one record and coerces it into a
 * safe CrmRecord shape. Never trusts the AI blindly: unknown enum values
 * are blanked, missing fields default to "", and types are forced to string.
 */
export function normalizeAiRecord(raw: unknown): CrmRecord {
  const src = (raw && typeof raw === "object" ? raw : {}) as Record<
    string,
    unknown
  >;

  // Work with plain strings first, then cast to the strict CrmRecord shape
  // once enum fields have been validated below - avoids TS fighting itself
  // over the narrow literal unions on crm_status/data_source mid-loop.
  const record: Record<string, string> = {};
  for (const field of CRM_FIELDS) {
    const value = src[field];
    record[field] = value === null || value === undefined ? "" : String(value).trim();
  }

  // Enforce enums strictly - if AI hallucinates a value outside the
  // allowed list, we drop it to blank rather than let bad data into the CRM.
  if (!CRM_STATUS_VALUES.includes(record.crm_status as any)) {
    record.crm_status = "";
  }
  if (!DATA_SOURCE_VALUES.includes(record.data_source as any)) {
    record.data_source = "";
  }

  // Sanitize created_at so `new Date(created_at)` on the client is safe.
  record.created_at = normalizeDate(record.created_at || "");

  // Defensive CSV-safety: collapse accidental raw newlines inside any field.
  for (const field of CRM_FIELDS) {
    record[field] = record[field].replace(/\r?\n/g, "\\n");
  }

  return record as unknown as CrmRecord;
}

function normalizeDate(value: string): string {
  if (!value) return "";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    // Leave as-is if unparseable - better to surface the original string
    // for a human to check than to silently invent a date.
    return value;
  }
  return parsed.toISOString().replace("T", " ").slice(0, 19);
}

/**
 * A record is only importable if it has an email OR a mobile number,
 * per the assignment's "skip invalid records" rule.
 */
export function isImportable(record: CrmRecord): boolean {
  return Boolean(record.email?.trim() || record.mobile_without_country_code?.trim());
}
