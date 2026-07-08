# Local Testing Guide

This walks through running the project locally and verifying every requirement
and bonus point from the assignment using the sample files in `test-data/`.

## 1. Run it locally

**Terminal 1 — backend**
```bash
cd backend
cp .env.example .env
```
Open `.env` and set:
```
AI_PROVIDER=anthropic          # or openai / gemini
ANTHROPIC_API_KEY=sk-ant-...   # your real key
```
Then:
```bash
npm install
npm run dev
```
You should see: `GrowEasy CSV Importer backend running on http://localhost:4000`

Sanity check it's alive:
```bash
curl http://localhost:4000/api/health
# {"status":"ok","provider":"anthropic"}
```

**Terminal 2 — frontend**
```bash
cd frontend
cp .env.example .env      # default http://localhost:4000 is correct for local dev
npm install
npm run dev
```
Open **http://localhost:3000**.

**Run backend unit tests (bonus point: Unit tests):**
```bash
cd backend
npm test
```
Should show `17 passed`.

## 2. What you'll see (matches your reference screenshots)

- A left **sidebar** (GrowEasy logo, Main / Control Center sections) — resize the
  window below `1024px` to see it collapse into a hamburger menu.
- Default view is **Lead Sources**, with an "Import Leads via CSV" card. Click
  **Import CSV** → the modal opens (drag & drop zone, exactly like your first
  screenshot).
- Drop a file → the modal switches to a **preview table** with the filename/size
  bar and scrollable data (like your second screenshot) — nothing is sent to AI yet.
- Click **Upload File** → live progress ("Batch 2 of 4…") streams in.
- On success → click **View in Manage Leads** → you land on the **Manage Leads**
  table (like your third screenshot): search bar, status badges, Quality column,
  Load more pagination.
- Leads persist across refresh (stored in the browser) until you click "Clear all".

## 3. Test files and what each one proves

All files are in `test-data/`. Upload each through the **Lead Sources → Import CSV** modal.

| File | What it tests |
|---|---|
| `1_facebook_leads_export.csv` | Realistic Facebook Lead Ads column names (`full_name`, `email_address`, `phone_number`...). Also has rows missing email or missing phone — confirm those still import (only *both missing* should skip) and country codes with `+91`, spaces, or bare `91` all normalize correctly. |
| `2_google_ads_export.csv` | A completely different header set (`Name`, `Email`, `Phone Number`, `Ad Group`...) — proves the AI maps by meaning, not by exact header name. |
| `3_real_estate_crm_export.csv` | **Best one to check `data_source` mapping.** `project_name` values are literally "Meridian Tower", "Eden Park", "Varah Swamy", "Sarjapur Plots" (should map to the matching enum) and one row says "Unknown Project XYZ" (should map to `""`, not a hallucinated value). Also check `lead_status` free text ("Hot Lead", "Booked", "Not Interested", "Unreachable") maps sensibly to the 4 allowed `crm_status` values. |
| `4_messy_manual_spreadsheet.csv` | **The most important stress test.** Contains: a row with two emails in one cell (check the 2nd one lands in `crm_note`), a row with two phone numbers (same check), a row with **only a phone**, a row with **only an email**, a row with **neither** (must show up under the "Skipped" tab with a reason), a completely blank row, an unparseable date string (`not-a-real-date` — should be left as-is rather than invented), and non-English names (Turkish/Hindi) to confirm no crash on unicode. |
| `5_sales_report_export.csv` | Deal-stage language ("Closed Won", "Closed Lost", "In Progress", "No Response") instead of CRM terms — checks the AI infers `crm_status` from context, not exact keywords. |
| `6_large_dataset_300_rows.csv` | **Bonus: virtualization + multi-batch progress.** 300 rows → preview table should say "Virtualized rendering enabled" (kicks in above 200 rows) and stay smooth scrolling. Import should show ~20 progress steps (batch size 15) instead of one long freeze. |
| `7_manual_spreadsheet_minimal.csv` | Bare 3-column manual sheet (`Name, Contact, Email`) with a couple of missing fields — the "manually created spreadsheet" case from the assignment. |
| `8_headers_only_no_data.csv` | Header row with **zero data rows** — should show a clean error ("The CSV file has no data rows"), not a crash. |
| `9_wrong_file_type.txt` | Try uploading this — the dropzone should reject it immediately client-side ("Only .csv files are supported.") before it ever reaches the backend. |

### To test the >5MB file-size rejection
```bash
# from test-data/, makes a ~6MB file by repeating the 300-row file ~20x
head -1 6_large_dataset_300_rows.csv > 10_oversized.csv
for i in $(seq 1 20); do tail -n +2 6_large_dataset_300_rows.csv >> 10_oversized.csv; done
```
Upload `10_oversized.csv` — should be rejected with "File is too large. Max size is 5MB."

## 4. Bonus-point checklist

- **Drag & drop** — drag any file above the drop zone instead of clicking; the
  border should highlight.
- **Progress indicators** — visible automatically during any import (batch X of Y, %).
- **Streaming/incremental processing** — open browser DevTools → Network →
  click the `/api/import` request → you'll see the response arrive as
  multiple NDJSON lines over time, not one blocking response.
- **Retry mechanism** — temporarily set an invalid `ANTHROPIC_API_KEY` in
  `backend/.env`, restart the backend, and import a small file. You'll see
  the "Retrying batch 1 (attempt 2/3)…" amber banner, then the batch's rows
  land in "Skipped" with the real error as the reason (instead of the whole
  import dying).
- **Virtualized table** — use `6_large_dataset_300_rows.csv` (see above).
- **Dark mode** — toggle button top-right of any page; refresh the page to
  confirm it remembers your choice.
- **Unit tests** — `cd backend && npm test`.
- **Docker** — from the project root:
  ```bash
  cp backend/.env.example .env   # fill in your API key
  docker compose up --build
  ```
  Then open `http://localhost:3000` same as local dev.
- **Sample CSV template download** — visible on the modal's empty state / on
  the old full-page upload screen.
- **CSV export of results** — on the Manage Leads page this isn't wired to a
  button directly, but the same export logic used in `ResultView.tsx` can be
  reused; ask if you'd like it added as a button on Manage Leads too.

## 5. Things to deliberately try to break it

- Upload the same messy file twice — leads should just accumulate (append),
  not duplicate-detect (no dedup logic exists yet, by design — flag if you want it added).
- Click **Cancel** mid-preview, then upload a different file — state should
  reset cleanly with no stale rows.
- Shrink the browser to phone width — sidebar becomes a hamburger drawer,
  modal and tables stay usable with horizontal scroll.
