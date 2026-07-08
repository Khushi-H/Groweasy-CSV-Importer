import type { NextFunction, Request, Response } from "express";

// Catches multer errors (file too large, wrong type) and anything else
// thrown synchronously in route handlers before streaming starts.
export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
) {
  if (res.headersSent) {
    // Streaming already started - nothing we can do but close the connection.
    res.end();
    return;
  }

  const message = err instanceof Error ? err.message : "Unexpected server error.";
  const isClientError =
    message.includes("Only .csv") ||
    message.includes("File too large") ||
    message.includes("Could not parse CSV") ||
    message.includes("no data rows");

  console.error("[error]", message);
  res.status(isClientError ? 400 : 500).json({ type: "error", message });
}
