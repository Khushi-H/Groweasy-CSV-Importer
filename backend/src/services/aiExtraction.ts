import {
  CRM_STATUS_VALUES,
  DATA_SOURCE_VALUES,
  type RawRow,
} from "../types/crm";

export interface AiBatchItem {
  skip: boolean;
  reason?: string;
  record?: Record<string, string>;
}

const SYSTEM_PROMPT = `You are a data-mapping engine for GrowEasy CRM.

You receive an array of raw CSV rows exported from unknown sources (Facebook
Lead Ads, Google Ads, real-estate CRMs, sales reports, manually made sheets,
etc). Column names, casing, language, and layout are NOT fixed. Your job is
to look at each row's values (not just its header names) and map it onto the
fixed GrowEasy CRM schema below, using your judgement about what each column
actually represents.

TARGET SCHEMA (every object in your output must have exactly these keys):
- created_at: lead creation date/time.
- name: the lead's full name.
- email: primary email address.
- country_code: phone country code, digits only, no "+" (e.g. "91").
- mobile_without_country_code: phone number without the country code, digits only.
- company: company or organization name.
- city
- state
- country
- lead_owner: the salesperson/agent/owner assigned to the lead (often an email or name).
- crm_status: MUST be exactly one of: ${CRM_STATUS_VALUES.join(", ")}. If nothing in the row maps confidently, use "".
- crm_note: free-text remarks, follow-up notes, extra phone numbers, extra emails, or any useful info that doesn't fit another field.
- data_source: MUST be exactly one of: ${DATA_SOURCE_VALUES.join(", ")}. If none match confidently, use "".
- possession_time: property possession timing, if present (real-estate context).
- description: any additional free-text description.

RULES YOU MUST FOLLOW EXACTLY:
1. If a row has multiple email addresses, use only the first as "email" and append the rest into "crm_note" (e.g. "Additional email: x@y.com").
2. If a row has multiple phone numbers, use only the first as "mobile_without_country_code" and append the rest into "crm_note".
3. Never invent data that is not implied by the row. If a field is unknown, use an empty string "".
4. crm_status and data_source must ONLY ever be one of the exact allowed values above, or "". Never invent new enum values.
5. created_at must be a value parseable by JavaScript's "new Date(...)" - prefer "YYYY-MM-DD HH:mm:ss" or ISO 8601. If you cannot confidently parse a date, use "".
6. A row must be marked skip=true (with a short "reason") ONLY if it has NEITHER a usable email NOR a usable phone number anywhere in its values.
7. Keep every value a single line - never include literal newlines; if you must represent a line break, use the two characters backslash-n.
8. Match fields by MEANING, not by header name. Headers may be abbreviated, misspelled, in another language, or generic like "col_4" - infer from the value content and header context together.
9. Output strictly matches the order of the input rows, one output object per input row, no more, no fewer.

OUTPUT FORMAT - CRITICAL:
Return ONLY a raw JSON array (no markdown fences, no commentary, no preamble).
Each element must be:
  { "skip": false, "record": { ...all schema keys as strings... } }
or
  { "skip": true, "reason": "short reason" }
The array length MUST equal the number of input rows, in the same order.`;

interface AiCallConfig {
  provider: string;
  timeoutMs: number;
}

function buildUserPrompt(rows: RawRow[]): string {
  return `Map the following ${rows.length} CSV row(s) to the GrowEasy CRM schema.
Input rows (JSON array, each object is one raw CSV row as-is):
${JSON.stringify(rows, null, 2)}`;
}

/**
 * Calls the configured LLM provider to map a batch of raw CSV rows to the
 * GrowEasy CRM schema. Throws on any failure so the caller's retry logic
 * (see utils/batch.ts withRetry) can kick in.
 */
export async function extractBatchWithAI(
  rows: RawRow[],
  config: AiCallConfig = { provider: process.env.AI_PROVIDER || "anthropic", timeoutMs: 30000 }
): Promise<AiBatchItem[]> {
  const userPrompt = buildUserPrompt(rows);
  const raw = await callProvider(config.provider, SYSTEM_PROMPT, userPrompt, config.timeoutMs);
  const parsed = safeParseJsonArray(raw);

  if (parsed.length !== rows.length) {
    throw new Error(
      `AI returned ${parsed.length} results for a batch of ${rows.length} rows - mismatched output length.`
    );
  }
  return parsed;
}

async function callProvider(
  provider: string,
  system: string,
  user: string,
  timeoutMs: number
): Promise<string> {
  switch (provider) {
   
    case "gemini":
      return callGemini(system, user, timeoutMs);
    default:
      throw new Error(`Unknown AI_PROVIDER "${provider}". Use anthropic | openai | gemini.`);
  }
}



async function callGemini(system: string, user: string, timeoutMs: number): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY is not set");
  const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";

  const res = await fetchWithTimeout(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: [{ role: "user", parts: [{ text: user }] }],
        generationConfig: { temperature: 0, responseMimeType: "application/json" },
      }),
    },
    timeoutMs
  );

  if (!res.ok) {
    throw new Error(`Gemini API error ${res.status}: ${await safeText(res)}`);
  }
  const data = (await res.json()) as {
    candidates?: { content: { parts: { text?: string }[] } }[];
  };
  const text = data.candidates?.[0]?.content?.parts?.map((p) => p.text || "").join("");
  if (!text) throw new Error("Gemini response had no content");
  return text;
}

async function fetchWithTimeout(url: string, init: RequestInit, timeoutMs: number) {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(id);
  }
}

async function safeText(res: Response): Promise<string> {
  try {
    return await res.text();
  } catch {
    return "<no body>";
  }
}

/**
 * Defensive JSON parsing: strips markdown fences some models add anyway,
 * and gives a clear error if the model didn't return valid JSON.
 */
function safeParseJsonArray(text: string): AiBatchItem[] {
  const cleaned = text
    .trim()
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```\s*$/i, "")
    .trim();

  let parsed: unknown;
  try {
    parsed = JSON.parse(cleaned);
  } catch (err) {
    throw new Error("AI did not return valid JSON for this batch.");
  }
  if (!Array.isArray(parsed)) {
    throw new Error("AI response JSON was not an array.");
  }
  return parsed as AiBatchItem[];
}