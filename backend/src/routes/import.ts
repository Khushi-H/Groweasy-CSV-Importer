import { Router, type Request, type Response } from "express";
import multer from "multer";
import { parseCsvBuffer } from "../utils/csv";
import { runImportPipeline } from "../services/importPipeline";

const router = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB, matches frontend constraint
  fileFilter: (_req, file, cb) => {
    const isCsv =
      file.mimetype === "text/csv" ||
      file.mimetype === "application/vnd.ms-excel" ||
      file.originalname.toLowerCase().endsWith(".csv");
    if (!isCsv) {
      cb(new Error("Only .csv files are accepted"));
      return;
    }
    cb(null, true);
  },
});

const BATCH_SIZE = Number(process.env.BATCH_SIZE) || 15;
const MAX_RETRIES = Number(process.env.MAX_RETRIES) || 3;
const RETRY_BASE_DELAY_MS = Number(process.env.RETRY_BASE_DELAY_MS) || 800;

/**
 * POST /api/import
 * multipart/form-data with field "file" (the CSV).
 *
 * Streams newline-delimited JSON (NDJSON) progress + a final result event,
 * so the frontend can render a live progress bar during AI processing
 * instead of waiting on one big blocking response.
 */
router.post("/import", upload.single("file"), async (req: Request, res: Response) => {
  if (!req.file) {
    return res.status(400).json({ type: "error", message: "No CSV file was uploaded." });
  }

  let parsed;
  try {
    parsed = parseCsvBuffer(req.file.buffer);
  } catch (err) {
    return res.status(400).json({
      type: "error",
      message: err instanceof Error ? err.message : "Failed to parse CSV file.",
    });
  }

  res.writeHead(200, {
    "Content-Type": "application/x-ndjson; charset=utf-8",
    "Cache-Control": "no-cache",
    "X-Accel-Buffering": "no",
    "Transfer-Encoding": "chunked",
  });

  const send = (event: object) => {
    res.write(JSON.stringify(event) + "\n");
  };

  try {
    await runImportPipeline({
      rows: parsed.rows,
      batchSize: BATCH_SIZE,
      maxRetries: MAX_RETRIES,
      baseDelayMs: RETRY_BASE_DELAY_MS,
      onEvent: send,
    });
  } catch (err) {
    send({
      type: "error",
      message: err instanceof Error ? err.message : "Unexpected server error during import.",
    });
  } finally {
    res.end();
  }
});

export default router;
