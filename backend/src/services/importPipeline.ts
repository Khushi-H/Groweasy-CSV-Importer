import { chunkArray, withRetry } from "../utils/batch";
import { normalizeAiRecord, isImportable } from "../utils/validate";
import { extractBatchWithAI } from "./aiExtraction";
import type {
  CrmRecord,
  ImportStreamEvent,
  RawRow,
  SkippedRecord,
} from "../types/crm";

export interface RunImportOptions {
  rows: RawRow[];
  batchSize: number;
  maxRetries: number;
  baseDelayMs: number;
  onEvent: (event: ImportStreamEvent) => void;
}

/**
 * Runs the full AI extraction pipeline over parsed CSV rows, emitting
 * progress events per batch (with retry visibility) and finishing with a
 * single result event. Designed to be consumed as an NDJSON stream by the
 * Express route so the frontend can show live progress.
 */
export async function runImportPipeline({
  rows,
  batchSize,
  maxRetries,
  baseDelayMs,
  onEvent,
}: RunImportOptions): Promise<void> {
  const batches = chunkArray(
    rows.map((row, index) => ({ row, rowIndex: index })),
    batchSize
  );

  const imported: CrmRecord[] = [];
  const skipped: SkippedRecord[] = [];
  let processedRows = 0;

  for (let b = 0; b < batches.length; b++) {
    const batch = batches[b];

    onEvent({
      type: "progress",
      batchIndex: b + 1,
      totalBatches: batches.length,
      batchSize: batch.length,
      processedRows,
      totalRows: rows.length,
      status: "processing",
    });

    try {
      const aiResults = await withRetry(
        (attempt) => {
          if (attempt > 1) {
            onEvent({
              type: "progress",
              batchIndex: b + 1,
              totalBatches: batches.length,
              batchSize: batch.length,
              processedRows,
              totalRows: rows.length,
              attempt,
              status: "retrying",
              message: `Retrying batch ${b + 1} (attempt ${attempt}/${maxRetries})`,
            });
          }
          return extractBatchWithAI(batch.map((b) => b.row));
        },
        { maxRetries, baseDelayMs }
      );

      aiResults.forEach((result, i) => {
        const { row, rowIndex } = batch[i];
        if (result.skip) {
          skipped.push({
            row,
            rowIndex,
            reason: result.reason || "Missing both email and mobile number",
          });
          return;
        }
        const record = normalizeAiRecord(result.record);
        if (!isImportable(record)) {
          skipped.push({
            row,
            rowIndex,
            reason: "Missing both email and mobile number after mapping",
          });
          return;
        }
        imported.push(record);
      });
    } catch (err) {
      // Whole batch failed even after retries - skip all its rows but keep
      // going, so one bad batch doesn't kill the entire import.
      const message = err instanceof Error ? err.message : "Unknown AI processing error";
      batch.forEach(({ row, rowIndex }) => {
        skipped.push({ row, rowIndex, reason: `AI processing failed: ${message}` });
      });
      onEvent({
        type: "progress",
        batchIndex: b + 1,
        totalBatches: batches.length,
        batchSize: batch.length,
        processedRows,
        totalRows: rows.length,
        status: "failed",
        message: `Batch ${b + 1} failed after ${maxRetries} attempts: ${message}`,
      });
    }

    processedRows += batch.length;
    onEvent({
      type: "progress",
      batchIndex: b + 1,
      totalBatches: batches.length,
      batchSize: batch.length,
      processedRows,
      totalRows: rows.length,
      status: "done",
    });
  }

  onEvent({
    type: "result",
    totalRows: rows.length,
    totalImported: imported.length,
    totalSkipped: skipped.length,
    imported,
    skipped,
  });
}
