# Smart Medication Adherence Platform — Demonstration & Verification Runbook

This runbook provides a repeatable, evidence-based verification and live demonstration flow aligned with Section 16 and Appendix C of `docs/smart_medication_adherence_platform_project_report.md`.

---

## 1. Local & Emulator Setup

### Prerequisites
- Node.js 20+ (`npm install`)
- Python 3.11+ with virtual environment in `ai_service/.venv` (`pip install -r ai_service/requirements.txt`)
- Java runtime + Firebase CLI (`firebase-tools`) for local Firestore & Storage Emulators
- Google Chrome installed (for `playwright-core` E2E verification)

### Environment Variables
Copy `.env.example` to `.env.local` and supply project values. Keep server secrets strictly outside `NEXT_PUBLIC_*`:
- `FIREBASE_ADMIN_PROJECT_ID`, `FIREBASE_ADMIN_CLIENT_EMAIL`, `FIREBASE_ADMIN_PRIVATE_KEY` (for authenticated live Firestore/Auth/Storage routes)
- `INTERNAL_SERVICE_SECRET` (shared header secret between Next.js and FastAPI `ai_service`)
- `CRON_SECRET` (required for `POST /api/jobs/reminders`)
- `ALLOWED_ORIGINS` (explicit CORS allowlist for FastAPI `ai_service`)

> **Local Demo Testing Flag:** `ALLOW_DEMO_API_TOKEN=true` is intentionally unset in production and `.env.local`; supply it only when running automated demo E2E smoke tests.

---

## 2. Seeded Clinical & Demo Scenario (§16 Alignment)

The Demo Guest Sandbox (and baseline catalog seed in `src/lib/catalog/medicine-catalog.ts`) models a longitudinal chronic-care workflow:

- **Patient Persona (`demo_patient_eleanor`):** Daily glycemic and cardiovascular regimen (`Glucophage XR 500mg` Extended Release, `Lipitor 20mg`, `Zestril 10mg`), timezone-aware dose schedules, and verified biomarker records (`Hemoglobin A1c`, `Fasting Glucose`, `LDL Cholesterol`).
- **Consented Caregiver Persona (`demo_caregiver_sarah`):** Read-only dependent context scoped by patient consent (`VIEW_SCHEDULE`, `VIEW_DOSE_LOGS`, `VIEW_LAB_RESULTS`).

> **Appendix C Data Provenance Disclaimer:** Catalog price snapshots (`MEDICINE_PRICES`) and baseline interaction rules (`INTERACTION_REFERENCES`) use curated educational/reference seed entries with explicit timestamps (`observedAt`, `versionDate`) rather than a licensed commercial pharmacy API feed. Every price and clinical interaction notice requires licensed pharmacist or physician confirmation before altering therapy.

---

## 3. 5-Minute Live Demonstration Script

1. **Authentication & Session Persistence (`/login` -> `/dashboard`)**
   - Launch `/login` and choose **Patient Preview** (or authenticated Firebase Sign-In).
   - Reload `/dashboard` to verify persistent session hydration, today's chronological dose timeline, and missed-dose/adherence breakdown.

2. **Duplicate Ingredient & Drug Interaction Protection (`/medications/new`)**
   - Select **Cidophage 500mg** (Metformin Immediate Release) via quick barcode sample (`6221000100035`) or catalog search alongside active `Glucophage XR 500mg`.
   - Confirm immediate **Duplicate Active Ingredient: METFORMIN** alert and pharmacist/physician disclaimer.

3. **Formulation-Safe Cost Comparison (`/medications/cost-comparison`)**
   - Inspect **Glucophage XR 500mg (`EXTENDED`)** vs **Lipitor 20mg (`IMMEDIATE`)** to demonstrate that extended-release and immediate-release formulations are separated automatically, price per unit is ranked lowest-first, and snapshots older than 120 days are flagged stale.

4. **Laboratory Report Ingestion, Review & Grounded Assistant (`/lab-reports/upload` -> `/lab-reports/[id]`)**
   - Click **Load Sample Clinical Report** -> **Extract Biomarkers & Review**.
   - Review extracted confidence scores, edit/verify inequality reference bounds (`< 150`, `> 40`), ask the Clinical Report Explanation Assistant a question, confirm the extracted biomarkers into `/lab-results`, and review normalized longitudinal trends on `/lab-results/trends`.

5. **Caregiver Read-Only Enforcement & Privacy Controls**
   - Switch to **Caregiver Preview** on `/login` and confirm lab upload / dose commit mutations remain disabled for read-only caregiver sessions.
   - Review `/admin` (shows HTTP 403 / Admin role guard to non-admin users) and `/settings/privacy` (JSON data export & account erasure controls).

---

## 4. Automated Verification Commands

```powershell
# TypeScript & ESLint
npm run typecheck
npm run lint

# Production build
npm run build

# Standalone & Jest unit + API route integration suites
npm test
npx jest

# Firebase Firestore & Storage Security Rules (local emulator)
npx -y firebase-tools emulators:exec --only firestore,storage --project demo-smart-medication "node tests/rules/firebase.rules.test.mjs"

# Python AI & OCR microservice tests
Push-Location ai_service; .\.venv\Scripts\python.exe -m pytest tests -v; Pop-Location

# AI Extraction Precision/Recall & Hallucination Gate Benchmark
node tests/benchmarks/ai-extraction-eval.mjs

# Playwright E2E Smoke Suite against compiled Next.js production server
node tests/e2e/playwright.smoke.mjs
```
