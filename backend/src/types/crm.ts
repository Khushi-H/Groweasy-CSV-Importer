// GrowEasy CRM field contract. Kept in one place so the AI prompt,
// validators, and API responses always agree on the shape of a record.

export const CRM_STATUS_VALUES = [
  "GOOD_LEAD_FOLLOW_UP",
  "DID_NOT_CONNECT",
  "BAD_LEAD",
  "SALE_DONE",
] as const;

export type CrmStatus = (typeof CRM_STATUS_VALUES)[number];

export const DATA_SOURCE_VALUES = [
  "leads_on_demand",
  "meridian_tower",
  "eden_park",
  "varah_swamy",
  "sarjapur_plots",
] as const;

export type DataSource = (typeof DATA_SOURCE_VALUES)[number];

export interface CrmRecord {
  created_at: string;
  name: string;
  email: string;
  country_code: string;
  mobile_without_country_code: string;
  company: string;
  city: string;
  state: string;
  country: string;
  lead_owner: string;
  crm_status: CrmStatus | "";
  crm_note: string;
  data_source: DataSource | "";
  possession_time: string;
  description: string;
}

export const CRM_FIELDS: (keyof CrmRecord)[] = [
  "created_at",
  "name",
  "email",
  "country_code",
  "mobile_without_country_code",
  "company",
  "city",
  "state",
  "country",
  "lead_owner",
  "crm_status",
  "crm_note",
  "data_source",
  "possession_time",
  "description",
];

// A raw row is whatever the uploaded CSV contains - arbitrary column names.
export type RawRow = Record<string, string>;

export interface SkippedRecord {
  row: RawRow;
  rowIndex: number;
  reason: string;
}

export interface ExtractedRecord {
  row: RawRow;
  rowIndex: number;
  record: CrmRecord;
}

export interface ImportProgressEvent {
  type: "progress";
  batchIndex: number;
  totalBatches: number;
  batchSize: number;
  processedRows: number;
  totalRows: number;
  attempt?: number;
  status: "processing" | "retrying" | "done" | "failed";
  message?: string;
}

export interface ImportResultEvent {
  type: "result";
  totalRows: number;
  totalImported: number;
  totalSkipped: number;
  imported: CrmRecord[];
  skipped: SkippedRecord[];
}

export interface ImportErrorEvent {
  type: "error";
  message: string;
}

export type ImportStreamEvent =
  | ImportProgressEvent
  | ImportResultEvent
  | ImportErrorEvent;
