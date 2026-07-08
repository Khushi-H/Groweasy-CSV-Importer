# GrowEasy AI-Powered CSV Importer

An AI-powered CSV importer that intelligently maps **any** lead export —
Facebook Lead Ads, Google Ads, real-estate CRM exports, sales reports, or a
manually built spreadsheet — into the fixed GrowEasy CRM schema, regardless
of the source file's column names or layout.

> **Live demo:** frontend — `<your Render frontend URL here>` · backend health
> check — `<your Render backend URL here>/api/health`
> (see [`DEPLOYMENT.md`](./DEPLOYMENT.md) for how these are hosted and how to redeploy)

```
groweasy-csv-importer/
├── backend/     Node.js + Express + TypeScript API (AI extraction)
├── frontend/    Next.js 14 (App Router) + TypeScript + Tailwind
└── docker-compose.yml
```

## How it works

1. **Upload** — user drags/drops or picks a `.csv` file (client-validated, max 5MB).
2. **Preview** — the file is parsed entirely in the browser (Papaparse). A
   sticky-header, horizontally + vertically scrollable table shows the raw
   rows exactly as they exist in the file. **No AI call happens here.**
3. **Confirm & Import** — only on this click does the frontend call the backend.
4. **AI Extraction** — the backend parses the CSV again server-side (never trusts
   the client), splits rows into batches, and sends each batch to an LLM with a
   strict field-mapping prompt. Results stream back to the browser as NDJSON so
   the UI can show live "batch 3 of 8" progress instead of one long blocking spinner.
5. **Result** — a summary (total / imported / skipped / success rate) plus two
   tables: successfully mapped CRM records, and skipped rows with the reason
   they were skipped. Imported records can be exported back to CSV.

## Why this design

The assignment is explicit that _parsing_ CSV is not the challenge — _mapping_
arbitrary, unpredictable columns onto a fixed schema is. So the architecture
keeps those concerns separate:

- The **frontend preview** is a dumb, honest rendering of the file — it never
  guesses at fields, so what the user confirms is exactly what gets sent.
- The **backend never trusts the AI blindly** (`utils/validate.ts`): every
  returned record is coerced into the exact schema, unknown `crm_status` /
  `data_source` enum values are blanked rather than silently accepted, dates
  are checked to be `new Date(...)`-safe, and stray newlines are escaped so a
  record can never break the CSV/JSON contract.
- The **AI prompt** (`services/aiExtraction.ts`) encodes every rule from the
  assignment word-for-word: single-email/single-mobile-with-overflow-to-notes,
  strict enum lists, skip-if-neither-email-nor-mobile, and a fixed JSON output
  contract so batches can be matched back to their original row index even
  when a batch is skipped or partially fails.
- **Batch failures are isolated.** If one batch fails all its retries, only
  that batch's rows are marked skipped (with the error as the reason) — one
  bad batch never kills the whole import.

## Getting started

### Prerequisites

- Node.js 20+
- An API key for at least one LLM provider: Anthropic, OpenAI, or Gemini

### 1. Backend

```bash
cd backend
cp .env.example .env
# edit .env: set AI_PROVIDER (anthropic | openai | gemini) and the matching *_API_KEY
npm install
npm run dev        # starts on http://localhost:4000
```

Run the unit tests:

```bash
npm test
```

### 2. Frontend

```bash
cd frontend
cp .env.example .env
# NEXT_PUBLIC_API_BASE_URL should point at the backend, default http://localhost:4000
npm install
npm run dev        # starts on http://localhost:3000
```

Open `http://localhost:3000` and upload a CSV.

### 3. Docker (both services at once)

```bash
cp backend/.env.example .env   # docker-compose reads AI keys from the root .env
docker compose up --build
```

Frontend: `http://localhost:3000` · Backend: `http://localhost:4000`

### 4. Deploying it publicly (GitHub + Render)

See [`DEPLOYMENT.md`](./DEPLOYMENT.md) for the full step-by-step: pushing this
repo to a public GitHub repo, deploying `backend/` and `frontend/` as two
separate Render web services from that same repo, wiring their env vars
together (`NEXT_PUBLIC_API_BASE_URL` ↔ `FRONTEND_ORIGIN`), and how future
`git push`es automatically redeploy both.

## API

### `POST /api/import`

`multipart/form-data`, field name `file` (a `.csv`).

Response: `Content-Type: application/x-ndjson` — one JSON object per line:

```jsonc
// zero or more progress events while batches run
{"type":"progress","batchIndex":1,"totalBatches":4,"batchSize":15,"processedRows":0,"totalRows":58,"status":"processing"}
{"type":"progress", ..., "status":"retrying", "attempt":2, "message":"Retrying batch 1 (attempt 2/3)"}
{"type":"progress", ..., "status":"done"}

// exactly one final event
{
  "type": "result",
  "totalRows": 58,
  "totalImported": 55,
  "totalSkipped": 3,
  "imported": [ { "created_at": "...", "name": "...", "...": "..." } ],
  "skipped":  [ { "row": { /* original raw row */ }, "rowIndex": 12, "reason": "Missing both email and mobile number" } ]
}
```

### `GET /api/health`

Simple liveness check, returns the configured AI provider.

## CRM field-mapping rules (implemented exactly as specified)

- Allowed `crm_status`: `GOOD_LEAD_FOLLOW_UP`, `DID_NOT_CONNECT`, `BAD_LEAD`, `SALE_DONE` (else blank).
- Allowed `data_source`: `leads_on_demand`, `meridian_tower`, `eden_park`, `varah_swamy`, `sarjapur_plots` (else blank).
- `created_at` is normalized to a value safe for `new Date(created_at)`.
- Extra emails/phone numbers beyond the first are appended into `crm_note`.
- A row is skipped if it has **neither** an email **nor** a mobile number — enforced twice: once by the AI's own judgement, and again in code after mapping, so a hallucinated field can't sneak an invalid row through.
- All output values are single-line; embedded newlines are escaped as `\n`.

## Bonus features implemented

- ✅ Drag & drop upload (+ click-to-browse fallback)
- ✅ Live progress indicator during AI processing (streamed NDJSON, batch-by-batch)
- ✅ Streaming/incremental processing (batches are sent and rendered as they complete, not all-at-once)
- ✅ Retry mechanism for failed AI batches (exponential backoff + jitter, configurable via `MAX_RETRIES` / `RETRY_BASE_DELAY_MS`)
- ✅ Virtualized table for large CSVs (auto-enables past 200 rows using `react-window`)
- ✅ Dark mode (persisted, respects system preference, no flash-of-wrong-theme)
- ✅ Unit tests (batching/retry + record validation/normalization — `npm test` in `backend/`)
- ✅ Docker setup for both services + `docker-compose.yml`
- ✅ Downloadable sample CSV template on the upload screen
- ✅ CSV export of the imported result
- ✅ This README

## Additional polish beyond the assignment brief

A few things added on top of the explicit requirements/bonus list, based on
testing the app end-to-end as a real user would:

- **Total Skipped is cumulative, not just "last import".** Every skipped row,
  across every import you've ever done in a session, is kept (like `leads`
  already were) and shown in its own tab with the reason and which file it
  came from - not overwritten by the next import.
- **Styled confirmation dialogs for destructive actions.** Deleting a single
  lead or clicking "Clear all" shows a proper modal naming exactly what's
  about to be deleted, instead of the browser's native `confirm()` popup.
- **Search narrowed to lead name + email** (dropped phone-number matching,
  which was noisy/ambiguous to match against formatted numbers).
- **Size-aware upload errors.** Oversized files show the file's actual size
  against the 5MB limit (e.g. "File size is 7.42MB, but the maximum allowed
  size is 5MB"), not just a generic rejection.
- **A progress bar that doesn't look broken on small files.** With only one
  AI batch (any CSV under `BATCH_SIZE` rows), the bar animates smoothly while
  waiting on the AI response instead of sitting at 0% and jumping to 100% the
  instant it returns.
- **Collapsible sidebar**, collapse toggle as a small icon docked on the
  sidebar's edge rather than a full-width button.

## Tech stack

- **Frontend:** Next.js 14 (App Router), React, TypeScript, Tailwind CSS, Papaparse, react-window
- **Backend:** Node.js, Express, TypeScript, Multer, csv-parse
- **AI:** provider-agnostic — Anthropic Claude, OpenAI, or Gemini, switchable via `AI_PROVIDER`
- **Tests:** Vitest

## Notes on production readiness

- File size/type are validated on both the client (fast feedback) and the
  server (never trust the client).
- The backend is stateless — no database is used; every import is processed
  and returned in one streamed request, matching the assignment's "optional
  database" note. A `leads` table could be added later without touching the
  extraction pipeline.
- Because AI provider calls are isolated behind `services/aiExtraction.ts`,
  swapping providers or adding a new one is a small, contained change.
