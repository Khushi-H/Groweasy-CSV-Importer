import type {
  ImportProgressEvent,
  ImportResultEvent,
  ImportStreamEvent,
} from "@/types/crm";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:4000";

export interface ImportCallbacks {
  onProgress?: (event: ImportProgressEvent) => void;
  signal?: AbortSignal;
}

/**
 * Uploads the CSV to the backend and reads back an NDJSON stream: one JSON
 * object per line, either a progress event or the final result event. This
 * is what powers the live "batch 3 of 8" progress bar during AI processing.
 */
export async function importCsv(
  file: File,
  { onProgress, signal }: ImportCallbacks = {}
): Promise<ImportResultEvent> {
  const formData = new FormData();
  formData.append("file", file);

  const res = await fetch(`${API_BASE_URL}/api/import`, {
    method: "POST",
    body: formData,
    signal,
  });

  if (!res.ok || !res.body) {
    let message = `Import failed with status ${res.status}`;
    try {
      const errJson = await res.json();
      message = errJson.message || message;
    } catch {
      /* response wasn't JSON - keep default message */
    }
    throw new Error(message);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let finalResult: ImportResultEvent | null = null;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? ""; // keep the last (possibly incomplete) line

    for (const line of lines) {
      if (!line.trim()) continue;
      const event = JSON.parse(line) as ImportStreamEvent;
      handleEvent(event, onProgress, (result) => (finalResult = result));
    }
  }

  if (buffer.trim()) {
    const event = JSON.parse(buffer) as ImportStreamEvent;
    handleEvent(event, onProgress, (result) => (finalResult = result));
  }

  if (!finalResult) {
    throw new Error("Import stream ended without a final result. Please try again.");
  }
  return finalResult;
}

function handleEvent(
  event: ImportStreamEvent,
  onProgress: ((e: ImportProgressEvent) => void) | undefined,
  setResult: (r: ImportResultEvent) => void
) {
  if (event.type === "progress") {
    onProgress?.(event);
  } else if (event.type === "result") {
    setResult(event);
  } else if (event.type === "error") {
    throw new Error(event.message);
  }
}
