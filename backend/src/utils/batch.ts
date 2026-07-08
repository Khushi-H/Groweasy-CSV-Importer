export function chunkArray<T>(items: T[], size: number): T[][] {
  if (size <= 0) throw new Error("Batch size must be greater than 0");
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    chunks.push(items.slice(i, i + size));
  }
  return chunks;
}

export interface RetryOptions {
  maxRetries: number;
  baseDelayMs: number;
  onRetry?: (attempt: number, error: unknown) => void;
}

/**
 * Retries an async operation with exponential backoff + jitter.
 * attempt 1 = first real attempt (not a retry). Retries happen
 * for attempts 2..maxRetries.
 */
export async function withRetry<T>(
  fn: (attempt: number) => Promise<T>,
  { maxRetries, baseDelayMs, onRetry }: RetryOptions
): Promise<T> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await fn(attempt);
    } catch (err) {
      lastError = err;
      if (attempt < maxRetries) {
        onRetry?.(attempt, err);
        const jitter = Math.random() * 200;
        const delay = baseDelayMs * 2 ** (attempt - 1) + jitter;
        await sleep(delay);
      }
    }
  }
  throw lastError;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
