import { parse } from "csv-parse/sync";
import type { RawRow } from "../types/crm";

export interface ParsedCsv {
  headers: string[];
  rows: RawRow[];
}

/**
 * Parses a CSV buffer into raw rows keyed by whatever headers the file has.
 * We deliberately do NOT assume fixed column names here - that mapping is
 * the AI's job. This just turns text into structured rows safely.
 */
export function parseCsvBuffer(buffer: Buffer): ParsedCsv {
  let records: Record<string, string>[];
  try {
    records = parse(buffer, {
      columns: true,
      skip_empty_lines: true,
      trim: true,
      relax_column_count: true,
      bom: true,
    });
  } catch (err) {
    throw new Error(
      `Could not parse CSV file: ${
        err instanceof Error ? err.message : "unknown parsing error"
      }`
    );
  }

  if (!records.length) {
    throw new Error("The CSV file has no data rows.");
  }

  const headers = Object.keys(records[0]);
  return { headers, rows: records };
}
