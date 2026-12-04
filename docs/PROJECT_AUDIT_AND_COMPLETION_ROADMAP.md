# Smart Medication Adherence Platform — Comprehensive Project Audit, Gap Analysis & Completion Roadmap

| Audit Metadata | Details |
| :--- | :--- |
| **Project Name** | Smart Medication Adherence Platform |
| **Audit Date** | 2026-11-11 |
| **Requirements Baseline** | [smart_medication_adherence_platform_project_report.md](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/docs/smart_medication_adherence_platform_project_report.md) |
| **Workspace Root** | `c:/Users/janam/Documents/GitHub/Smart Medication` |
| **Audit Scope** | Full static repository inspection (`src/`, `ai_service/`, `firebase/`, `tests/`, `public/`, `scripts/`, root configs) + local runtime checks (`typecheck`, `lint`, `node tests`, `jest`, `pytest`, `next build`) |
| **Overall Completion** | **46.1%** weighted overall \| **56.5%** Core MVP scope |
| **Requirements Breakdown (28 Total)** | **4** Implemented \| **13** Partially Implemented \| **7** Not Implemented \| **4** Broken |
| **Confirmed Defects** | **20** (`DEF-01` .. `DEF-20`: **3 Critical**, **7 High**, **9 Medium**, **1 Low**) |
| **Critical / High Findings** | **12** distinct root findings (`DEF-01`..`DEF-10`: **3 Critical**, **7 High**, plus **2 High** verification/LLM-guardrail gaps `REQ-MOD-J-LLM`, `REQ-MOD-M-TEST`; mapped across `SEC-01`..`SEC-06`) |

> **Security & Evidence Policy:** Zero source, config, dependency, or requirements files were modified during this audit. Per security rules, no `.env.local` values, API keys, tokens, or fallback secrets are reproduced in this document—only variable names and file/line locations are cited. Functional behaviors requiring live Firebase Auth/Firestore/Cloud Storage deployment, an active `GEMINI_API_KEY`, Docker Compose networking, or physical camera hardware could not be executed locally and are explicitly marked **Not Verified**.

---

## 1. Executive Summary

### 1.1 What the Project Currently Contains
The repository implements an interactive full-stack **Smart Medication Adherence Platform** built with **Next.js 14.2.15 (App Router, TypeScript)**, **Tailwind CSS**, **Recharts**, **Firebase Web/Admin SDKs** (`Auth`, `Cloud Firestore`, `Cloud Storage`), client-side OCR/barcode packages (`tesseract.js`, `@zxing/browser`, `unpdf`), and a companion **Python FastAPI** microservice (`ai_service/`) using `pypdf` and `pytesseract`.

The application delivers 21 App Router pages across public landing/legal views, authentication flows, and a bilingual (`en` / `ar` RTL) dashboard shell covering medications, schedules, dose adherence history, laboratory report uploads, trend charts, caregiver dashboards, medicine cost comparisons, settings, and privacy export/deletion. A built-in local **Demo Mode** (`localStorage` + React state) lets evaluators walk through patient and caregiver journeys without live cloud dependencies.

### 1.2 Overall Completion Assessment
* **Weighted Overall Completion:** **46.1%** (across 6 engineering pillars weighted by scope and production criticality)
* **Core MVP Completion:** **56.5%** (against §4.1 MVP scope)
* **Core Functional Requirements (`FR-01`..`FR-15`):** **4 Implemented**, **9 Partially Implemented**, **1 Not Implemented** (`FR-06`), **1 Broken** (`FR-07`)
* **Extended 28-Item Compliance Matrix (FRs + Modules A–M):** **4 Implemented**, **13 Partially Implemented**, **7 Not Implemented**, **4 Broken**

### 1.3 Main Strengths
1. **Rich Frontend Feature Surface & UX Discipline:** Clean bilingual (`en`/`ar` RTL) App Router pages with dark/light theme support, responsive lists, charts, loading/empty/error UI states, and consistent medical disclaimers (`FR-15`) across landing, registration, terms, sidebar, cost comparison, and assistant views.
2. **Strong Deterministic Core Libraries:** Domain calculators in [timezone.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/lib/dates/timezone.ts), [analytics.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/lib/laboratory/analytics.ts), [schemas.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/lib/validation/schemas.ts), and duplicate active-ingredient checking in [medicine-catalog.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/lib/catalog/medicine-catalog.ts) enforce unit compatibility checks (`INCOMPATIBLE_UNITS`), Zod validation, and deterministic daily dose-slot matching.
3. **Solid Baseline Unit Test Pass Rate:** `npm run typecheck`, `npm run lint`, `npm test` (`21/21`), `npx jest --no-cache` (`24/24`), and FastAPI `pytest` (`9/9`) all pass cleanly.

### 1.4 Main Weaknesses
1. **Live Mode Security & Rules Breakdown:** Demo Mode masks severe defects in the live Firebase path. Firestore security rules reject every live caregiver read due to a document-ID prefix mismatch (`DEF-01`), allow authenticated users to self-escalate `role` to `'ADMIN'` (`DEF-02`), and block caregiver-triggered patient audit logs (`DEF-06`), while Cloud Storage rules reject every lab report upload due to a path segment mismatch (`DEF-03`).
2. **Unauthenticated Next.js AI/OCR Endpoints & Incomplete Deletion:** Three Next.js POST API routes have zero authentication, authorization, or rate limiting (`DEF-04`), and `DELETE /api/privacy/account` masks verification errors as HTTP `202` and leaves Cloud Storage objects behind (`DEF-05`).
3. **Broken Cross-Service & Scanned-PDF Pipelines:** Next.js `/api/recognize/medication` sends JSON to a FastAPI endpoint expecting `multipart/form-data` (`DEF-08`), FastAPI decodes uploaded binary images as UTF-8 instead of running OCR/barcode decoding (`DEF-08`), and neither Next.js (`unpdf`) nor FastAPI (`pypdf`) rasterizes scanned image-only PDFs (`DEF-10`).
4. **No Server-Side Scheduler or Push Delivery:** Adherence generation and missed-dose escalation (`syncDailyDoseEvents`) only run when the patient has the browser open, capped at `limit(100)`, with no Web Push delivery worker (`DEF-09`).
5. **Production Build Failure:** `npm run build` fails on `src/app/layout.tsx` (`next/font/google`) when Google Fonts endpoints hit TLS verification errors (`UNABLE_TO_VERIFY_LEAF_SIGNATURE`, `DEF-16`).

### 1.5 Top Production & Submission Blockers
| Rank | Blocker ID | Summary |
| :--- | :--- | :--- |
| 1 | `DEF-01`, `DEF-06` | Caregiver Firestore document ID mismatch (`{patient}_{cg}` vs `rel_{patient}_{cg}` vs `rel_{cg}_{patient}`) breaks all live caregiver access and audit logging. |
| 2 | `DEF-02` | `firebase/firestore.rules` permits any owner to overwrite `role` to `'ADMIN'`, `accountStatus`, or `email`. |
| 3 | `DEF-03` | `firebase/storage.rules` (`{reportId}/{fileName}`) blocks `laboratory/actions.ts` (`{reportId}_{safeName}`) lab file preservation. |
| 4 | `DEF-04`, `DEF-05` | Unauthenticated `/api/*` AI/OCR routes, caller-trusted clinical payloads, and HTTP `202` auth-error masking + orphan Storage files on account deletion. |
| 5 | `DEF-08`, `DEF-10` | Broken `/api/recognize/medication` <-> FastAPI multipart contract and silent failure on scanned image-only lab PDFs. |
| 6 | `DEF-09`, `DEF-16` | Missing background reminder/push scheduler and failing `next build` due to `next/font/google` TLS failure. |

---

## 2. Actual Project Architecture

### 2.1 Proposal vs. Actual Implementation Stack
The requirements report (§8) proposed a relational SQL backend (Django/FastAPI + PostgreSQL + Celery/Redis + S3/GCS). While maintaining the repository's existing architecture per audit rules, the actual codebase uses a **Next.js + Firebase serverless architecture** paired with an **optional Python FastAPI OCR microservice**:

| Architectural Layer | Proposed in Report (§8) | Actual Repository Implementation | Evidence |
| :--- | :--- | :--- | :--- |
| **Frontend & App Host** | React / Next.js Web App | **Next.js 14.2.15** (App Router), React 18.3.1, TypeScript, Tailwind CSS 3.4, Lucide icons, Recharts 2.12 | [package.json](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/package.json), [src/app/layout.tsx](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/app/layout.tsx) |
| **Primary Backend** | REST API service (Django/FastAPI) | **Split hybrid:** Client-side browser Firebase SDK calls in `src/features/*` + 5 Next.js Route Handlers (`src/app/api/*`) | [src/features/](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/features/medications/actions.ts), [src/app/api/](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/app/api/health/route.ts) |
| **Database** | Relational DB (PostgreSQL) with FKs | **Google Cloud Firestore (NoSQL)** (`users/{uid}/*` subcollections + top-level caregiver/catalog collections) + `localStorage` Demo Mode | [firebase/firestore.rules](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/firebase/firestore.rules), [src/lib/firebase/client.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/lib/firebase/client.ts) |
| **File Storage** | Object storage with short-lived signed URLs | **Firebase Cloud Storage** (`firebase/storage.rules`) storing persistent `getDownloadURL` tokens in Firestore (`labReports`) | [firebase/storage.rules](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/firebase/storage.rules), [laboratory/actions.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/features/laboratory/actions.ts#L276-L342) |
| **Authentication** | RBAC API JWT/Session auth | **Firebase Auth** (Email/Password, Google OAuth, password reset) + client Demo Auth context (`PATIENT`/`CAREGIVER`/`ADMIN`) | [auth-context.tsx](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/lib/firebase/auth-context.tsx) |
| **AI / OCR / Parsing** | Worker pipeline (OCR, NER/LLM, Rules) | Browser **`tesseract.js`** + **`@zxing/browser`** + Next.js **`unpdf`** + deterministic regex/catalog TS + optional **`ai_service` FastAPI** (`pypdf`/`pytesseract`) + optional **Gemini 2.5 Flash** REST API | [extract/lab-report/route.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/app/api/extract/lab-report/route.ts), [ai_service/app/main.py](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/ai_service/app/main.py), [ai/report-assistant/route.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/app/api/ai/report-assistant/route.ts) |
| **Background Jobs / Push** | Scheduled reminders & escalation worker | **Client-only effect hook** (`syncDailyDoseEvents`) + local browser notifications via `public/sw.js` (no server cron or Web Push sender) | [schedules/events.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/features/schedules/events.ts), [public/sw.js](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/public/sw.js) |
| **Infrastructure** | Containerized services | `Dockerfile` (Next.js standalone), `ai_service/Dockerfile`, `docker-compose.yml`, `firebase.json`, `scripts/run-all-tests.ps1` | [docker-compose.yml](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/docker-compose.yml), [firebase.json](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/firebase.json) |

### 2.2 Frontend Architecture
* **Entry & Global Providers:** [src/app/layout.tsx](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/app/layout.tsx) wraps pages with theme (`theme-context.tsx`), language EN/AR (`language-context.tsx`), authentication (`auth-context.tsx`), caregiver context (`caregiver-context.tsx`), toast notifications, and service-worker registration (`components/pwa-register.tsx`).
* **Route Groups:**
  * Public & Legal: `/`, `/privacy`, `/terms`, `error.tsx`, `not-found.tsx`
  * Auth: `/(auth)/login`, `/(auth)/register`, `/(auth)/forgot-password`
  * Dashboard (`/(dashboard)/*`): `/dashboard`, `/medications`, `/medications/new`, `/medications/[id]`, `/medications/cost-comparison`, `/dose-history`, `/lab-reports`, `/lab-reports/upload`, `/lab-reports/[id]`, `/lab-results`, `/lab-results/trends`, `/caregivers`, `/settings`, `/privacy-center`
* **State Pattern:** Every feature module in `src/features/*` embeds dual branches checking demo vs live Firebase mode (`isDemoMode` / local storage helpers vs `getFirestoreDb()`), creating architectural drift (`ARC-01`).

### 2.3 Backend & Component Communication
```
[Browser UI (Next.js Client Components)]
   |
   +--> Direct Firebase Web SDK Reads/Writes (medications, schedules, doseLogs, doseEvents,
   |    labReports, labResults, caregiverRelationships, notifications, auditLogs)
   |       \--> Guarded ONLY by firebase/firestore.rules & firebase/storage.rules
   |
   +--> Next.js Route Handlers (src/app/api/*):
          |-- GET  /api/health                 (static health JSON)
          |-- POST /api/extract/lab-report     (no auth) --> [AI_SERVICE_URL/extract/lab-report/upload]
          |                                                  OR fallback unpdf + fallback-extractor.ts
          |-- POST /api/recognize/medication   (no auth) --> barcode catalog -> [broken JSON call to AI_SERVICE_URL]
          |                                                  OR fallback medicine-catalog.ts
          |-- POST /api/ai/report-assistant    (no auth) --> report-assistant.ts -> [Gemini 2.5 Flash REST API]
          \-- DELETE /api/privacy/account      (Bearer token verified via Firebase Admin SDK;
                                                catches errors to HTTP 202; misses Storage deletion)
```

---

## 3. Overall Completion Assessment

### 3.1 Scoring Methodology
Completion percentages are calculated strictly from **verified requirement and capability conformance**, not raw file counts. Each capability within a pillar is scored against its expected specification in `smart_medication_adherence_platform_project_report.md`:
* `1.00` = Verified complete in code and consistent across live/demo boundaries
* `0.50`–`0.85` = Partially implemented (proportioned to verified sub-criteria minus active bugs)
* `0.10`–`0.45` = Broken or fatally blocked (minimal working surface, core path nonfunctional)
* `0.00` = Not implemented or completely unverified security/test gate

Overall completion uses a weighted average reflecting architectural & safety importance:
`Overall = (0.20 × Frontend) + (0.20 × Backend) + (0.15 × Database) + (0.15 × AI/Pipeline) + (0.15 × Security) + (0.15 × Testing)`

### 3.2 Domain Completion Breakdown

| Pillar | Weight | Score | Calculation Summary (Itemized Evidence) | Verification Confidence |
| :--- | :---: | :---: | :--- | :--- |
| **Frontend** | 20% | **74.2%** | 12 UI domains (`8.90 / 12`): Public/Legal `1.0`, Auth `1.0`, Shell/i18n/Theme `0.85`, Patient Dash/Reminder modal `0.75`, Caregiver Dash `0.75`, Meds/Scanner UI `0.70`, Cost/Safety UI `0.80`, Dose History `0.85`, Lab Upload/Review `0.75`, Lab Results/Trends `0.75`, Settings/Privacy UI `0.75`, Admin UI `0.0`. | **UI Verified / Live Cloud Persistence Not Verified** |
| **Backend** | 20% | **46.2%** | 13 backend capabilities (`6.00 / 13`): `/api/health` `0.50`, `/api/extract/lab-report` `0.40`, `/api/recognize/medication` `0.25`, `/api/ai/report-assistant` `0.40`, `/api/privacy/account` `0.35`, Med/Schedule actions `0.65`, Dose/Sync actions `0.60`, Caregiver/Audit actions `0.35`, Lab actions `0.45`, FastAPI service `0.35`, Background/Push worker `0.00`, Settings actions `0.85`, Privacy export actions `0.85`. | **Route & TS Logic Audited / FastAPI Tested via Mock** |
| **Database & Storage** | 15% | **41.0%** | 10 data layers (`4.10 / 10`): Patient/Med/Dose entities `0.75`, Lab entities `0.65`, Caregiver/Consent `0.25`, Audit/Notifications `0.55`, NotificationPrefs `0.85`, Catalog/Price/Interaction collections `0.15`, `firestore.rules` isolation `0.15`, `firestore.indexes.json` `0.60`, `storage.rules` & uploads `0.20`, Retention/Backup/TTL `0.00`. | **Schema & Rules Audited / Live Emulator Not Verified** |
| **AI & Data Pipeline** | 15% | **50.0%** | 12 Phase-5 components (`6.00 / 12`): Client OCR `0.60`, Barcode `0.65`, Entity Matching `0.55`, PDF/Image Extraction `0.30`, Lab Value/Range Norm `0.50`, Confidence Scoring `0.40`, Duplicate Ingredient Check `0.75`, Interactions `0.45`, Lab Trends `0.85`, Adherence Calc `0.60`, LLM Report Assistant `0.35`, AI Benchmark Eval `0.00`. | **Deterministic Logic Verified / Live OCR, Camera, Gemini Not Verified** |
| **Security & Privacy** | 15% | **29.5%** | 10 security controls (`2.95 / 10`): Client Firebase Auth `0.75`, API Route Auth/Tenant `0.15`, Firestore Rule Isolation/RBAC `0.10`, Storage Privacy/Signed URLs `0.15`, Rate Limiting `0.00`, Input Validation & CORS `0.65`, Audit Log Integrity `0.50`, Deletion/Export/Retention `0.35`, PWA PHI Cache & Secret Hygiene `0.30`, Security Headers/Rules Tests `0.00`. | **Static Audit Verified / Runtime Enforcement Not Verified** |
| **Testing & Verification** | 15% | **26.4%** | 7 QA gates (`1.85 / 7`): Domain Unit Tests `0.75`, FastAPI Unit Tests `0.55`, Next.js API Route Tests `0.00`, Firebase Rules Emulator Tests `0.00`, E2E Browser Tests `0.00`, AI/OCR Benchmark Suite `0.00`, Build/Typecheck/Lint (`next build` FAILS) `0.55`. | **Executed Locally** |
| **Core MVP Scope (§4.1)** | — | **56.5%** | 10 §4.1 MVP capabilities (`5.65 / 10`): Auth `0.70`, Meds & Schedules `0.75`, Adherence & Reminders `0.55`, Caregiver Read Access `0.15` (`DEF-01`), Lab Upload & Extract `0.40` (`DEF-03`/`DEF-10`), Lab Trends `0.85`, Safety Check `0.60`, Cost Comparison `0.60`, UX/i18n/Disclaimers `0.80`, Build/Live Persistence Readiness `0.25`. | **Demo Flow Verified / Live Cloud Not Verified** |
| **Weighted Overall** | **100%** | **46.1%** | `(0.20×74.2) + (0.20×46.2) + (0.15×41.0) + (0.15×50.0) + (0.15×29.5) + (0.15×26.4)` = **`46.12%`** | **Combined Audit Total** |

### 3.3 Verified vs. Not Verified Runtime Boundary
* **Verified Directly by Execution or Static Code Trace:** TypeScript compilation (`tsc --noEmit`), ESLint (`next lint`), 21 Node logic tests (`tests/run-tests.mjs`), 24 Jest unit tests (`tests/*.test.ts`), 9 Python FastAPI/parser tests (`ai_service/tests/`), Next.js production build failure (`npm run build`), exact Firestore/Storage rules syntax vs client action code, exact API payload schemas, and UI component presence.
* **Not Verified (Environment / Credentials Unavailable):** Live Firebase Auth sign-in/OAuth/password-reset flows, deployed Firestore/Storage rule execution in Firebase Emulators or GCP, real `GEMINI_API_KEY` LLM completions, physical camera barcode detection via `@zxing/browser`, client image OCR accuracy across real prescription packages via `tesseract.js`, live Web Push VAPID delivery, and multi-container Docker Compose networking.

---

## 4. Requirements Compliance Matrix

### 4.1 Matrix Summary Tally
* **Core Functional Requirements (`FR-01` .. `FR-15`):** **4 Implemented**, **9 Partially Implemented**, **1 Not Implemented**, **1 Broken** (**15 Total**)
* **Additional Module, Security, Architecture & Testing Requirements:** **0 Implemented**, **4 Partially Implemented**, **6 Not Implemented**, **3 Broken** (**13 Total**)
* **Combined Audited Matrix:** **4 Implemented**, **13 Partially Implemented**, **7 Not Implemented**, **4 Broken** (**28 Total**)

### 4.2 Full Requirements Compliance Table

| Requirement | Status | Evidence | Missing Work | Severity |
| :--- | :--- | :--- | :--- | :--- |
| **FR-01**: Auth, RBAC, patient/caregiver profiles & account recovery | **Partially Implemented** | [auth-context.tsx](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/lib/firebase/auth-context.tsx), [(auth)/login/page.tsx](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/app/(auth)/login/page.tsx), [(auth)/register/page.tsx](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/app/(auth)/register/page.tsx), [(auth)/forgot-password/page.tsx](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/app/(auth)/forgot-password/page.tsx) | Block `role`/`accountStatus`/`email` self-update in `firestore.rules` (`DEF-02`), fix Demo restore with `user===null` (`DEF-11`), verify live OAuth/email flows, implement `ADMIN` RBAC | **CRITICAL** (`DEF-02`) |
| **FR-02**: Add, edit, pause, archive medication & schedule | **Partially Implemented** | [medications/actions.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/features/medications/actions.ts#L250-L570), [medications/new/page.tsx](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/app/(dashboard)/medications/new/page.tsx), [medications/[id]/page.tsx](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/app/(dashboard)/medications/%5Bid%5D/page.tsx) | Fix Firestore `updateMedication` missing linked schedule `active` sync (`DEF-14`), fix `"INTERVAL"`/`"PRN"` label bug (`DEF-12`), verify live persistence | **MEDIUM** |
| **FR-03**: Store med name, active ingredient, strength, form, instructions, schedule & entry source | **Implemented** | [src/types/index.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/types/index.ts#L31-L82), [schemas.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/lib/validation/schemas.ts#L1-L70), [medications/actions.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/features/medications/actions.ts) | Optional package photo upload (`packageImageUrl`) tracked under `REQ-MOD-B-MEDIA` | **LOW** |
| **FR-04**: Time-zone-aware schedule generation, reminders & duplicate prevention | **Partially Implemented** | [timezone.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/lib/dates/timezone.ts#L1-L166), [schedules/events.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/features/schedules/events.ts#L80-L234) | Add server-side cron/push worker, remove `limit(100)` truncation (`DEF-09`), match `log.scheduleId` in `generateDailySlots` (`DEF-17`), verify TZ edge cases | **HIGH** (`DEF-09`) |
| **FR-05**: Dose confirmation (`TAKEN`/`SKIPPED`/`MISSED`/`UNCONFIRMED`), timestamps & history | **Implemented** | [dose-logs/actions.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/features/dose-logs/actions.ts#L80-L165), [dose-history/page.tsx](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/app/(dashboard)/dose-history/page.tsx) | Add server pagination (>50/100 limit) and compensatory double-dose safety warning (§10.2 #5, `DEF-18`) | **MEDIUM** (`DEF-18`) |
| **FR-06**: Treat confirmed doses explicitly as user-reported events, not proof of ingestion | **Not Implemented** | [src/types/index.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/types/index.ts#L100) defines unused `DoseLog.isUserReported`; `logDose` never sets it; UI lacks wording | Populate `isUserReported: true` in `logDose` and surface clear user-reported framing on Dashboard, Dose History & Caregiver alerts (`DEF-18`) | **MEDIUM** |
| **FR-07**: Invite caregiver, manage consent scopes, revoke access & isolate data | **Broken** | [caregivers/actions.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/features/caregivers/actions.ts#L150-L405), [caregiver-context.tsx](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/lib/caregivers/caregiver-context.tsx), [firestore.rules](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/firebase/firestore.rules#L13-L22) | Align `caregiverRelationships` doc ID schema between rules & code (`DEF-01`), fix caregiver audit write (`DEF-06`), record consent history/`revokedAt` (`DEF-20`) | **CRITICAL** (`DEF-01`) |
| **FR-08**: Upload PDF/image lab report, extract values, allow side-by-side edit before save | **Partially Implemented** | [lab-reports/upload/page.tsx](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/app/(dashboard)/lab-reports/upload/page.tsx), [lab-reports/[id]/page.tsx](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/app/(dashboard)/lab-reports/%5Bid%5D/page.tsx), [laboratory/actions.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/features/laboratory/actions.ts#L260-L470) | Fix Storage upload path (`DEF-03`), fix scanned-PDF OCR fallback (`DEF-10`), deduplicate live `confirmLabResults` (`DEF-07`) | **CRITICAL** (`DEF-03`) |
| **FR-09**: Preserve extracted value, unit, test date, reference range, source report & confidence | **Partially Implemented** | [src/types/index.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/types/index.ts#L160-L176), [laboratory/actions.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/features/laboratory/actions.ts#L444-L460), [fallback-extractor.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/lib/ai/fallback-extractor.ts) | Persist `confidence` in `confirmLabResults` (`DEF-07`), parse `<`/`>` inequality ref ranges (`DEF-15`), fix `"undefined"` UI display (`DEF-13`) | **HIGH** (`DEF-07`, `DEF-15`) |
| **FR-10**: Longitudinal lab trend charts, unit compatibility validation & source traceability | **Implemented** | [analytics.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/lib/laboratory/analytics.ts#L1-L286), [lab-results/trends/page.tsx](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/app/(dashboard)/lab-results/trends/page.tsx), verified by Jest & Node tests | Fix `"undefined - ..."` ref-range label in trends table (`DEF-13`) | **LOW** |
| **FR-11**: Medicine package barcode/OCR capture, normalization, matching & confirmation | **Partially Implemented** | [medications/new/page.tsx](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/app/(dashboard)/medications/new/page.tsx#L101-L350), [api/recognize/medication/route.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/app/api/recognize/medication/route.ts), [medicine-catalog.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/lib/catalog/medicine-catalog.ts) | Fix Next-to-FastAPI multipart/image contract (`DEF-08`), add Arabic `"ara"` OCR, back matching with Firestore catalog (`DEF-19`) | **HIGH** (`DEF-08`) |
| **FR-12**: Strength/form-compatible cost comparison, price/unit, source, date & warnings | **Partially Implemented** | [medicine-catalog.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/lib/catalog/medicine-catalog.ts#L650-L929), [cost-comparison/page.tsx](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/app/(dashboard)/medications/cost-comparison/page.tsx) | Migrate 11 hardcoded EGP prices (`DEF-19`) to Firestore `medicinePrices`, enforce `releaseType` compatibility, add governed import workflow | **MEDIUM** (`DEF-19`) |
| **FR-13**: Audit logging for auth, consent grants/revocations, record edits & deletions | **Partially Implemented** | [audit/logger.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/lib/audit/logger.ts#L1-L123), [firestore.rules](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/firebase/firestore.rules#L85-L90) | Fix caregiver consent audit log rule failure (`DEF-06`), add server-side API route & admin audit logging | **HIGH** (`DEF-06`) |
| **FR-14**: Data deletion, export & retention enforcement | **Partially Implemented** | [privacy/actions.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/features/privacy/actions.ts#L1-L186), [api/privacy/account/route.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/app/api/privacy/account/route.ts#L1-L74) | Reject unverified tokens strictly instead of HTTP 202 fallback, delete Storage files, chunk >500-op Firestore batches (`DEF-05`), define retention TTL | **HIGH** (`DEF-05`) |
| **FR-15**: Clear medical disclaimer (non-diagnostic, non-prescribing, consult professional) | **Implemented** | [page.tsx](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/app/page.tsx), [register/page.tsx](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/app/(auth)/register/page.tsx), [terms/page.tsx](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/app/terms/page.tsx), [cost-comparison/page.tsx](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/app/(dashboard)/medications/cost-comparison/page.tsx) | Render unused `dashboard.disclaimerNotice` (`translations.ts:115,492`) and add missed-dose non-doubling notice (§10.2 #5, `DEF-18`) | **LOW** |
| **REQ-MOD-C-BG**: Server-side reminder scheduler, Web Push (`VAPID`) & caregiver escalation delivery | **Not Implemented** | Only client-side `syncDailyDoseEvents` ([events.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/features/schedules/events.ts#L112-L234)) + passive [sw.js](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/public/sw.js#L102-L119); no `web-push` dependency or `VAPID` key | Implement scheduled server worker/cron, VAPID subscription management, real push dispatch & SW `'take'` action handler (`DEF-09`) | **HIGH** |
| **REQ-MOD-H-SAFETY**: Duplicate active ingredient & drug interaction detection | **Partially Implemented** | `checkMedicationSafety` in [medicine-catalog.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/lib/catalog/medicine-catalog.ts) | Move 7 hardcoded pairs to Firestore `interactionReferences`, add data-coverage provenance & unknown-drug caveat (`DEF-19`) | **MEDIUM** |
| **REQ-MOD-J-LLM**: Grounded LLM report explanations with hallucination guardrails & error handling | **Partially Implemented** | [report-assistant.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/lib/ai/report-assistant.ts), [api/ai/report-assistant/route.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/app/api/ai/report-assistant/route.ts) | Authenticate & fetch verified Firestore `LabResult` server-side, validate Gemini output numbers/disclaimers, avoid silent error fallback (`DEF-04`, `DEF-20`) | **HIGH** |
| **REQ-MOD-F-OCR**: Image/scanned-PDF OCR extraction & bilingual `eng+ara` support | **Broken** | [extract/lab-report/route.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/app/api/extract/lab-report/route.ts#L114), [ai_service/app/main.py](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/ai_service/app/main.py#L85-L106) | Add PDF-to-image rasterization + OCR fallback (`DEF-10`), add `tesseract-ocr-ara` in `ai_service/Dockerfile` (`DEF-19`), unify TS/Python parser logic (`DEF-15`) | **HIGH** (`DEF-10`) |
| **REQ-MOD-D-ADMIN**: Administrator role dashboards & curated catalog/price governance | **Not Implemented** | `'ADMIN'` exists in [src/types/index.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/types/index.ts#L8); `firestore.rules` leaves catalog write disabled; zero Admin UI/APIs | Build protected Admin RBAC verification, Admin routes for `medicationCatalog`, `medicinePrices`, `interactionReferences`, and verification audit logs | **MEDIUM** |
| **REQ-MOD-B-MEDIA**: Medication package photo upload & Storage integration | **Not Implemented** | [storage.rules](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/firebase/storage.rules#L38-L42) allows `medicationPhotos/{fileName}`, but [medications/new/page.tsx](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/app/(dashboard)/medications/new/page.tsx#L266-L324) skips upload | Implement optional Storage upload in medication add/scan workflow & clean up on med/account delete | **LOW** |
| **REQ-MOD-K-UX**: Bilingual RTL UX, responsive layout, loading/error/empty states & A11y | **Partially Implemented** | [globals.css](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/app/globals.css), `src/components/ui/*`, [translations.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/lib/i18n/translations.ts) | Fix `"INTERVAL"`/`"PRN"` & `"undefined"` labels (`DEF-12`, `DEF-13`), verify WCAG keyboard/screen-reader accessibility & Arabic coverage across dynamic findings | **MEDIUM** |
| **REQ-MOD-L-APIAUTH**: Backend Next.js API authentication, tenant checks & rate limiting | **Not Implemented** | 3 of 4 mutating/AI API routes (`extract`, `recognize`, `report-assistant`) allow anonymous unauthenticated requests without rate limiting | Require verified Firebase ID token, enforce rate limiting & file size/MIME validation on all routes (`DEF-04`) | **HIGH** (`DEF-04`) |
| **REQ-MOD-L-RULES**: Firestore & Cloud Storage Security Rule Alignment | **Broken** | [firestore.rules](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/firebase/firestore.rules), [storage.rules](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/firebase/storage.rules) | Fix caregiver rule prefix (`DEF-01`), lock sensitive user profile fields (`DEF-02`), align Storage path + caregiver lab read (`DEF-03`), fix caregiver audit rule (`DEF-06`) | **CRITICAL** (`DEF-01`..`03`) |
| **REQ-MOD-L-RET**: Cloud Storage deletion completeness, retention/TTL & SW PHI cache hygiene | **Not Implemented** | [api/privacy/account/route.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/app/api/privacy/account/route.ts), [public/sw.js](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/public/sw.js#L51-L60) | Delete all user Storage objects on account deletion (`DEF-05`), bypass CacheStorage for authenticated/PHI routes (`DEF-09`), configure Firestore/Storage TTL | **HIGH** |
| **REQ-MOD-M-EVAL**: AI/OCR precision/recall & LLM hallucination benchmark (§7.8) | **Not Implemented** | Zero synthetic/consented evaluation corpus or OCR/matching/hallucination benchmark script | Create anonymized synthetic test dataset for lab PDFs/images, medicine packages & LLM summaries + automated evaluation metrics | **MEDIUM** |
| **REQ-MOD-M-TEST**: Unit, API integration, Security Rules & E2E test suites (§12) | **Partially Implemented** | 21 Node tests, 24 Jest tests, 9 FastAPI `pytest` tests pass; zero Next.js API handler tests, zero Firebase Emulator rules tests, zero E2E tests | Add Next.js API tests, `@firebase/rules-unit-testing` security tests, and Playwright E2E tests | **HIGH** |
| **REQ-INFRA-BUILD**: Reproducible Next.js build, config consistency & readiness checks | **Broken** | `npm run build` fails on `next/font/google` TLS error (`DEF-16`); 3 conflicting Firebase fallback `projectId`s (`DEF-11`); `/api/health` is static | Self-host or guard Google font imports (`DEF-16`), remove hardcoded Firebase fallback config (`DEF-11`), add dependency readiness checks to `/api/health` | **HIGH** (`DEF-16`) |

### 4.3 Sub-Module A–M Rollup Reference
* **A. Auth & User Management:** `FR-01`, `REQ-MOD-D-ADMIN`, `DEF-02`, `DEF-11` (Client flows built; privilege lock & Admin enforcement missing).
* **B. Medication Management:** `FR-02`, `FR-03`, `REQ-MOD-B-MEDIA`, `DEF-12`, `DEF-14`, `DEF-19`.
* **C. Reminders & Adherence Tracking:** `FR-04`, `FR-05`, `FR-06`, `REQ-MOD-C-BG`, `DEF-09`, `DEF-17`, `DEF-18`.
* **D. Caregiver Management:** `FR-07`, `REQ-MOD-L-RULES`, `DEF-01`, `DEF-06`, `DEF-20`.
* **E. Medicine Scanner & Recognition:** `FR-11`, `DEF-08`, `DEF-19`.
* **F. Laboratory Reports:** `FR-08`, `FR-09`, `REQ-MOD-F-OCR`, `DEF-03`, `DEF-07`, `DEF-10`, `DEF-13`, `DEF-15`.
* **G. Laboratory Trends & Analytics:** `FR-10`, `DEF-13`, `DEF-15`.
* **H. Medication Safety:** `REQ-MOD-H-SAFETY`, `DEF-19`.
* **I. Medicine Cost Comparison:** `FR-12`, `DEF-19`.
* **J. AI Report Assistant:** `REQ-MOD-J-LLM`, `DEF-04`, `DEF-20`.
* **K. Dashboard & UX:** `FR-15`, `REQ-MOD-K-UX`, `DEF-12`, `DEF-13`, `DEF-18`.
* **L. Security & Privacy:** `FR-13`, `FR-14`, `REQ-MOD-L-APIAUTH`, `REQ-MOD-L-RULES`, `REQ-MOD-L-RET`, `DEF-01`..`DEF-06`, `DEF-09`.
* **M. Testing & Reliability:** `REQ-MOD-M-EVAL`, `REQ-MOD-M-TEST`, `REQ-INFRA-BUILD`, `DEF-16`.

---

## 5. Detailed Missing Features

### `MF-01` — Server-Side Reminder Scheduler, Web Push & Escalation Worker (`FR-04`, `REQ-MOD-C-BG`, `DEF-09`)
* **Expected Behavior (§8, §10.2):** Dose slots are generated reliably in the background according to each patient's IANA timezone, Web Push reminders are sent even when the app tab is closed, and unconfirmed doses after `escalationThresholdMinutes` trigger real caregiver notifications.
* **Current Behavior:** `syncDailyDoseEvents` ([events.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/features/schedules/events.ts#L112-L234)) only executes in active browser mounts, reads `doseEvents` with `limit(100)` unsorted, uses a passive Service Worker ([sw.js](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/public/sw.js#L102-L119)) that does not persist `'take'` clicks or receive server pushes, and neither `web-push` nor `NEXT_PUBLIC_VAPID_PUBLIC_KEY` is configured.
* **Exact Files:** [src/features/schedules/events.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/features/schedules/events.ts), [public/sw.js](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/public/sw.js), [components/pwa-register.tsx](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/components/pwa-register.tsx), [components/reminders/active-reminder-alert.tsx](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/components/reminders/active-reminder-alert.tsx).
* **Recommended Implementation & Acceptance Criteria:** Create a server-side scheduled cron/cloud endpoint protected by a secret/IAM token that computes pending slots with `adminDb`, sends Web Push messages via VAPID (`web-push`) to registered `pushSubscriptions`, creates caregiver escalation notifications, and triggers `POST /api/doses/log` on SW `'take'` notification action. Accepts tests proving overdue escalation fires with zero browser tabs open.

### `MF-02` — API Gateway Auth, Tenant Authorization & Rate Limiting (`REQ-MOD-L-APIAUTH`, `DEF-04`)
* **Expected Behavior (§11.2):** Every non-health backend API route verifies the caller's Firebase ID token, authorizes patient/caregiver ownership before accessing data or calling external AI/OCR engines, enforces upload size/MIME limits server-side, and throttles abuse.
* **Current Behavior:** `/api/extract/lab-report`, `/api/recognize/medication`, and `/api/ai/report-assistant` accept unauthenticated `POST` requests without token verification, size/MIME limits, or rate limiting.
* **Exact Files:** [extract/lab-report/route.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/app/api/extract/lab-report/route.ts), [recognize/medication/route.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/app/api/recognize/medication/route.ts), [ai/report-assistant/route.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/app/api/ai/report-assistant/route.ts).
* **Recommended Implementation & Acceptance Criteria:** Extract a shared Firebase ID token + rate-limit + MIME/size guard middleware helper (`requireAuthenticatedUser`) using `adminAuth.verifyIdToken`, validate `reportId` ownership inside `/api/ai/report-assistant` via `adminDb`, and confirm unauthenticated requests receive `401` and oversized/malformed payloads receive `400`/`413`/`429`.

### `MF-03` — User-Reported Dose Confirmation & Safe Missed-Dose Copy (`FR-06`, §10.2 #5, `DEF-18`)
* **Expected Behavior:** Dose confirmations record `isUserReported: true`, dashboard/history/caregiver views state that recorded doses are user-reported adherence logs rather than physical proof of ingestion, and overdue/missed-dose UI explicitly warns patients not to double or compensate missed doses without clinician instruction.
* **Current Behavior:** `DoseLog.isUserReported` in [src/types/index.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/types/index.ts#L100) is unused in [logDose](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/features/dose-logs/actions.ts#L114-L165), `translations.ts:115,492` (`dashboard.disclaimerNotice`) is unused, and neither notice appears in dashboard, reminder modal, or dose history views.
* **Exact Files:** [src/features/dose-logs/actions.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/features/dose-logs/actions.ts), [src/app/(dashboard)/dashboard/page.tsx](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/app/(dashboard)/dashboard/page.tsx), [src/components/reminders/active-reminder-alert.tsx](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/components/reminders/active-reminder-alert.tsx), [src/app/(dashboard)/dose-history/page.tsx](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/app/(dashboard)/dose-history/page.tsx), [src/lib/i18n/translations.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/lib/i18n/translations.ts).
* **Acceptance Criteria:** Every saved `DoseLog` carries `isUserReported: true`; bilingual (`en`/`ar`) copy visibly displays both notices wherever doses are confirmed, missed, or reviewed.

### `MF-04` — Scanned PDF Rasterization & Bilingual (`eng+ara`) OCR Pipeline (`REQ-MOD-F-OCR`, `DEF-10`, `DEF-19`)
* **Expected Behavior (§7.3):** Image-only PDFs and Arabic/English prescription or lab documents are rasterized to images and processed through OCR rather than yielding empty text.
* **Current Behavior:** Next.js `unpdf` returns empty text on scanned PDFs; FastAPI `/extract/lab-report/upload` tries `pypdf` and, when no image extension matches, runs `content.decode("utf-8", errors="ignore")` on compressed binary PDF bytes (`ai_service/app/main.py:85-106`). Both `tesseract.js` and `ai_service/Dockerfile:9` default strictly to English (`eng`).
* **Exact Files:** [ai_service/Dockerfile](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/ai_service/Dockerfile), [ai_service/requirements.txt](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/ai_service/requirements.txt), [ai_service/app/main.py](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/ai_service/app/main.py), [src/app/api/extract/lab-report/route.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/app/api/extract/lab-report/route.ts).

### `MF-05` — Governed Drug Catalog, Price & Interaction Database (`FR-12`, `REQ-MOD-H-SAFETY`, `REQ-MOD-D-ADMIN`, `DEF-19`)
* **Expected Behavior (§5.3, §9, §10.4, Appendix C):** `medicationCatalog`, `medicinePrices`, and `interactionReferences` live in Firestore collections maintained by `ADMIN` users with transparent sources and timestamps, rather than static TypeScript arrays bundled into client code.
* **Current Behavior:** `firestore.rules:129-142` defines read-only rules for those 3 Firestore collections, yet zero code reads, writes, or seeds them; instead [medicine-catalog.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/lib/catalog/medicine-catalog.ts) hardcodes 18 medications, 11 EGP prices, and 7 interaction pairs. `ADMIN` role has zero screens or enforcement.
* **Acceptance Criteria:** Firestore collections are seeded and served via server-verified endpoints/reads, `findMedicineCostAlternatives` enforces `releaseType` compatibility alongside strength/form, and Admin CRUD routes log every catalog/price change to `auditLogs`.

### `MF-06` — Complete Privacy Deletion, Cloud Storage Cleanup & Data Retention (`FR-14`, `REQ-MOD-L-RET`, `DEF-05`)
* **Expected Behavior (§11.2):** Account deletion permanently removes all Firestore subcollections (even when >500 documents exist), all Cloud Storage lab/medication files under `users/{uid}/`, and Firebase Auth identity, failing closed on auth/server errors; Service Worker does not persist authenticated PHI offline after sign-out.
* **Current Behavior:** [api/privacy/account/route.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/app/api/privacy/account/route.ts) ignores Firebase Storage, overflows Firestore 500-write batches on large accounts, and catches invalid-token errors as `HTTP 202`; [public/sw.js](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/public/sw.js#L51-L60) caches authenticated navigation pages without purge on sign-out.

### `MF-07` — Medication Package Photo Capture/Storage (`REQ-MOD-B-MEDIA`) & Admin Verification UI (`REQ-MOD-D-ADMIN`)
* **Expected Behavior:** Optional package photo uploads (`storage.rules:38-42`) persist `packageImageUrl` on `Medication` documents; Admins have role-gated views to review catalog entries/prices/system audit telemetry.
* **Current Behavior:** Neither package photo upload in [medications/new/page.tsx](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/app/(dashboard)/medications/new/page.tsx#L266-L324) nor any `/admin` routes exist.

### `MF-08` — LLM Hallucination Guardrails & Response Validation (`REQ-MOD-J-LLM`)
* **Expected Behavior (§7.7):** LLM assistant outputs strictly cite server-verified extracted lab values, refuse diagnostic/prescriptive advice, and never fail silently.
* **Current Behavior:** [api/ai/report-assistant/route.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/app/api/ai/report-assistant/route.ts#L47-L72) sends caller-supplied JSON directly to `gemini-2.5-flash` and returns raw `candidateText` with zero numeric verification, no mandatory disclaimer assertion, and silent fallback on API failure.

### `MF-09` — AI/OCR Precision, Recall & Hallucination Benchmark Suite (`REQ-MOD-M-EVAL`)
* **Expected Behavior (§7.8, §12):** Measure OCR field accuracy, drug matching precision, inequality reference range recall, and LLM numeric faithfulness against a documented synthetic evaluation set.
* **Current Behavior:** Zero ground-truth corpus or benchmark script exists.

### `MF-10` — Integration, Security Rules & E2E Automated Testing (`REQ-MOD-M-TEST`)
* **Expected Behavior (§12):** Automated test coverage verifying Next.js Route Handlers, Firebase Emulator security rules (`allow`/`deny`), and browser E2E user workflows.
* **Current Behavior:** Only isolated unit tests (45 JS/TS tests) and mocked FastAPI endpoint tests (9 Python tests) exist.

### `MF-11` — Strict-TLS / Offline Reproducible Build & Server Pagination (`REQ-INFRA-BUILD`, `DEF-16`, `DEF-20`)
* **Expected Behavior:** `npm run build` succeeds reliably in CI and restricted TLS environments; long-lived history queries paginate instead of returning unbounded reads or silently truncating at `limit(50)`/`limit(100)`.
* **Current Behavior:** `next/font/google` breaks `npm run build`; `getMedications` and `getLabResults` are unbounded while `getDoseLogs` (`50`/`100`) and `syncDailyDoseEvents` (`100`) silently cap reads.

---

## 6. Bugs and Confirmed Defects

| Severity | Count | IDs |
| :--- | :---: | :--- |
| **CRITICAL** | **3** | `DEF-01`, `DEF-02`, `DEF-03` |
| **HIGH** | **7** | `DEF-04`, `DEF-05`, `DEF-06`, `DEF-07`, `DEF-08`, `DEF-09`, `DEF-10` |
| **MEDIUM** | **9** | `DEF-11`, `DEF-12`, `DEF-13`, `DEF-14`, `DEF-15`, `DEF-16`, `DEF-17`, `DEF-18`, `DEF-19` |
| **LOW** | **1** | `DEF-20` |
| **Total Confirmed Defects** | **20** | `DEF-01` .. `DEF-20` |

### `DEF-01` — [CRITICAL] Caregiver Firestore Relationship Document ID Prefix Mismatch
* **Linked Reqs:** `FR-07`, `REQ-MOD-L-RULES`
* **Description:** Live Firestore security rules look up `caregiverRelationships` documents under two different key patterns, neither of which matches the document ID created by application code.
* **Reproduction:** Sign in to live Firebase as a patient, invite a caregiver, accept as the caregiver, and attempt to read the linked patient's medications or labs from Firestore.
* **File References:** [firebase/firestore.rules](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/firebase/firestore.rules#L13-L22), [firebase/firestore.rules](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/firebase/firestore.rules#L79-L80), [src/features/caregivers/actions.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/features/caregivers/actions.ts#L296).
* **Root Cause:** `actions.ts:296` writes `rel_${inv.patientUserId}_${params.caregiverUserId}`. `firestore.rules:15,21` checks `$(patientUserId + '_' + request.auth.uid)` (missing `rel_` prefix), while `firestore.rules:79-80` checks `('rel_' + request.auth.uid + '_' + userId)` (reversed order: caregiver UID before patient UID).
* **Impact:** **100% failure** of live caregiver read access (`users`, `medications`, `schedules`, `doseEvents`, `doseLogs`, `labReports`, `labResults`) and caregiver notification creation in production Firestore.
* **Recommended Fix:** Standardize doc IDs on `rel_${patientUserId}_${caregiverUserId}` across all three rule helpers (`hasActiveRelationship`, `isCaregiverWithScope`, and `notifications` `create`), plus validate `relationshipId` format on `caregiverRelationships` `create` (`firestore.rules:114-122`).

### `DEF-02` — [CRITICAL] Owner Self-Privilege Escalation on `users/{userId}`
* **Linked Reqs:** `FR-01`, `REQ-MOD-L-RULES`
* **Description:** Any signed-in user can modify their own `role` (including `'ADMIN'`), `accountStatus`, or `email` in Firestore.
* **File References:** [firebase/firestore.rules](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/firebase/firestore.rules#L28), [src/types/index.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/types/index.ts#L8).
* **Root Cause:** `allow update: if isOwner(userId) && !request.resource.data.diff(resource.data).affectedKeys().hasAny(['uid', 'createdAt']);` only blocks mutations to `uid` and `createdAt`. Similarly `create` rules fail to constrain initial `role` (`'PATIENT' | 'CAREGIVER'`, never `'ADMIN'`).
* **Impact:** Privilege escalation to `'ADMIN'` and potential bypass of account suspension flags (`accountStatus`).
* **Recommended Fix:** Reject client writes touching `role`, `accountStatus`, or `email` on `update`, restrict `create` `role` to `'PATIENT' | 'CAREGIVER'`, and move role assignment to Firebase Admin Custom Claims / server endpoints.

### `DEF-03` — [CRITICAL] Cloud Storage Lab Report Path Mismatch & Caregiver Read Block
* **Linked Reqs:** `FR-08`, `REQ-MOD-L-RULES`
* **Description:** Live lab report file uploads fail `storage.rules`, the upload error is swallowed, caregivers with `VIEW_LAB_RESULTS` cannot access source files, and long-lived download URLs are stored in Firestore.
* **File References:** [firebase/storage.rules](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/firebase/storage.rules#L32-L36), [src/features/laboratory/actions.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/features/laboratory/actions.ts#L276-L342).
* **Root Cause:** `storage.rules:32` matches 2 sub-segments `/users/{userId}/labReports/{reportId}/{fileName}`, whereas `actions.ts:277` uploads to 1 sub-segment `users/${userId}/labReports/${reportId}_${safeName}` and catches/logs `console.warn` at line 283 without failing or alerting the user.
* **Impact:** Original lab PDFs/images are silently dropped on live Firebase despite FR-08 requiring original document preservation.
* **Recommended Fix:** Change `actions.ts:277` path to `users/${userId}/labReports/${reportId}/${safeName}`, expose explicit upload status/failure UI, and serve lab files through an authenticated server proxy or short-lived signed URLs verifying active caregiver consent.

### `DEF-04` — [HIGH] Unauthenticated & Unthrottled Next.js AI/OCR API Routes
* **Linked Reqs:** `REQ-MOD-L-APIAUTH`, `FR-01`, `FR-08`, `FR-11`, `REQ-MOD-J-LLM`
* **Description:** `/api/extract/lab-report`, `/api/recognize/medication`, and `/api/ai/report-assistant` enforce zero Firebase ID token checks, zero rate limiting, and zero server-side file size/MIME verification (on `/api/extract/lab-report`).
* **File References:** [extract/lab-report/route.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/app/api/extract/lab-report/route.ts#L26-L141), [recognize/medication/route.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/app/api/recognize/medication/route.ts#L11-L96), [ai/report-assistant/route.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/app/api/ai/report-assistant/route.ts#L11-L88).
* **Impact:** Any anonymous Internet caller can consume upstream `GEMINI_API_KEY` / `ai_service` compute quota, upload arbitrary oversized payloads, or abuse the LLM endpoint with forged `report`/`results` JSON.
* **Recommended Fix:** Verify `Authorization: Bearer <idToken>` with `adminAuth.verifyIdToken`, validate MIME/size (`<=10MB`) cleanly, load `report`/`results` from `adminDb` by verified `reportId` & caller authorization, and apply per-UID/IP rate limiting.

### `DEF-05` — [HIGH] Account Deletion Masks Auth Errors as HTTP 202, Skips Storage & Exceeds Batch Limit
* **Linked Reqs:** `FR-14`, `REQ-MOD-L-RET`
* **Description:** `DELETE /api/privacy/account` fails open into `HTTP 202` on arbitrary exceptions, omits Cloud Storage file deletion, and uses unchunked Firestore batches.
* **File References:** [api/privacy/account/route.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/app/api/privacy/account/route.ts#L22-L74).
* **Root Cause:** `catch (err)` (`lines 66-73`) wraps `adminAuth.verifyIdToken(token)` alongside Admin Firestore deletions, returning `HTTP 202 { ok: false, mode: "client-fallback" }` even for invalid/expired JWTs. Despite the top comment (`lines 3-4`), Firebase Storage deletion is omitted, and `adminDb.batch()` exceeds Firestore's 500-operation batch limit if a user has >500 logs/events.
* **Impact:** Retained PHI in Cloud Storage after account deletion, corrupted/partial deletion on active users, and silent masking of server auth errors.
* **Recommended Fix:** Isolate `verifyIdToken` to return `HTTP 401` on invalid tokens, chunk Firestore deletions into <=450-op batches, recursively delete Cloud Storage prefix `users/${uid}/`, and return `500` on partial server failure.

### `DEF-06` — [HIGH] Caregiver Invitation Acceptance Audit Write Rejected by Firestore Rules
* **Linked Reqs:** `FR-07`, `FR-13`, `REQ-MOD-L-RULES`
* **Description:** Accepting an invitation as a caregiver attempts to create an audit log entry inside the patient's private `users/{patientUserId}/auditLogs` subcollection.
* **File References:** [caregivers/actions.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/features/caregivers/actions.ts#L316-L323), [firebase/firestore.rules](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/firebase/firestore.rules#L87-L88).
* **Root Cause:** `firestore.rules:88` allows `auditLogs` `create` only `if isOwner(userId)`. The caregiver is signed in as `caregiverUserId`, not `patientUserId`.
* **Impact:** `CAREGIVER_CONSENT_GRANTED` audit events fail silently or abort acceptance flows in live Firestore.
* **Recommended Fix:** Move invitation acceptance + cross-user relationship creation + patient `auditLogs` emission to a trusted Next.js API endpoint authenticated via Firebase Admin SDK.

### `DEF-07` — [HIGH] Live Lab Confirmation Duplicates Results & Drops `confidence` Field
* **Linked Reqs:** `FR-08`, `FR-09`, §9 (`LabResult`)
* **Description:** Re-confirming a lab report in live Firestore appends duplicate `labResults` documents and drops the `confidence` score defined in `LabResult`.
* **File References:** [laboratory/actions.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/features/laboratory/actions.ts#L389), [laboratory/actions.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/features/laboratory/actions.ts#L438-L461), [src/types/index.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/types/index.ts#L171).
* **Root Cause:** Demo branch (`line 389`) removes prior `reportId` entries before inserting; the Firestore branch (`lines 438-461`) runs `addDoc` directly without deleting existing `reportId` docs and omits `confidence` from the document object (`lines 444-460`).
* **Impact:** Distorted duplicate datapoints on biomarker trend charts and loss of FR-09 confidence auditability.
* **Recommended Fix:** Delete prior `labResults` matching `reportId` inside a Firestore transaction/batch before writing confirmed rows, and persist `confidence` on every `LabResult`.

### `DEF-08` — [HIGH] Broken Next.js `/api/recognize/medication` <-> FastAPI Multipart Contract
* **Linked Reqs:** `FR-11`
* **Description:** Next.js never communicates successfully with FastAPI `/recognize/medication`, and FastAPI's image branch attempts UTF-8 string decoding on binary image uploads.
* **File References:** [recognize/medication/route.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/app/api/recognize/medication/route.ts#L50-L68), [ai_service/app/main.py](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/ai_service/app/main.py#L112-L131).
* **Root Cause:** `route.ts:50-56` sends `JSON.stringify({ ocr_text: ocrText, barcode })` and reads `py.name || py.matched`; `main.py:121-125` expects `multipart/form-data` (`image`, `rawText`) returning `MedicationRecognitionResult` (`detectedName`, `detectedStrength`, `detectedForm`, `success`), resulting in HTTP `422` and fallback to TS; meanwhile `main.py:129` decodes uploaded `image` bytes via `.decode("utf-8", errors="ignore")` instead of `pytesseract` + PIL.
* **Impact:** `ai_service` medication recognition is dead code from Next.js and broken for image inputs.
* **Recommended Fix:** Align on `multipart/form-data` (and/or JSON schema), implement real PIL + `pytesseract` OCR on image uploads in `main.py`, and map `MedicationRecognitionResult` fields cleanly in `route.ts`.

### `DEF-09` — [HIGH] Missing Server Scheduler / Web Push Worker, `limit(100)` Truncation & Offline PHI Caching
* **Linked Reqs:** `FR-04`, `REQ-MOD-C-BG`, `REQ-MOD-L-RET`
* **Description:** Reminders/escalations only evaluate in an open patient tab (bounded to 100 unsorted `doseEvents`), `'take'` push notification clicks do nothing, and `sw.js` caches authenticated pages across logout.
* **File References:** [schedules/events.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/features/schedules/events.ts#L112-L234), [public/sw.js](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/public/sw.js#L51-L60), [public/sw.js](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/public/sw.js#L102-L119).
* **Impact:** Patients with >100 lifetime `doseEvents` or closed browsers silently miss reminders and caregiver missed-dose escalations; shared devices expose cached HTML responses after logout.
* **Recommended Fix:** Implement server cron + VAPID Web Push delivery, add date-indexed queries (`scheduledDate >= ...`) instead of unindexed `limit(100)`, handle SW `'take'` action via authenticated API call, and exclude authenticated dashboard HTML from `sw.js` `CacheStorage` (purge cache on sign-out).

### `DEF-10` — [HIGH] Image-Only / Scanned PDFs Produce Empty Extraction & Binary Decode Bugs
* **Linked Reqs:** `FR-08`, `REQ-MOD-F-OCR`
* **Description:** Scanned PDFs (containing raster page images instead of an embedded text stream) extract 0 biomarkers silently in Next.js and feed raw PDF binary streams into regex parsing in Python.
* **File References:** [extract/lab-report/route.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/app/api/extract/lab-report/route.ts#L114), [ai_service/app/main.py](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/ai_service/app/main.py#L85-L106).
* **Root Cause:** Neither `unpdf` nor `pypdf` performs OCR. When `pypdf` returns empty string on a non-image filename (`.pdf`), `main.py` bypasses `pytesseract` (`image_extensions` check) and falls into `content.decode("utf-8", errors="ignore")`.
* **Recommended Fix:** Render PDF pages with empty text streams via `pypdfium2` or `pdf2image`/`poppler` in `ai_service` and run `pytesseract` (`eng+ara`), returning explicit user error when a document remains unreadable.

### `DEF-11` — [MEDIUM] Conflicting Hardcoded Firebase Fallback Config & Demo State Restore with `user === null`
* **Linked Reqs:** `FR-01`, `REQ-INFRA-BUILD`
* **Description:** Three different fallback Firebase project IDs exist across repo configs (`smart-mid`, `smart-medication-dev`, `smart-medication-adherence`), and `auth-context.tsx` restores a demo `profile` on reload even when Firebase Auth `user === null`.
* **File References:** [client.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/lib/firebase/client.ts#L11-L19), [admin.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/lib/firebase/admin.ts#L30), [docker-compose.yml](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/docker-compose.yml#L14), [auth-context.tsx](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/lib/firebase/auth-context.tsx#L131-L138).
* **Impact:** Misconfigured environments silently hit wrong/placeholder projects, and stale localStorage demo profiles can desynchronize UI state from Firebase Auth tokens.
* **Recommended Fix:** Fail loudly when `NEXT_PUBLIC_FIREBASE_*` is missing in live mode, standardize example project IDs, and isolate demo session restoration strictly to explicit Demo Mode.

### `DEF-12` — [MEDIUM] Medication List Displays Raw Frequency Keys Due to Enum Mismatch
* **Linked Reqs:** `FR-02`, `REQ-MOD-K-UX`
* **Description:** Medication cards check `"INTERVAL"` and `"PRN"` instead of `'INTERVAL_DAYS'` and `'AS_NEEDED'` defined in `FrequencyType`.
* **File References:** [medications/page.tsx](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/app/(dashboard)/medications/page.tsx#L116-L117), [src/types/index.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/types/index.ts#L59).
* **Recommended Fix:** Replace `"INTERVAL"` / `"PRN"` checks with `"INTERVAL_DAYS"` / `"AS_NEEDED"` (and localized labels).

### `DEF-13` — [MEDIUM] Lab Results & Trends Render `"undefined - ..."` When Reference Bounds Are Optional
* **Linked Reqs:** `FR-09`, `FR-10`, `REQ-MOD-K-UX`
* **Description:** Lab tables check `!== null` instead of `!= null`, printing `"undefined"` when Firestore omits `referenceLow` or `referenceHigh`.
* **File References:** [lab-results/page.tsx](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/app/(dashboard)/lab-results/page.tsx#L73-L77), [lab-results/trends/page.tsx](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/app/(dashboard)/lab-results/trends/page.tsx#L516-L519).
* **Recommended Fix:** Check `referenceLow != null && referenceHigh != null` and format one-sided bounds (`< X`, `> Y`) cleanly.

### `DEF-14` — [MEDIUM] Live `updateMedication` Fails to Sync Schedule `active` State When Med Is Paused/Archived
* **Linked Reqs:** `FR-02`
* **Description:** Updating medication `status` to `'PAUSED'` or `'ARCHIVED'` without sending a full `schedule` payload toggles linked `schedules.active` in Demo Mode, but skips updating `schedules` in Firestore.
* **File References:** [medications/actions.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/features/medications/actions.ts#L369-L376), [medications/actions.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/features/medications/actions.ts#L409-L441).
* **Impact:** Paused/archived medications continue generating active reminder slots in live Firestore.
* **Recommended Fix:** Propagate `status === 'ACTIVE'` to linked `schedules` documents in `updateMedication` regardless of whether `input.schedule` was provided.

### `DEF-15` — [MEDIUM] Regex Lab Parsers Fail Inequality Ranges (`<`/`>`), Date Handling Diverges
* **Linked Reqs:** `FR-09`
* **Description:** Both Python (`lab_parser.py:180`) and TS (`fallback-extractor.ts:167`) regex reference parsers only recognize `X - Y` ranges; `<200` (e.g., LDL/Triglycerides) or `>40` (HDL) are ignored and silently replaced with catalog defaults, while `fallback-extractor.ts:140` fabricates `today` when `collectionDate` is absent (vs `None` in Python) and omits `"General Hospital Pathology"`.
* **File References:** [ai_service/app/parsers/lab_parser.py](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/ai_service/app/parsers/lab_parser.py#L146-L180), [src/lib/ai/fallback-extractor.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/lib/ai/fallback-extractor.ts#L140-L180).
* **Recommended Fix:** Support inequality bounds (`<`, `<=`, `>`, `>=`), return `null`/ambiguous instead of inventing `today` for missing collection dates, and unify lab name/catalog extraction cleanly.

### `DEF-16` — [MEDIUM] `npm run build` Fails on `next/font/google` TLS Verification Error
* **Linked Reqs:** `REQ-INFRA-BUILD`
* **Description:** Running `npm run build` terminates with exit code `1` because `src/app/layout.tsx` fetches `Plus Jakarta Sans`, `JetBrains Mono`, and `IBM Plex Sans Arabic` over HTTPS during build (`UNABLE_TO_VERIFY_LEAF_SIGNATURE`).
* **File References:** [src/app/layout.tsx](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/app/layout.tsx).
* **Impact:** Blocks CI/production builds in restricted/corporate TLS environments and offline containers.
* **Recommended Fix:** Bundle fonts locally via `next/font/local` (stored in `src/app/fonts/` or `public/fonts/`) with CSS font-family variables.

### `DEF-17` — [MEDIUM] Dose Log Slot Matching Omits `scheduleId` & Adherence Calculation Edge Semantics
* **Linked Reqs:** `FR-04`, `FR-05`
* **Description:** `generateDailySlots` matches `DoseLog` records only by `medicationId + scheduledDate + timeStr` without checking `log.scheduleId === sched.id`, risking cross-matching if a medication has multiple schedule entries; meanwhile `calculateAdherenceMetrics` treats `UNCONFIRMED` (`events.ts:154-162`) implicitly inside `totalScheduled - skippedCount`.
* **File References:** [src/lib/dates/timezone.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/lib/dates/timezone.ts#L97-L166), [src/features/schedules/events.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/features/schedules/events.ts#L154-L162).
* **Recommended Fix:** Match `log.scheduleId === sched.id` when present and expose explicit `unconfirmedCount` / `missedCount` breakdown metrics cleanly.

### `DEF-18` — [MEDIUM] Missing User-Reported Framing & Compensatory Double-Dose Safety Warnings
* **Linked Reqs:** `FR-06`, `FR-15` (§10.2 #5)
* **Description:** Covered under `MF-03` (`DoseLog.isUserReported` unused in `dose-logs/actions.ts`, `translations.ts:115,492` `dashboard.disclaimerNotice` unused, missed-dose non-doubling notice absent).
* **File References:** [src/types/index.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/types/index.ts#L100), [dose-logs/actions.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/features/dose-logs/actions.ts#L114-L165), [translations.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/lib/i18n/translations.ts#L115).

### `DEF-19` — [MEDIUM] Static Hardcoded Catalog/Prices/Interactions & Missing Arabic (`ara`) OCR
* **Linked Reqs:** `FR-11`, `FR-12`, `REQ-MOD-H-SAFETY`, `REQ-MOD-F-OCR`
* **Description:** `medicationCatalog` (18 drugs), `medicinePrices` (11 EGP prices dated `2026-09-15` / `2025-11-10`), and `interactionReferences` (7 pairs dated `2026-08-01`) are compiled inside client JS ([medicine-catalog.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/lib/catalog/medicine-catalog.ts)) instead of queried from Firestore collections; `findMedicineCostAlternatives` does not check `releaseType` compatibility; OCR runs English only (`tesseract-ocr-ara` absent in [ai_service/Dockerfile](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/ai_service/Dockerfile#L9)).
* **Recommended Fix:** Populate and query Firestore reference collections (`medicationCatalog`, `medicinePrices`, `interactionReferences`), enforce `releaseType` compatibility, and enable `eng+ara` OCR packs.

### `DEF-20` — [LOW] Operational, Historical Audit & Robustness Gaps
* **Linked Reqs:** `FR-07`, `REQ-MOD-D-ADMIN`, `REQ-MOD-B-MEDIA`, `REQ-MOD-J-LLM`, `REQ-MOD-M-TEST`
* **Description:** Bundle of verified minor/operational defects: (a) `revokeCaregiverAccess` (`caregivers/actions.ts:352-370`) does not stamp `revokedAt` and `acceptCaregiverInvitation` (`line 309`) overwrites `rel_{patient}_{cg}`, erasing consent history; (b) `ADMIN` role has zero UI/functionality; (c) unbounded `getMedications` / `getLabResults` reads and unpaginated `getDoseLogs` (`50`/`100`) caps; (d) `packageImageUrl` upload omitted in `medications/new/page.tsx:266-324`; (e) unvalidated raw `gemini-2.5-flash` text output in `ai/report-assistant/route.ts:68-72`; (f) zero E2E, rules-emulator, or AI benchmark tests.

---

## 7. Architecture and Consistency Problems

Each architectural conflict below includes the 5 required resolution points:

### `ARC-01` — Dual Demo (`localStorage`) vs. Live Firestore Business Logic Split
1. **Where:** Across all feature modules (`src/features/medications/actions.ts`, `caregivers/actions.ts`, `laboratory/actions.ts`, `dose-logs/actions.ts`, `schedules/events.ts`, `privacy/actions.ts`).
2. **Current Behaviors:** Every function forks on Demo Mode vs Firestore, duplicating creation/update/cascade logic twice.
3. **Conflict:** Behaviors diverge silently (`DEF-07` duplicate `labResults` live vs deduplicated demo; `DEF-14` `updateMedication` schedule pause in demo vs skipped in live). Unit tests passing against Demo Mode create false confidence.
4. **Authoritative Behavior:** Domain business rules (deduplication, schedule status cascade, audit emission, validation) must share one pure storage-adapter interface (`PersistenceRepository` implemented by `FirestoreAdapter` and `LocalDemoAdapter`).
5. **Resolution:** Keep the architecture compact (no framework swap); extract shared mutation/cascade logic around a thin adapter interface in `src/features/*` so both Demo and Firestore execute identical invariants.

### `ARC-02` — Client-Direct Firestore Writes Bypassing Server-Side Business Rules & API Routes
1. **Where:** `src/features/*` direct browser SDK mutations vs `src/app/api/*` + `firebase/firestore.rules`.
2. **Current Behaviors:** Medications, caregivers, dose logs, lab records, and audit logs mutate Firestore directly from client React code while Next.js API routes exist only for OCR/AI and account deletion.
3. **Conflict:** Cross-tenant mutations (`DEF-06` caregiver writing patient `auditLogs`), non-atomic batch cascades (`DEF-07`, `DEF-14`), and privileged updates (`DEF-02` role modification) cannot be enforced safely in client browser SDK calls alone.
4. **Authoritative Behavior:** Sensitive cross-user consent grants (`acceptCaregiverInvitation`, `revokeCaregiverAccess`), privileged role management, and atomic report confirmations should run through authenticated Next.js Route Handlers backed by `adminDb`, leaving `firestore.rules` strictly least-privilege for direct patient reads/scoped updates.
5. **Resolution:** Add authenticated server route handlers for consent acceptance/revocation and atomic report confirmation without abandoning Firestore client real-time/UI reads.

### `ARC-03` — Caregiver Document ID Format Conflict (`firestore.rules` vs `actions.ts`)
1. **Where:** [firebase/firestore.rules](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/firebase/firestore.rules#L15-L21), [firebase/firestore.rules](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/firebase/firestore.rules#L79-L80), [caregivers/actions.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/features/caregivers/actions.ts#L296).
2. **Current Behaviors:** Code writes `rel_${patient}_${cg}`; primary rules check `${patient}_${cg}`; notification create rule checks `rel_${cg}_${patient}`.
3. **Conflict:** Three incompatible key derivations prevent all live caregiver access (`DEF-01`).
4. **Authoritative Behavior:** Standardize `caregiverRelationships` document ID on `rel_${patientUserId}_${caregiverUserId}` across code and all Firestore rules, and store consent grant/revoke history in `auditLogs` or sub-events so re-invites remain auditable (`DEF-20`).
5. **Resolution:** Update `firestore.rules:15,21,79-80` and add Firebase Emulator rules tests.

### `ARC-04` — Cloud Storage Lab Path & URL Lifetime Conflict (`storage.rules` vs `laboratory/actions.ts`)
1. **Where:** [firebase/storage.rules](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/firebase/storage.rules#L32), [laboratory/actions.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/features/laboratory/actions.ts#L277-L342).
2. **Current Behaviors:** Rules require `/{reportId}/{fileName}`; code writes `/${reportId}_${safeName}` and persists long-lived `getDownloadURL` tokens.
3. **Conflict:** Uploads violate rules (`DEF-03`); caregivers with `VIEW_LAB_RESULTS` lack Storage read access; static download tokens outlive consent revocation (§11.2).
4. **Authoritative Behavior:** Write to `users/${userId}/labReports/${reportId}/${safeName}`, persist `storagePath` only, and issue short-lived signed URLs or authenticated stream proxy responses checking active relationship scopes.
5. **Resolution:** Fix path string in `actions.ts:277` and add authenticated file-download API endpoint using Firebase Admin Storage signed URLs.

### `ARC-05` — Next.js `/api/recognize/medication` vs FastAPI Multipart Contract Mismatch (`DEF-08`)
1. **Where:** [recognize/medication/route.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/app/api/recognize/medication/route.ts#L50-L68) vs [ai_service/app/main.py](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/ai_service/app/main.py#L112-L131).
2. **Current Behaviors:** Next.js sends JSON `{ ocr_text, barcode }` and reads `py.name || py.matched`; FastAPI requires `multipart/form-data` (`image`, `rawText`), decodes binary image as UTF-8, and returns `{ detectedName, detectedStrength, detectedForm, success }`.
3. **Conflict:** 100% HTTP 422 failure when `AI_SERVICE_URL` is configured.
4. **Authoritative Behavior:** Accept `multipart/form-data` (and optional JSON text-only mode) consistently, perform PIL + `pytesseract` OCR on binary images in Python, and conform to one documented JSON contract (`MedicationRecognitionResult`).
5. **Resolution:** Align request serialization and response parsing in `route.ts` and fix image OCR handling in `main.py`.

### `ARC-06` — Duplicated & Diverging Lab Extraction Engines (TypeScript vs Python `lab_parser.py`) (`DEF-15`)
1. **Where:** [src/lib/ai/fallback-extractor.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/lib/ai/fallback-extractor.ts#L140-L180) vs [ai_service/app/parsers/lab_parser.py](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/ai_service/app/parsers/lab_parser.py#L146-L180).
2. **Current Behaviors:** Both implement independent regex tables for 10 biomarkers. TS invents `today` when date is missing (`line 140`) and lacks `"General Hospital Pathology"`; Python returns `None`. Both miss `<`/`>` inequalities.
3. **Conflict:** Identical PDFs return different dates, lab names, and ambiguity flags depending on whether `AI_SERVICE_URL` is online.
4. **Authoritative Behavior:** Python `ai_service` should be the primary OCR/PDF extractor when deployed, with a shared versioned biomarker specification JSON ensuring identical ambiguity flagging (`null` missing date) and inequality range parsing across TS fallback and Python.
5. **Resolution:** Extract shared biomarker rule definitions (`shared/biomarker_rules.json` or parity fixture tests) and update both parsers to support inequality bounds and `null` dates.

### `ARC-07` — FrequencyType Enum (`INTERVAL_DAYS` / `AS_NEEDED`) vs Legacy UI Checks (`"INTERVAL"` / `"PRN"`) (`DEF-12`)
1. **Where:** [src/types/index.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/types/index.ts#L59) vs [medications/page.tsx](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/app/(dashboard)/medications/page.tsx#L116-L117).
2. **Current Behaviors:** Schema uses `'INTERVAL_DAYS'` and `'AS_NEEDED'`; UI compares against `'INTERVAL'` and `'PRN'`.
3. **Conflict:** UI renders raw enum identifiers or broken frequency badges.
4. **Authoritative Behavior:** `'DAILY' | 'SPECIFIC_DAYS' | 'INTERVAL_DAYS' | 'AS_NEEDED'` defined in `src/types/index.ts` and `schemas.ts` is authoritative.
5. **Resolution:** Update `medications/page.tsx` and use a shared formatting helper from `src/lib/i18n`.

### `ARC-08` — Split Dose Status Semantics (`DoseEvent` Escalation vs `calculateAdherenceMetrics`) (`DEF-17`)
1. **Where:** [schedules/events.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/features/schedules/events.ts#L154-L162) vs [dates/timezone.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/lib/dates/timezone.ts#L97-L166).
2. **Current Behaviors:** `DoseEvent` tracks `PENDING -> UNCONFIRMED -> MISSED` by slot elapsed time; `calculateAdherenceMetrics` reads `DoseLog` / `generateDailySlots` without checking `scheduleId`.
3. **Conflict:** Metrics and active event states can diverge when multiple schedules share a medication or overdue slots are still `'UNCONFIRMED'`.
4. **Authoritative Behavior:** `generateDailySlots` and `calculateAdherenceMetrics` should match `log.scheduleId === sched.id` (falling back when legacy logs omit `scheduleId`) and surface explicit `UNCONFIRMED`, `MISSED`, `TAKEN`, `SKIPPED` counts consistently.
5. **Resolution:** Enforce `scheduleId` slot matching and unify status counters in `timezone.ts` and `events.ts`.

### `ARC-09` — Dead Code & Unused Catalog Collections + Offline Service Worker PHI Cache (`DEF-09`, `DEF-19`, `DEF-20`)
1. **Where:** `firestore.rules:129-142` (`medicationCatalog`, `medicinePrices`, `interactionReferences`), `UserProfile.role: 'ADMIN'`, `DoseLog.isUserReported`, `translations.ts:115,492`, and `public/sw.js:51-60`.
2. **Current Behaviors:** Collections and schema fields are provisioned in rules/types without live read/write consumers, while `sw.js` caches authenticated pages across users.
3. **Conflict:** Architectural mismatch between governed cloud reference collections (§9) and bundled static JS data, plus PWA cache leakage on shared devices.
4. **Authoritative Behavior:** Cloud Firestore collections (`medicationCatalog`, `medicinePrices`, `interactionReferences`), `ADMIN` governance, `isUserReported`, and network-only/no-store handling for authenticated routes are authoritative.
5. **Resolution:** Wire Firestore reference reads, populate `isUserReported`, strip authenticated pages from `sw.js` cache, and purge caches on sign-out.

---

## 8. Database & Storage Gap Analysis

### 8.1 Comparison Against §9 Proposed Entities
*(Actual storage: Google Cloud Firestore NoSQL + Firebase Cloud Storage; evaluated on structural & behavioral completeness rather than SQL table naming.)*

| Proposed Entity (§9) | Actual Firestore Path / Type | Alignment Status | Identified Gaps & Risks |
| :--- | :--- | :--- | :--- |
| **User** | `users/{userId}` ([`UserProfile`](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/types/index.ts#L10-L29)) | **Partially Aligned** | `firestore.rules:28` fails to protect `role`, `accountStatus`, `email` (`DEF-02`). `ADMIN` has zero enforcement. `pushSubscriptions` entity missing (`DEF-09`). |
| **CaregiverConsent** | `caregiverInvitations/{id}` + `caregiverRelationships/{id}` ([`CaregiverRelationship`](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/types/index.ts#L198-L214)) | **Broken** | `DEF-01` ID prefix mismatch blocks reads. `acceptCaregiverInvitation` overwrites deterministic `rel_{p}_{cg}` destroying historical grants/revokes (`DEF-20`), and `revokeCaregiverAccess` lacks `revokedAt`. |
| **MedicationCatalog** | `medicationCatalog/{id}` rule only; static TS in [`medicine-catalog.ts`](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/lib/catalog/medicine-catalog.ts) | **Missing Live Implementation** | Firestore collection is empty & unused (`DEF-19`). Static JS contains 18 entries only. |
| **PatientMedication** | `users/{uid}/medications/{id}` ([`Medication`](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/types/index.ts#L31-L57)) | **Aligned (Minor Gaps)** | `packageImageUrl` never populated (`REQ-MOD-B-MEDIA`); unbounded `getMedications` query (`DEF-20`). |
| **MedicationSchedule** | `users/{uid}/schedules/{id}` ([`MedicationSchedule`](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/types/index.ts#L61-L82)) | **Partially Aligned** | `updateMedication` Firestore branch skips cascading `active` toggle when `status` changes (`DEF-14`). |
| **DoseEvent** | `users/{uid}/doseEvents/{id}` + `doseLogs/{id}` ([`DoseEvent`](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/types/index.ts#L106-L130)) | **Partially Aligned** | `DoseLog.isUserReported` (`line 100`) never set (`FR-06`). `syncDailyDoseEvents` fetches unindexed `limit(100)` (`DEF-09`). Dual `doseEvents` + `doseLogs` sync relies purely on client session. |
| **LabReport** | `users/{uid}/labReports/{id}` + Cloud Storage | **Broken (Storage)** | Upload path fails `storage.rules` (`DEF-03`). Caregivers lack Storage read access. Static `getDownloadURL` tokens stored long-term. |
| **LabResult** | `users/{uid}/labResults/{id}` ([`LabResult`](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/types/index.ts#L160-L176)) | **Partially Aligned** | `confirmLabResults` live branch duplicates rows on re-confirm and omits `confidence` (`DEF-07`). |
| **MedicinePrice** | `medicinePrices/{id}` rule only; static TS array | **Missing Live Implementation** | Firestore collection empty/unused (`DEF-19`); only 11 static EGP rows in TS; no automated staleness refresh or source verification. |
| **InteractionReference** | `interactionReferences/{id}` rule only; static TS array | **Missing Live Implementation** | Firestore collection empty/unused (`DEF-19`); only 7 static pairs in TS. |
| **AuditLog** | `users/{uid}/auditLogs/{id}` ([`AuditLogEntry`](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/types/index.ts#L312-L334)) | **Partially Aligned** | Caregiver consent acceptance attempts patient `auditLogs` write while signed in as caregiver, rejected by rules (`DEF-06`). Zero audit logging from Next.js API routes. |
| *(Extra)* **Notifications & Prefs** | `users/{uid}/notifications`, `notificationPreferences/default` | **Partially Aligned** | `notifications` create rule (`firestore.rules:79-80`) uses reversed ID `'rel_' + cg + '_' + patient`; `pushSubscriptions` missing for Web Push. |

### 8.2 Indexes, Constraints & Governance Gaps
* [firebase/firestore.indexes.json](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/firebase/firestore.indexes.json) defines only **2 composite indexes** (`notifications` on `status + createdAt` and `caregiverRelationships` on `caregiverUserId + status`).
* Missing composite indexes for live queries as datasets grow: `doseEvents` (`scheduledDate` + `status`), `doseLogs` (`scheduledDate` + `takenAt`/`loggedAt`), `labResults` (`standardizedName` + `reportDate`), `auditLogs` (`action` + `timestamp`), and `caregiverRelationships` (`patientUserId` + `status`).
* Zero Firestore TTL / retention policies configured (contravening §11.2 retention governance).

---

## 9. API Gap Analysis

### 9.1 Expected (Appendix A) vs. Actual Endpoints

| Intended Capability (Appendix A / Requirements) | Actual Endpoint / Mechanism | HTTP / Auth / Validation Status | Key Gaps & Fixes |
| :--- | :--- | :--- | :--- |
| Auth (`register`, `login`, `logout`) | Firebase Client SDK (`auth-context.tsx`) | Client SDK + Firebase Auth | Add server/Admin custom-claim validation & fix demo reload quirk (`DEF-11`) |
| `POST /api/medications/recognize` | [POST /api/recognize/medication](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/app/api/recognize/medication/route.ts) & [FastAPI /recognize/medication](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/ai_service/app/main.py#L121-L131) | **Broken Contract & Unauthenticated** | **No auth / no rate limit** (`DEF-04`); JSON payload fails FastAPI multipart endpoint `422` (`DEF-08`); FastAPI decodes binary image via `.decode("utf-8")` |
| `POST /api/lab-reports/upload` & extract | Client Firestore/Storage + [POST /api/extract/lab-report](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/app/api/extract/lab-report/route.ts) & FastAPI | **Unauthenticated & Scanned-PDF Fail** | **No auth / no rate limit / no size or MIME limit** (`DEF-04`); scanned PDFs fail (`DEF-10`); Storage path fails rule (`DEF-03`) |
| `POST /api/lab-reports/{id}/confirm` | Client Firestore (`confirmLabResults`) | **Live Deduplication Bug** | Re-confirm duplicates live `labResults` & omits `confidence` (`DEF-07`) -> move to idempotent server route or Firestore transaction |
| `GET /api/lab-results/trends` | Client computation (`analytics.ts`) | Deterministic TS logic | Valid; fix `"undefined"` reference range display (`DEF-13`) |
| `POST /api/safety/check` | Client computation (`checkMedicationSafety`) | Deterministic TS logic | Uses 18 static catalog / 7 interaction items (`DEF-19`); migrate data source to Firestore |
| `GET /api/medicines/cost-comparison` | Client computation (`findMedicineCostAlternatives`) | Deterministic TS logic | Uses 11 static EGP items (`DEF-19`); enforce `releaseType` filter |
| `POST /api/ai/report-assistant` | [POST /api/ai/report-assistant](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/app/api/ai/report-assistant/route.ts) | **Unauthenticated & Unverified Payload** | **No auth / no rate limit** (`DEF-04`); accepts caller-forged `report`/`results` instead of DB lookup; unvalidated Gemini output |
| `DELETE /api/privacy/account` | [DELETE /api/privacy/account](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/app/api/privacy/account/route.ts) | **Error-Masking Auth & Partial Delete** | Catches auth/network errors as **HTTP `202`** (`DEF-05`); omits Storage deletion; hits 500-op Firestore batch limit |
| Caregiver invite / accept / revoke | Client Firestore (`caregivers/actions.ts`) | **Broken Rules & Audit** | `DEF-01` breaks caregiver access; `DEF-06` blocks patient audit write -> move consent accept/revoke to server API |
| Push subscription & Reminder cron | **Missing** | **Not Implemented** | Add `POST /api/notifications/subscribe` & cron-authenticated `/api/jobs/reminders` (`DEF-09`) |
| `GET /api/health` | [GET /api/health](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/app/api/health/route.ts) | Static JSON `200` | Verify Firestore Admin & `AI_SERVICE_URL` reachability in readiness mode |

---

## 10. AI and Data Pipeline Assessment

### 10.1 Detailed Component Evaluation

| Component | Classification | Input & Processing Pipeline | Output, Model / Data Source | Error Handling & Validation | Known Limitations & Missing Work |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **1. Client OCR** ([medications/new](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/app/(dashboard)/medications/new/page.tsx), [lab-reports/upload](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/app/(dashboard)/lab-reports/upload/page.tsx)) | Real Third-Party Library (Client) | Image/capture -> `tesseract.js` (`eng`) | Raw text -> recognition/extraction APIs | Try/catch with manual form fallback | English-only (`"eng"`); no preprocessing (deskew/thresholding); runtime OCR accuracy **Not Verified**. |
| **2. Server OCR & PDF Extraction** ([extract/lab-report/route.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/app/api/extract/lab-report/route.ts), [ai_service/app/main.py](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/ai_service/app/main.py)) | **Broken for Scanned PDFs** | PDF/image -> `AI_SERVICE_URL` (`pypdf`/`pytesseract`) or Next `unpdf` | Extracted text -> regex biomarker parser | 8s timeout fallback; **silently fails** on scanned PDFs (`DEF-10`) | Scanned PDFs skip OCR and decode compressed PDF bytes as text (`DEF-10`); `ai_service/Dockerfile` lacks `tesseract-ocr-ara` (`DEF-19`). |
| **3. Barcode Decoding** ([medications/new](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/app/(dashboard)/medications/new/page.tsx), [recognize/medication/route.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/app/api/recognize/medication/route.ts)) | Real Library + Static Lookup | Camera / image -> `@zxing/browser` -> `lookupByBarcode` | Catalog candidate + score | Falls back to OCR text or manual entry | Camera runtime **Not Verified**; catalog restricted to static 18 items (`DEF-19`). |
| **4. Medicine Entity Matching** ([medicine-catalog.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/lib/catalog/medicine-catalog.ts)) | Traditional Deterministic Algorithm | Normalized OCR text / barcode -> substring, brand/ingredient/strength/form scoring | `candidates[]`, `confidence`, `ambiguities` + user review | Zod/manual review before save | Only matches 18 static items; `/api/recognize/medication` FastAPI bridge broken (`DEF-08`). |
| **5. Lab Extraction & Range Parsing** ([fallback-extractor.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/lib/ai/fallback-extractor.ts), [lab_parser.py](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/ai_service/app/parsers/lab_parser.py)) | Traditional Regex Pipeline (Duplicated) | Extracted text -> regex matching against 10 biomarkers | Structured draft tests, units, ranges, lab name, date | Ambiguity alerts when range/match missing | Fails `<200`, `>40` inequality bounds (`DEF-15`); TS invents `today` for missing dates (`DEF-15`); limited to 10 test templates. |
| **6. Confidence Scoring** | Heuristic Algorithm (Incomplete Persistence) | Weighted heuristics in parser & catalog match | `[0, 1]` confidence per candidate/result | Displayed in review draft UI | Uncalibrated heuristic weights; **omitted when saving confirmed `LabResult` to Firestore (`DEF-07`)**. |
| **7. Duplicate Ingredient Detection** ([medicine-catalog.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/lib/catalog/medicine-catalog.ts)) | Traditional Deterministic Algorithm | Active ingredients normalized lowercase across active meds | `DUPLICATE_INGREDIENT` warnings (`HIGH`) + explanation | Handles unknown catalog items explicitly | Accurate within matched catalog; uncatalogued manual entries depend on user-supplied `activeIngredients`. |
| **8. Drug Interaction Checking** ([medicine-catalog.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/lib/catalog/medicine-catalog.ts)) | Traditional Deterministic Lookup | Ingredient pairs vs `INTERACTION_REFERENCES` | Severity + clinical mechanism summary | Tested on synthetic cases | **Only 7 static interaction pairs** (`DEF-19`); lacks full database provenance & external curation. |
| **9. Lab Trend & Unit Analytics** ([analytics.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/lib/laboratory/analytics.ts)) | Traditional Deterministic Algorithm | Confirmed `LabResult[]` -> test identity + unit compatibility + linear/delta slope | `trend`, `delta`, normalized values, `INCOMPATIBLE_UNITS` warnings, report links | Unit-tested in Jest & Node suites (`24`/`21` tests) | Refuses incompatible conversions (`HbA1c %` vs `mg/dL`) as required by FR-10; UI formatting bug on optional ref bounds (`DEF-13`). |
| **10. Adherence Analytics** ([timezone.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/lib/dates/timezone.ts), [events.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/features/schedules/events.ts)) | Traditional Deterministic Algorithm | Active `schedules` + `doseLogs` + IANA TZ | Daily slot grid, `adherencePercentage`, streak | Unit-tested TZ conversion (`timezone.test.ts`) | `generateDailySlots` omits `scheduleId` filter (`DEF-17`); client-only event generation capped at `limit(100)` (`DEF-09`). |
| **11. LLM Report Assistant** ([report-assistant.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/lib/ai/report-assistant.ts), [api/ai/report-assistant/route.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/app/api/ai/report-assistant/route.ts)) | Template Grounding + Optional External LLM | Caller JSON (`report`, `results`, `question`) -> prompt -> `gemini-2.5-flash` or deterministic template | Plain-language explanation + disclaimer | **No post-LLM validator; silent fallback on upstream failure** | Accepts arbitrary caller-supplied lab values (`DEF-04`); `GEMINI_API_KEY` unset locally (**Not Verified**); dynamic result findings lack EN/AR translation. |
| **12. AI Evaluation Suite (§7.8)** | **Not Implemented** | None | None | None | Zero precision/recall, OCR field-accuracy, or LLM hallucination benchmark tests. |

### 10.2 Deterministic Logic vs. AI Guidance
Consistent with medical software safety principles (and §7.4–§7.7), **traditional deterministic logic is strictly preferable to LLMs** and must remain enforced for:
1. Unit conversion and `INCOMPATIBLE_UNITS` guards (`analytics.ts`)
2. Reference-range `LOW`/`NORMAL`/`HIGH` classification (`analytics.ts`, `lab_parser.py`)
3. Active-ingredient duplicate checks, strength/dosage-form/release-type filtering, and `pricePerUnit` cost math (`medicine-catalog.ts`)
4. Timezone slot expansion and adherence ratio arithmetic (`timezone.ts`)
AI/LLM usage should stay confined strictly to OCR post-cleanup/entity suggestions requiring human review (`FR-08`, `FR-11`) and plain-language explanatory summaries grounded exclusively on server-verified numbers (`FR-15`, `REQ-MOD-J-LLM`), followed by deterministic numeric-fidelity checks.

---

## 11. Security and Privacy Audit

### 11.1 Confirmed Vulnerabilities (`SEC-01` .. `SEC-08`)
| Security ID | Severity | Vulnerability & Cross-Reference | Verified Evidence |
| :--- | :---: | :--- | :--- |
| `SEC-01` | **CRITICAL** | **Firestore Privilege Escalation (`DEF-02`)**: `users/{userId}` allows owner update on `role` (`'ADMIN'`), `accountStatus`, `email`. | [firestore.rules](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/firebase/firestore.rules#L28) |
| `SEC-02` | **CRITICAL** | **Broken Caregiver Consent Enforcement Rules (`DEF-01`, `DEF-06`)**: Live caregiver reads fail rule key lookup (`patient_cg` vs `rel_patient_cg`); caregiver consent audit writes fail owner rule. | [firestore.rules](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/firebase/firestore.rules#L13-L22), [caregivers/actions.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/features/caregivers/actions.ts#L296-L323) |
| `SEC-03` | **CRITICAL** | **Storage Upload Rejection & Persistent Token URLs (`DEF-03`)**: Path mismatch breaks lab uploads; static `getDownloadURL` tokens stored in Firestore never expire upon revocation. | [storage.rules](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/firebase/storage.rules#L32-L36), [laboratory/actions.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/features/laboratory/actions.ts#L277-L342) |
| `SEC-04` | **HIGH** | **Unauthenticated, Unthrottled Next.js AI/OCR Endpoints (`DEF-04`)**: No token check, no rate limit, caller-trusted clinical lab payloads accepted on `/api/ai/report-assistant`. | [extract/lab-report/route.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/app/api/extract/lab-report/route.ts), [recognize/medication/route.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/app/api/recognize/medication/route.ts), [ai/report-assistant/route.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/app/api/ai/report-assistant/route.ts) |
| `SEC-05` | **HIGH** | **Incomplete Account Deletion & Auth-Error Masking (`DEF-05`)**: `DELETE /api/privacy/account` returns HTTP `202` on auth exceptions, omits Storage deletion, and overflows 500-op batches. | [api/privacy/account/route.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/app/api/privacy/account/route.ts#L22-L74) |
| `SEC-06` | **HIGH** | **PWA Service Worker Caches Authenticated Pages (`DEF-09`)**: Caches HTML navigation responses without purging cache on user sign-out, risking cross-user PHI exposure on shared devices. | [public/sw.js](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/public/sw.js#L51-L60) |
| `SEC-07` | **MEDIUM** | **Permissive FastAPI CORS & Default Shared Dev Secret**: `allow_origins=["*"]` with `allow_credentials=True`; `.env.example:36` and `ai_service/app/main.py:29` embed the same hardcoded 46-character dev fallback `INTERNAL_SERVICE_SECRET`. | [ai_service/app/main.py](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/ai_service/app/main.py#L21-L29), [.env.example](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/.env.example#L36) |
| `SEC-08` | **MEDIUM** | **Missing Security Headers (CSP / X-Frame-Options) & Data Retention TTL**: No CSP/HSTS/Frame headers in Next config; no Firestore/Storage retention TTL (`FR-14`). | Repo config inspection (`next.config.*` minimal; zero security header middleware) |

### 11.2 Secret Hygiene & Environment Key Inventory (No Secret Values Exposed)
* `.env.local` is gitignored ([.gitignore](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/.gitignore)) and currently sets 14 environment variables covering `NEXT_PUBLIC_FIREBASE_*`, `NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_USE_FIREBASE_EMULATOR`, `FIREBASE_ADMIN_*`, `AI_SERVICE_URL`, and `INTERNAL_SERVICE_SECRET`.
* Variables **NOT set** in `.env.local`: `GEMINI_API_KEY`, `NEXT_PUBLIC_USE_DEMO_AUTH`, `NEXT_PUBLIC_VAPID_PUBLIC_KEY`.
* Risk (`DEF-11`, `SEC-07`): `src/lib/firebase/client.ts:11-19` embeds an inline fallback Firebase client config (`smart-mid`), and `ai_service/app/main.py:29` falls back to the `.env.example:36` development `INTERNAL_SERVICE_SECRET` string if unset — the Python service must fail fast on startup in production if `INTERNAL_SERVICE_SECRET` is absent or matches the example string.

### 11.3 Unverified Security Controls
* Live Google Cloud / Firebase project IAM permissions, bucket public-access blocks, HTTPS enforcement on deployed domains, Firebase App Check (not implemented), and deployed `firestore.rules`/`storage.rules` enforcement are **Not Verified** without live cloud deployment or running emulators.

---

## 12. Testing and Verification Results

All automated checks below were executed cleanly in the current environment without modifying project source files:

| Check | Exact Command | Exit Code | Observed Result & Warnings | What It Proves | What It Does NOT Prove |
| :--- | :--- | :---: | :--- | :--- | :--- |
| **Typecheck** | `npm run typecheck` (`tsc --noEmit`) | `0` | **PASS** — zero TypeScript errors | All TS types and JSX compile statically | Does not check Next.js runtime bundling, API contracts, or live DB |
| **Lint** | `npm run lint` (`next lint`) | `0` | **PASS** — `No ESLint warnings or errors` | Code conforms to configured Next/ESLint rules | Does not detect runtime or logic bugs |
| **Node Domain Tests** | `npm test` (`node tests/run-tests.mjs`) | `0` | **PASS** — `TOTAL TESTS: 21`, `PASSED: 21`, `FAILED: 0` *(warning: `MODULE_TYPELESS_PACKAGE_JSON`)* | Domain schedule calculation, safety catalog helpers, trend conversion, fallback regex extraction on golden fixtures | Does not test live Firebase, API routes, scanned PDFs, or React UI |
| **Jest Unit Tests** | `npx jest --no-cache` | `0` | **PASS** — `4 passed, 4 total` suites (`24 passed, 24 total` tests) across `fallback-extractor`, `timezone`, `schemas`, `platform-modules` | Pure TS logic in TZ slot math, Zod validation, safety/cost helpers, and regex fallback pass unit assertions | Does not cover `<`/`>` ref ranges (`DEF-15`), `scheduleId` multi-schedule collision (`DEF-17`), or API endpoints |
| **Python AI Tests** | `$env:PYTHONPATH="ai_service"; & "ai_service\.venv\Scripts\python.exe" -m pytest ai_service\tests -v` | `0` | **PASS** — `9 passed, 1 warning in 2.65s` *(Starlette deprecation warning)* across `test_api_endpoints.py` (7) & `test_lab_parser.py` (2) | FastAPI route handlers (`TestClient`) and regex parser work for mock/text-PDF inputs | Masks `DEF-08` (uses multipart directly in test, misses Next.js JSON mismatch) & `DEF-10` (no scanned PDF fixture) |
| **Next.js Production Build** | `npm run build` (`next build`) | **`1`** | **FAIL** — `Failed to compile. src\app\layout.tsx: next/font error: Failed to fetch Plus Jakarta Sans / JetBrains Mono / IBM Plex Sans Arabic from Google Fonts` (`UNABLE_TO_VERIFY_LEAF_SIGNATURE`) | **Confirmed `DEF-16`**: production build breaks under restricted/TLS-intercepted networks due to `next/font/google` | Does not verify runtime `.next` server rendering or route bundling until resolved |
| **Firebase Rules Emulator** | *(Not run)* | N/A | **Not Verified** — no rule unit tests exist in repo | N/A | Live `firestore.rules` & `storage.rules` enforcement unverified (`DEF-01`..`03` proven statically) |
| **E2E & AI Benchmarks** | *(Not run)* | N/A | **Not Verified** — no Playwright suite or benchmark dataset exists | N/A | Full browser UX, camera scanner, OCR precision/recall, and Gemini faithfulness unverified |

---

## 13. Complete Implementation Roadmap

> **Note on Estimates:** Effort estimates below are clearly labeled approximations (engineering hours) assuming a developer familiar with Next.js App Router, Firebase Admin/Rules, and Python FastAPI. **No source files should be considered complete until every Acceptance Criterion and Definition of Done gate passes.**

### Summary of Scope Tiers
* **Required for MVP (`18` Tasks):** Fixes every Critical/High defect blocking live Firestore caregiver access, storage preservation, API authentication, production `next build`, lab deduplication, scanned PDF OCR, core medication/schedule fidelity, FR-06 user-reported copy, and Firebase Rules/API tests (`TASK-001`..`008`, `TASK-010`..`012`, `TASK-014`, `TASK-017`, `TASK-018`, `TASK-020`, `TASK-021`, `TASK-027`, `TASK-028`).
* **Required for Full Project Scope (`13` Tasks):** Completes server-side Web Push reminder cron worker, governed Firestore catalog/prices/interactions, Admin curation UI, bilingual `eng+ara` OCR, inequality lab bounds, LLM numeric hallucination guardrails, pagination/indexes/TTL retention, AI precision/recall benchmark suite, Playwright E2E, and RTL/WCAG polish.
* **Optional / Future Work (`2` Tasks):** Medication package photo cloud capture (`TASK-013`) and live external Egyptian pharmacy price API synchronization (`TASK-033`).

---

### Phase 0: Critical Security, Rules & Build Blockers

#### `TASK-001` — Align Caregiver Relationship Doc IDs & Fix Audit/Notification Rules
* **Scope Tier:** Required for MVP | **Priority:** CRITICAL | **Est. Effort:** ~3–4 hrs *(approx.)*
* **Linked Findings:** `FR-07`, `FR-13`, `DEF-01`, `DEF-06`, `ARC-03`, `SEC-02`
* **Description:** Standardize all Firestore security rule lookups on `rel_${patientUserId}_${caregiverUserId}` across relationship read helpers, scope checks, and caregiver notifications. Enforce strict ID format validation on relationship creation.
* **Why Needed:** Live Firestore caregiver access and audit logging fail 100% due to prefix mismatches (`DEF-01`, `DEF-06`).
* **Exact Files:** [firebase/firestore.rules](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/firebase/firestore.rules), [src/features/caregivers/actions.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/features/caregivers/actions.ts)
* **Dependencies:** None (Phase 0 Root)
* **Implementation Steps:**
  1. Update `hasActiveRelationship` and `isCaregiverWithScope` (`firestore.rules:13-22`) to read `/databases/$(database)/documents/caregiverRelationships/$(('rel_' + patientUserId + '_' + request.auth.uid))`.
  2. Update caregiver notification `allow create` rule (`firestore.rules:79-80`) to use `('rel_' + userId + '_' + request.auth.uid)` when patient `userId` is recipient or caregiver checks patient relationship properly.
  3. Lock `caregiverRelationships` `create` (`firestore.rules:114-122`) so `relationshipId == ('rel_' + request.resource.data.patientUserId + '_' + request.resource.data.caregiverUserId)` and allow direct creation only from verified server Admin or invitation acceptance constraints.
* **Expected Outcome:** Authorized caregivers with active relationship scopes can read granted patient collections while unauthorized callers receive `PERMISSION_DENIED`.
* **Test Cases:** Verified via `TASK-027` Firebase Emulator test matrix (`ACTIVE` vs `REVOKED` vs unlinked user vs wrong permission scope).
* **Acceptance Criteria:** 0 mismatches between app relationship ID format and all rules helpers; authorized `VIEW_MEDS`, `VIEW_SCHEDULES`, `VIEW_LAB_RESULTS` reads succeed; ungranted scopes fail with `PERMISSION_DENIED`.
* **Definition of Done:** Rules updated, syntax-validated, and 100% passing under Firebase Emulator rules tests.

#### `TASK-002` — Lock Privileged `users/{userId}` Fields & Enforce Role Integrity
* **Scope Tier:** Required for MVP | **Priority:** CRITICAL | **Est. Effort:** ~2–3 hrs *(approx.)*
* **Linked Findings:** `FR-01`, `DEF-02`, `SEC-01`
* **Description:** Prevent authenticated users from escalating `role` (e.g., to `'ADMIN'`), mutating `accountStatus`, or spoofing `email` via client Firestore SDK updates.
* **Why Needed:** Any owner can currently write `role: 'ADMIN'` to their own user document (`DEF-02`).
* **Exact Files:** [firebase/firestore.rules](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/firebase/firestore.rules#L25-L30), [src/lib/firebase/auth-context.tsx](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/lib/firebase/auth-context.tsx)
* **Dependencies:** None
* **Implementation Steps:**
  1. Restrict `users/{userId}` `allow create` so `request.resource.data.role in ['PATIENT', 'CAREGIVER']` and `request.resource.data.accountStatus == 'ACTIVE'`.
  2. Update `users/{userId}` `allow update` (`line 28`) to deny modifications touching any key in `['uid', 'createdAt', 'role', 'accountStatus', 'email']`.
  3. Ensure role promotion (`ADMIN`) occurs strictly through Firebase Admin SDK CLI/server scripts + custom claims.
* **Expected Outcome:** Client attempt to set `role: 'ADMIN'` or `accountStatus` throws `PERMISSION_DENIED`.
* **Test Cases:** Owner updating `displayName`/`timezone` (Allowed); owner updating `role`, `accountStatus`, `email` (Denied).
* **Acceptance Criteria:** Client write to privileged keys rejected in emulator tests; normal profile updates succeed.
* **Definition of Done:** Updated rules tested under Firebase Emulator and merged.

#### `TASK-003` — Align Cloud Storage Lab Path & Implement Short-Lived Lab File Access
* **Scope Tier:** Required for MVP | **Priority:** CRITICAL | **Est. Effort:** ~5–6 hrs *(approx.)*
* **Linked Findings:** `FR-08`, `DEF-03`, `ARC-04`, `SEC-03`
* **Description:** Fix the Cloud Storage upload path mismatch, remove swallowed upload failures, stop persisting long-lived `getDownloadURL` tokens, and allow authorized caregivers (`VIEW_LAB_RESULTS`) to view original lab files safely via an authenticated signed-URL / stream route.
* **Why Needed:** Lab uploads currently violate `storage.rules` (`{reportId}/{fileName}` vs `{reportId}_{safeName}`), get silently ignored, and leave caregivers unable to inspect source PDFs/images (`DEF-03`).
* **Exact Files:** [src/features/laboratory/actions.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/features/laboratory/actions.ts#L276-L342), [firebase/storage.rules](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/firebase/storage.rules), *New:* `src/app/api/lab-reports/[id]/file/route.ts`, [src/app/(dashboard)/lab-reports/[id]/page.tsx](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/app/(dashboard)/lab-reports/%5Bid%5D/page.tsx)
* **Dependencies:** `TASK-001`, `TASK-004`
* **Implementation Steps:**
  1. Update `actions.ts:277` to upload to `users/${userId}/labReports/${reportId}/${safeName}`.
  2. Fail fast (propagate actionable error instead of swallowing `console.warn` at line 283) if Storage upload rejects; persist `storagePath` and remove long-lived public token reliance.
  3. Add `GET /api/lab-reports/[id]/file` verifying Firebase ID token, checking owner OR `ACTIVE` caregiver with `VIEW_LAB_RESULTS`, and streaming bytes or returning a short-lived signed URL (e.g., 5-minute TTL) from Admin Storage.
  4. Update lab report detail UI to fetch preview via the authenticated file endpoint.
* **Expected Outcome:** Original lab PDFs/images persist reliably and are accessible only to the patient or actively consented caregivers.
* **Test Cases:** Upload PDF in live/emulator mode -> verify path `/users/{uid}/labReports/{id}/{name}`; verify owner read `200`, scoped caregiver read `200`, revoked caregiver `403`, unauthenticated `401`.
* **Acceptance Criteria:** Zero swallowed Storage failures; revoked caregivers immediately lose source-document access.
* **Definition of Done:** API handler + client actions + Storage rules verified cleanly.

#### `TASK-004` — Enforce Authentication, Tenant Ownership, Input Limits & Rate Limiting on All API Routes
* **Scope Tier:** Required for MVP | **Priority:** HIGH | **Est. Effort:** ~6–8 hrs *(approx.)*
* **Linked Findings:** `REQ-MOD-L-APIAUTH`, `DEF-04`, `SEC-04`
* **Description:** Secure `/api/extract/lab-report`, `/api/recognize/medication`, and `/api/ai/report-assistant` with shared Firebase ID token validation, size/MIME limits, and per-user rate limiting.
* **Why Needed:** Three public POST endpoints currently run unauthenticated OCR/catalog/Gemini compute for anonymous callers (`DEF-04`).
* **Exact Files:** *New:* `src/lib/api/auth-guard.ts`, [src/app/api/extract/lab-report/route.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/app/api/extract/lab-report/route.ts), [src/app/api/recognize/medication/route.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/app/api/recognize/medication/route.ts), [src/app/api/ai/report-assistant/route.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/app/api/ai/report-assistant/route.ts), client callers in `(dashboard)/*`
* **Dependencies:** None
* **Implementation Steps:**
  1. Create `requireAuthenticatedUser(request)` extracting `Bearer` ID token and validating via `adminAuth.verifyIdToken`, rejecting invalid/missing tokens with `401` (supporting controlled explicit local Demo Mode flag only when `NEXT_PUBLIC_USE_DEMO_AUTH === 'true'` and in non-production).
  2. Enforce sliding-window rate limits per UID/IP (returning `429` on exhaustion) and reject uploads >10MB or disallowed MIME types (`400`/`413`) in `/api/extract/lab-report` and `/api/recognize/medication`.
  3. Pass the user's Firebase ID token in `Authorization: Bearer` headers from client fetch callers (`lab-reports/upload`, `medications/new`, `lab-reports/[id]`).
* **Expected Outcome:** Unauthenticated API calls return `401`, oversized files return `413`, and rapid abuse returns `429`.
* **Test Cases:** Automated route tests sending no token -> `401`; bad token -> `401`; >10MB upload -> `413`; valid token -> `200`.
* **Acceptance Criteria:** Zero unauthenticated compute endpoints outside `/api/health`.
* **Definition of Done:** All Next.js route handlers covered by automated integration assertions in `TASK-028`.

#### `TASK-005` — Harden `DELETE /api/privacy/account` Auth Errors, Chunked Batches & Storage Cleanup
* **Scope Tier:** Required for MVP | **Priority:** HIGH | **Est. Effort:** ~4–5 hrs *(approx.)*
* **Linked Findings:** `FR-14`, `REQ-MOD-L-RET`, `DEF-05`, `SEC-05`
* **Description:** Fix account deletion so invalid tokens fail closed (`401`), Firestore subcollection deletes chunk at `<=450` writes per batch, and all Storage objects under `users/${uid}/` are deleted alongside Firestore & Auth.
* **Why Needed:** Current `catch (err)` masks invalid tokens with `HTTP 202`, crashes on >500 Firestore documents, and orphans PHI files in Cloud Storage (`DEF-05`).
* **Exact Files:** [src/app/api/privacy/account/route.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/app/api/privacy/account/route.ts), [src/features/privacy/actions.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/features/privacy/actions.ts)
* **Dependencies:** `TASK-004`
* **Implementation Steps:**
  1. Separate `adminAuth.verifyIdToken(token)` try/catch to immediately return `401 Unauthorized`.
  2. Extract helper `deleteCollectionInChunks(collectionRef, batchSize = 400)` iterating until empty for all user subcollections and caregiver invitations/relationships (`patientUserId == uid` or `caregiverUserId == uid`).
  3. Call `adminStorage.bucket().deleteFiles({ prefix: 'users/' + uid + '/' })` before deleting `adminAuth.deleteUser(uid)`.
  4. Return `500` on unexpected Admin SDK failure instead of spoofing `202` success fallback in live mode.
* **Expected Outcome:** Complete cryptographic & storage wipe on user deletion regardless of history size.
* **Test Cases:** Test invalid token (`401`); test deleting account with 600 mock logs/docs + storage prefix verification (`200`).
* **Acceptance Criteria:** 0 orphaned Storage objects and 0 batch-size exceptions for >500 subcollection docs.
* **Definition of Done:** Verified via unit/integration tests and error-path assertions.

#### `TASK-006` — Fix `npm run build` Offline Font Failure (`next/font/local`) & Remove Conflicting Firebase Fallbacks
* **Scope Tier:** Required for MVP | **Priority:** HIGH | **Est. Effort:** ~3–4 hrs *(approx.)*
* **Linked Findings:** `REQ-INFRA-BUILD`, `DEF-11`, `DEF-16`
* **Description:** Replace external `next/font/google` network fetches in `src/app/layout.tsx` with locally bundled fonts (`next/font/local`) and remove conflicting inline fallback `projectId` (`smart-mid` vs `smart-medication-dev` vs `smart-medication-adherence`).
* **Why Needed:** `npm run build` fails with exit `1` (`UNABLE_TO_VERIFY_LEAF_SIGNATURE`) and misconfigured Firebase envs silently bind to stale placeholder projects (`DEF-11`, `DEF-16`).
* **Exact Files:** [src/app/layout.tsx](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/app/layout.tsx), [src/lib/firebase/client.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/lib/firebase/client.ts#L11-L19), [src/lib/firebase/admin.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/lib/firebase/admin.ts#L30), [docker-compose.yml](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/docker-compose.yml#L14), [.env.example](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/.env.example)
* **Dependencies:** None
* **Implementation Steps:**
  1. Download `Plus Jakarta Sans`, `JetBrains Mono`, and `IBM Plex Sans Arabic` WOFF2 font files locally under `src/app/fonts/` and switch `layout.tsx` imports from `next/font/google` to `next/font/local` keeping identical CSS variables.
  2. Remove hardcoded fallback `apiKey`/`projectId` (`smart-mid`) in `client.ts`; throw an explicit config error if live mode is active with missing `NEXT_PUBLIC_FIREBASE_*` env vars.
  3. Standardize placeholder example IDs cleanly across `admin.ts`, `.env.example`, and `docker-compose.yml`.
* **Expected Outcome:** `npm run build` succeeds offline or behind strict TLS proxies (`exit 0`).
* **Test Cases:** Execute `npm run build` without outbound Google Fonts connectivity -> exit code `0`.
* **Acceptance Criteria:** Clean `.next` production build; explicit startup failure when live Firebase env is omitted.
* **Definition of Done:** `npm run typecheck`, `npm run lint`, and `npm run build` all pass cleanly.

---

### Phase 1: Core Architecture, Consent Transactions & PWA Security

#### `TASK-007` — Move Caregiver Consent Accept/Revoke & History to Server Admin API
* **Scope Tier:** Required for MVP | **Priority:** HIGH | **Est. Effort:** ~6 hrs *(approx.)*
* **Linked Findings:** `FR-07`, `FR-13`, `DEF-06`, `DEF-20`, `ARC-02`
* **Description:** Replace cross-user browser writes in `acceptCaregiverInvitation` and `revokeCaregiverAccess` with atomic Next.js Admin API handlers that validate tokens/invitations, stamp `revokedAt`, append historical grant/revoke audit events (`CAREGIVER_CONSENT_GRANTED`, `CAREGIVER_CONSENT_REVOKED`), and preserve consent timeline history.
* **Why Needed:** Caregiver acceptance cannot legally write to the patient's `auditLogs` via client rules (`DEF-06`), and deterministic overwrite wipes prior revocation history (`DEF-20`).
* **Exact Files:** *New:* `src/app/api/caregivers/respond/route.ts`, *New:* `src/app/api/caregivers/revoke/route.ts`, [src/features/caregivers/actions.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/features/caregivers/actions.ts#L150-L405), [src/types/index.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/types/index.ts)
* **Dependencies:** `TASK-001`, `TASK-004`
* **Implementation Steps:**
  1. Implement `POST /api/caregivers/respond` checking authenticated caller matches invite email/UID, updating invitation status, writing `caregiverRelationships/rel_{p}_{cg}` with `consentHistory[]` array/events, and writing patient `auditLogs` via `adminDb` transaction.
  2. Implement `POST /api/caregivers/revoke` checking authenticated patient ownership, stamping `status: 'REVOKED'`, `revokedAt`, appending to `consentHistory[]`, and creating revocation audit entry + notification.
  3. Update `caregivers/actions.ts` live branch to call these API routes.
* **Expected Outcome:** Consent grants, revocations, re-grants, and bilateral audit trails record atomically.
* **Test Cases:** Invite -> accept as caregiver -> check patient `auditLogs` + `consentHistory` -> revoke -> re-invite -> verify history preserved.
* **Acceptance Criteria:** 0 Firestore rule violations during live consent acceptance/revocation; `revokedAt` stamped cleanly.
* **Definition of Done:** Automated route tests & UI flow verified.

#### `TASK-008` — Purge Service Worker PHI Navigation Caching & Clear Caches on Sign-Out
* **Scope Tier:** Required for MVP | **Priority:** HIGH | **Est. Effort:** ~2–3 hrs *(approx.)*
* **Linked Findings:** `REQ-MOD-L-RET`, `DEF-09`, `SEC-06`
* **Description:** Restrict `public/sw.js` `CacheStorage` exclusively to immutable public static assets (`/_next/static/`, icons, fonts) and exclude `/api/*` and authenticated dashboard HTML routes; trigger cache purge on user sign-out.
* **Why Needed:** `sw.js:51-60` caches visited dashboard pages offline, risking PHI disclosure on shared browsers after logout (`SEC-06`).
* **Exact Files:** [public/sw.js](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/public/sw.js#L51-L60), [src/lib/firebase/auth-context.tsx](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/lib/firebase/auth-context.tsx)
* **Dependencies:** None
* **Implementation Steps:**
  1. Remove dynamic HTML/navigation caching for `(dashboard)` and `/api/*` routes in `sw.js` `fetch` listener; apply network-only strategy.
  2. Handle `postMessage({ type: 'CLEAR_USER_CACHES' })` in `sw.js` and send it inside `signOut` in `auth-context.tsx`.
* **Expected Outcome:** Signed-out shared browsers hold zero cached clinical HTML responses.
* **Test Cases:** Log in -> visit `/dashboard`, `/lab-results` -> sign out -> inspect `caches.keys()` -> 0 private pages retained.
* **Acceptance Criteria:** Zero authenticated HTML or API payloads stored in `CacheStorage`.
* **Definition of Done:** Manual/Playwright SW cache verification passed.

#### `TASK-009` — Unify Demo/Live Persistence Adapter Invariants, Security Headers & Secret Guard
* **Scope Tier:** Required for Full Project Scope | **Priority:** MEDIUM | **Est. Effort:** ~6–8 hrs *(approx.)*
* **Linked Findings:** `ARC-01`, `SEC-07`, `SEC-08`
* **Description:** Extract shared invariant checks (`status -> schedule.active`, `confirmLabResults` replace-by-`reportId`, `isUserReported`) cleanly ahead of Demo/Firestore drivers, lock FastAPI CORS + startup secret checks, and add standard HTTP security headers (`next.config`).
* **Why Needed:** Eliminates silent divergence between Demo Mode and Firestore (`ARC-01`) and hardens container defaults (`SEC-07`, `SEC-08`).
* **Exact Files:** [ai_service/app/main.py](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/ai_service/app/main.py#L21-L29), `next.config.mjs` / `next.config.js`, `src/features/*`
* **Dependencies:** `TASK-006`
* **Implementation Steps:**
  1. Require explicit `ALLOWED_ORIGINS` env in FastAPI CORS instead of `"*"` with credentials; reject startup in non-dev `ENV=production` if `INTERNAL_SERVICE_SECRET` uses the `.env.example` string.
  2. Configure `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, and baseline CSP headers in `next.config`.
  3. Extract pure state-transition helpers shared by Demo and Firestore actions.
* **Expected Outcome:** Consistent behavior across Demo and Live backends plus tightened HTTP headers & CORS.
* **Test Cases:** `pytest` startup check with missing/example secret under `ENV=production`; `curl -I` verifying Next.js security headers.
* **Acceptance Criteria:** Zero hardcoded dev-secret acceptance in prod; invariant helpers unit-tested.
* **Definition of Done:** Verified via unit & Python startup tests.

---

### Phase 2: Auth Lifecycle, FR-06 Patient Safety Copy & Medication Management

#### `TASK-010` — Fix Demo Session Restore on Reload When `user === null`
* **Scope Tier:** Required for MVP | **Priority:** MEDIUM | **Est. Effort:** ~2 hrs *(approx.)*
* **Linked Findings:** `FR-01`, `DEF-11`
* **Description:** Prevent `auth-context.tsx:131-138` from restoring stale `localStorage` demo profiles during live Firebase sessions when Firebase Auth reports `user === null`.
* **Why Needed:** Prevents unauthenticated UI states displaying phantom patient names or issuing failing Firestore queries (`DEF-11`).
* **Exact Files:** [src/lib/firebase/auth-context.tsx](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/lib/firebase/auth-context.tsx#L131-L138)
* **Dependencies:** `TASK-006`
* **Implementation Steps:**
  1. Restore demo profile from `localStorage` ONLY when explicit Demo Mode (`useDemoAuth === true`) is active; clear stale demo cache on live Firebase initialization.
* **Expected Outcome:** Clean separation of Live Auth vs Demo Auth session states on page refresh.
* **Test Cases:** Toggle live mode with leftover demo storage -> reload -> redirect cleanly to `/login`.
* **Acceptance Criteria:** `profile` is never populated in live mode while `firebaseUser === null`.
* **Definition of Done:** Verified in Auth unit/E2E check.

#### `TASK-011` — Populate `DoseLog.isUserReported` & Render FR-06 / Missed-Dose Safety Notices
* **Scope Tier:** Required for MVP | **Priority:** MEDIUM | **Est. Effort:** ~3 hrs *(approx.)*
* **Linked Findings:** `FR-06`, `FR-15`, `MF-03`, `DEF-18`
* **Description:** Set `isUserReported: true` on every dose log created via `logDose`, activate `dashboard.disclaimerNotice` (`translations.ts:115,492`), and add bilingual warnings explaining (a) logged confirmations are user-reported and not proof of ingestion (`FR-06`) and (b) never to double or compensate a missed dose without medical guidance (§10.2 #5).
* **Why Needed:** Fulfills unimplemented mandatory safety requirements `FR-06` and `§10.2 #5`.
* **Exact Files:** [src/features/dose-logs/actions.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/features/dose-logs/actions.ts#L114-L165), [src/app/(dashboard)/dashboard/page.tsx](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/app/(dashboard)/dashboard/page.tsx), [src/components/reminders/active-reminder-alert.tsx](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/components/reminders/active-reminder-alert.tsx), [src/app/(dashboard)/dose-history/page.tsx](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/app/(dashboard)/dose-history/page.tsx), [src/lib/i18n/translations.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/lib/i18n/translations.ts)
* **Dependencies:** None
* **Implementation Steps:**
  1. Populate `isUserReported: true` in both Demo & Firestore writes inside `logDose`.
  2. Add localized `en`/`ar` safety strings (`userReportedNotice`, `missedDoseNoDoubleNotice`) and render them on reminder modal, dashboard adherence card, caregiver view, and dose history logs alongside `dashboard.disclaimerNotice`.
* **Expected Outcome:** Clear clinical boundaries visible everywhere doses are recorded or reviewed.
* **Test Cases:** Log dose -> assert `DoseLog.isUserReported === true`; switch `en`/`ar` -> verify notice renders in both languages.
* **Acceptance Criteria:** 100% of new `DoseLog` documents have `isUserReported: true` and UI banners pass review.
* **Definition of Done:** Unit test + UI screenshot/DOM verification.

#### `TASK-012` — Fix `FrequencyType` Enum Display & Live `updateMedication` Schedule Cascade
* **Scope Tier:** Required for MVP | **Priority:** MEDIUM | **Est. Effort:** ~2–3 hrs *(approx.)*
* **Linked Findings:** `FR-02`, `DEF-12`, `DEF-14`, `ARC-07`
* **Description:** Fix UI enum checks from `"INTERVAL"`/`"PRN"` to `'INTERVAL_DAYS'`/`'AS_NEEDED'` (`medications/page.tsx:116-117`) and propagate `status === 'ACTIVE'` to linked Firestore `schedules` inside `updateMedication` even when no `schedule` edit payload is passed.
* **Why Needed:** Prevents paused/archived medications from continuing to trigger live dose schedules (`DEF-14`) and stops raw enum tokens showing in UI (`DEF-12`).
* **Exact Files:** [src/app/(dashboard)/medications/page.tsx](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/app/(dashboard)/medications/page.tsx#L116-L117), [src/features/medications/actions.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/features/medications/actions.ts#L409-L441)
* **Dependencies:** None
* **Implementation Steps:**
  1. Update `medications/page.tsx` conditional formatting to map `'DAILY' | 'SPECIFIC_DAYS' | 'INTERVAL_DAYS' | 'AS_NEEDED'` via `translations.ts`.
  2. Inside `updateMedication` Firestore branch, whenever `input.status` changes without `input.schedule`, query `users/{uid}/schedules` where `medicationId == id` and batch-update `active: input.status === 'ACTIVE'`.
* **Expected Outcome:** Paused/archived medications deactivate schedules symmetrically across Demo and Firestore.
* **Test Cases:** Pause med without changing schedule -> assert linked `schedules.active === false` in both modes -> check slot generation skips med.
* **Acceptance Criteria:** Zero `ACTIVE` schedules remain on `PAUSED`/`ARCHIVED` medications.
* **Definition of Done:** Unit test + Typecheck/Lint green.

#### `TASK-013` — Implement Optional Medication Package Photo Upload to Cloud Storage
* **Scope Tier:** Optional / Future Work | **Priority:** LOW | **Est. Effort:** ~3 hrs *(approx.)*
* **Linked Findings:** `REQ-MOD-B-MEDIA`, `DEF-20`
* **Description:** Wire scanned/captured package image uploads in `medications/new` to Firebase Cloud Storage (`users/{uid}/medicationPhotos/{fileName}` matching `storage.rules:38-42`) and store `packageImageUrl`/`storagePath` safely on `Medication`.
* **Why Needed:** `storage.rules:38-42` provisions package photos, but `medications/new/page.tsx` omits uploading them.
* **Exact Files:** [src/app/(dashboard)/medications/new/page.tsx](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/app/(dashboard)/medications/new/page.tsx#L266-L324), [src/features/medications/actions.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/features/medications/actions.ts)
* **Dependencies:** `TASK-003`
* **Implementation Steps:** Upload optional image under `medicationPhotos/`, validate image size/MIME via `storage.rules`, persist path, and clean up via `TASK-005` on deletion.
* **Expected Outcome:** Scanned package photos persist and clean up cleanly.
* **Test Cases:** Upload package photo on creation -> verify Storage object -> delete account -> verify Storage deleted.
* **Acceptance Criteria:** Image uploads succeed cleanly without failing when image upload is skipped.
* **Definition of Done:** Tested on create/delete path.

---

### Phase 3: Reminders, Schedule Sync & Server Background Push Worker

#### `TASK-014` — Fix `generateDailySlots` `scheduleId` Match, Event State Clarity & Query Indexing
* **Scope Tier:** Required for MVP | **Priority:** HIGH | **Est. Effort:** ~4 hrs *(approx.)*
* **Linked Findings:** `FR-04`, `FR-05`, `DEF-09`, `DEF-17`, `ARC-08`
* **Description:** Require `log.scheduleId === sched.id` (with fallback for legacy logs lacking `scheduleId`), stop reading unindexed `limit(100)` `doseEvents` in `syncDailyDoseEvents` by scoping query with `where('scheduledDate', '==', dateStr)`, and surface distinct `UNCONFIRMED` vs `MISSED` breakdown in adherence analytics.
* **Why Needed:** Prevents cross-schedule collision and avoids silent truncation once patients accumulate >100 lifetime `doseEvents` (`DEF-09`, `DEF-17`).
* **Exact Files:** [src/lib/dates/timezone.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/lib/dates/timezone.ts#L97-L166), [src/features/schedules/events.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/features/schedules/events.ts#L112-L234)
* **Dependencies:** None
* **Implementation Steps:**
  1. Update `generateDailySlots` log matcher (`timezone.ts:97-102`) to match `(!log.scheduleId || log.scheduleId === sched.id)` alongside `medicationId`, `scheduledDate`, and normalized `scheduledTime`.
  2. Replace `limit(100)` unsorted query in `events.ts` with `where('scheduledDate', '==', targetDateStr)` scoped query (`doseEvents` and `doseLogs`).
  3. Add explicit `unconfirmedCount` alongside `takenCount`, `skippedCount`, `missedCount` in `calculateAdherenceMetrics`.
* **Expected Outcome:** Accurate multi-schedule daily grids and non-truncating sync regardless of patient history age.
* **Test Cases:** Medication with 2 separate `MedicationSchedule` docs + 150 historical `doseEvents` -> sync target day -> verify today's events always sync without truncation or collision.
* **Acceptance Criteria:** All timezone/slot unit tests updated and passing with >100 prior events fixture.
* **Definition of Done:** Jest & Node tests cover multi-schedule collision and >100-event scaling.

#### `TASK-015` — Web Push VAPID Subscription Management & Service Worker `'take'` Action
* **Scope Tier:** Required for Full Project Scope | **Priority:** HIGH | **Est. Effort:** ~5 hrs *(approx.)*
* **Linked Findings:** `REQ-MOD-C-BG`, `FR-04`, `DEF-09`, `MF-01`
* **Description:** Install `web-push`, add `POST /api/notifications/subscribe` storing browser push subscriptions under `users/{uid}/pushSubscriptions`, handle VAPID registration in `pwa-register.tsx`, and wire `sw.js` notification `'take'` click action to a lightweight authenticated API dose-log endpoint.
* **Why Needed:** `NEXT_PUBLIC_VAPID_PUBLIC_KEY` and push infrastructure are missing, and clicking `'take'` in `sw.js:102-119` does nothing (`DEF-09`).
* **Exact Files:** `package.json` (`web-push`), `public/sw.js`, [src/components/pwa-register.tsx](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/components/pwa-register.tsx), *New:* `src/app/api/notifications/subscribe/route.ts`, *New:* `src/app/api/doses/log/route.ts`
* **Dependencies:** `TASK-004`, `TASK-008`, `TASK-014`
* **Implementation Steps:**
  1. Add `web-push` server dependency and document `NEXT_PUBLIC_VAPID_PUBLIC_KEY` / `VAPID_PRIVATE_KEY`.
  2. Implement `POST/DELETE /api/notifications/subscribe` storing encrypted endpoints in `users/{uid}/pushSubscriptions/{hash}` (update `firestore.rules` to allow owner create/delete).
  3. Update `sw.js` `push` and `notificationclick` listeners to render reminder actions and call `POST /api/doses/log` (or focus modal cleanly on auth expiry).
* **Expected Outcome:** Users opting into push alerts persist valid VAPID subscriptions and confirm/snooze from OS notifications.
* **Test Cases:** Mock Push subscription save -> trigger test push payload -> verify SW notification action invocation calls API cleanly.
* **Acceptance Criteria:** `410 Gone` subscriptions pruned automatically; zero silent SW failures.
* **Definition of Done:** Verified via unit tests + browser Push test.

#### `TASK-016` — Implement Server-Side Scheduled Reminder & Caregiver Escalation Worker
* **Scope Tier:** Required for Full Project Scope | **Priority:** HIGH | **Est. Effort:** ~6–8 hrs *(approx.)*
* **Linked Findings:** `REQ-MOD-C-BG`, `FR-04`, `DEF-09`, `MF-01`
* **Description:** Build an authenticated server cron worker (`POST /api/jobs/reminders`, protected via `CRON_SECRET` / OIDC header) querying active schedules across patient timezones, creating deterministic `doseEvents`, sending Web Push notifications, and escalating unconfirmed overdue doses to consented caregivers with `RECEIVE_MISSED_ALERTS`.
* **Why Needed:** Reminders & escalations currently stop completely once the patient closes their browser tab (`DEF-09`).
* **Exact Files:** *New:* `src/app/api/jobs/reminders/route.ts`, [src/features/schedules/events.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/features/schedules/events.ts), [firebase/firestore.rules](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/firebase/firestore.rules)
* **Dependencies:** `TASK-001`, `TASK-014`, `TASK-015`
* **Implementation Steps:**
  1. Implement `POST /api/jobs/reminders` authenticated via constant-time `CRON_SECRET` check (`401` on mismatch).
  2. Expand today's scheduled slots idempotently using deterministic IDs (`${dateStr}_${scheduleId}_${timeStr}`), dispatch Web Push reminders for due windows, and escalate overdue slots to caregiver `users/{cgId}/notifications` + optional caregiver push subscriptions.
  3. Add idempotency markers (`reminderSentAt`, `escalatedAt`) on `doseEvents` to prevent duplicate alerts on retry.
* **Expected Outcome:** Reminders and caregiver escalations execute reliably headless every 1–5 minutes.
* **Test Cases:** Simulate overdue slot past `escalationThresholdMinutes` with 0 open tabs -> invoke worker twice -> assert exactly 1 notification & 1 caregiver escalation created.
* **Acceptance Criteria:** Idempotent retry behavior (no duplicate notifications); caregiver only notified if relationship `ACTIVE` and scope includes `RECEIVE_MISSED_ALERTS`.
* **Definition of Done:** Integration test suite validates slot creation, push send call, and idempotency.

---

### Phase 4: Laboratory Ingestion, Scanned-PDF OCR & Analytics Fixes

#### `TASK-017` — Fix Live `confirmLabResults` Deduplication & Persist `confidence`
* **Scope Tier:** Required for MVP | **Priority:** HIGH | **Est. Effort:** ~3–4 hrs *(approx.)*
* **Linked Findings:** `FR-08`, `FR-09`, `DEF-07`
* **Description:** Make live `confirmLabResults` delete existing `labResults` linked to `reportId` before writing confirmed rows inside a Firestore batch/transaction (matching Demo Mode parity) and persist `confidence` on every `LabResult`.
* **Why Needed:** Re-confirming a report creates duplicate datapoints in Firestore (`DEF-07`) and drops required FR-09 confidence metadata.
* **Exact Files:** [src/features/laboratory/actions.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/features/laboratory/actions.ts#L389-L461), [src/types/index.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/types/index.ts#L171)
* **Dependencies:** `TASK-003`
* **Implementation Steps:**
  1. Query `users/{uid}/labResults` where `reportId == params.reportId` inside live `confirmLabResults`, delete matches in a `writeBatch`, add new normalized `LabResult` docs including `confidence`, and update `labReports/{reportId}` `status: 'CONFIRMED'` atomically in the same batch (or via Admin endpoint).
* **Expected Outcome:** Confirming/re-editing any lab report produces idempotent, deduplicated trend records with preserved confidence values.
* **Test Cases:** Confirm report -> edit extracted value -> re-confirm -> assert count of `labResults` matches edited row count exactly and `confidence` is persisted.
* **Acceptance Criteria:** Zero duplicate `LabResult` rows after multiple confirmations.
* **Definition of Done:** Integration test & typecheck/lint green.

#### `TASK-018` — Add PDF-to-Image Rasterization + OCR Fallback for Scanned Lab Reports
* **Scope Tier:** Required for MVP | **Priority:** HIGH | **Est. Effort:** ~5–6 hrs *(approx.)*
* **Linked Findings:** `FR-08`, `REQ-MOD-F-OCR`, `DEF-10`, `MF-04`
* **Description:** Fix FastAPI `/extract/lab-report/upload` so PDFs yielding blank `pypdf` text streams are rasterized page-by-page (e.g., via `pypdfium2` + `Pillow` without needing external binary errors) and processed with `pytesseract`, returning explicit structured error (`422`) rather than decoding binary PDF bytes via `.decode("utf-8")` when unreadable.
* **Why Needed:** Scanned lab PDFs silently extract 0 tests in both Next `unpdf` and Python `pypdf`, and Python passes compressed PDF bytes to regex matching (`DEF-10`).
* **Exact Files:** [ai_service/requirements.txt](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/ai_service/requirements.txt), [ai_service/app/main.py](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/ai_service/app/main.py#L85-L106), [src/app/api/extract/lab-report/route.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/app/api/extract/lab-report/route.ts), [src/app/(dashboard)/lab-reports/upload/page.tsx](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/app/(dashboard)/lab-reports/upload/page.tsx)
* **Dependencies:** `TASK-004`
* **Implementation Steps:**
  1. Add `pypdfium2` (or `pdf2image` + `poppler-utils` in `ai_service/Dockerfile`) to `ai_service/requirements.txt`.
  2. In `main.py:/extract/lab-report/upload`, if `.pdf` text extraction yields `< 20` characters, render pages at 200+ DPI and pass each bitmap to `pytesseract.image_to_string`.
  3. Never call `.decode("utf-8")` on `.pdf`/binary blobs; return explicit `extractionStatus: 'NEEDS_MANUAL_ENTRY'` + ambiguity note if still empty.
  4. Surface clear manual-entry guidance in `lab-reports/upload/page.tsx` when image-only PDF cannot be read cleanly.
* **Expected Outcome:** Scanned image-only lab PDFs successfully feed OCR text to biomarker extraction.
* **Test Cases:** `pytest` fixture with an image-embedded non-text PDF -> assert OCR extracts mock biomarker line cleanly without UTF-8 decode crash.
* **Acceptance Criteria:** Zero binary PDF garbage fed into parser; scanned PDF fixture extracts tests cleanly.
* **Definition of Done:** `pytest` test suite passes with scanned PDF fixture.

#### `TASK-019` — Parse Inequality Reference Ranges (`<`/`>`) & Unify TS/Python Parser Parity
* **Scope Tier:** Required for Full Project Scope | **Priority:** MEDIUM | **Est. Effort:** ~4 hrs *(approx.)*
* **Linked Findings:** `FR-09`, `DEF-15`, `ARC-06`
* **Description:** Extend both `ai_service/app/parsers/lab_parser.py` and `src/lib/ai/fallback-extractor.ts` to parse `< X`, `<= X`, `> Y`, `>= Y` reference bounds without substituting catalog defaults, return `null` (not invented `today`) when `collectionDate` is absent in TS, and align lab facility patterns (`General Hospital Pathology`).
* **Why Needed:** Lipid/metabolic panels routinely report one-sided reference limits (`LDL < 100`, `HDL > 40`); current parsers drop them and fabricate dates (`DEF-15`).
* **Exact Files:** [ai_service/app/parsers/lab_parser.py](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/ai_service/app/parsers/lab_parser.py#L146-L180), [src/lib/ai/fallback-extractor.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/lib/ai/fallback-extractor.ts#L140-L180), `tests/fallback-extractor.test.ts`, `ai_service/tests/test_lab_parser.py`
* **Dependencies:** None
* **Implementation Steps:**
  1. Parse `(<=|<)\s*(\d+(?:\.\d+)?)` into `{ referenceLow: null, referenceHigh: X }` and `(>=|>)\s*(\d+(?:\.\d+)?)` into `{ referenceLow: Y, referenceHigh: null }`.
  2. Change `fallback-extractor.ts:140` missing date to `null` + ambiguity note matching `lab_parser.py:146`, letting review UI require user confirmation.
  3. Add shared golden test vectors verified identically across Jest and `pytest`.
* **Expected Outcome:** Identical structured extraction output regardless of whether FastAPI or Next.js fallback runs.
* **Test Cases:** Golden inputs with `<130 mg/dL`, `>40 mg/dL`, and omitted report date tested in both `jest` and `pytest`.
* **Acceptance Criteria:** TS and Python outputs match field-for-field on golden corpus.
* **Definition of Done:** Cross-engine parity tests pass in both `jest` and `pytest`.

#### `TASK-020` — Fix `"undefined"` Reference Range Formatting in Lab Results & Trends UI
* **Scope Tier:** Required for MVP | **Priority:** MEDIUM | **Est. Effort:** ~1–2 hrs *(approx.)*
* **Linked Findings:** `FR-09`, `FR-10`, `DEF-13`
* **Description:** Update nullish checks in `lab-results/page.tsx:73-77` and `lab-results/trends/page.tsx:516-519` from `!== null` to `!= null`, supporting single-sided bounds (`< high`, `> low`) and `Not specified`.
* **Why Needed:** Optional fields omitted from Firestore serialize as `undefined`, currently rendering literal `"undefined - ..."` strings (`DEF-13`).
* **Exact Files:** [src/app/(dashboard)/lab-results/page.tsx](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/app/(dashboard)/lab-results/page.tsx#L73-L77), [src/app/(dashboard)/lab-results/trends/page.tsx](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/app/(dashboard)/lab-results/trends/page.tsx#L516-L519)
* **Dependencies:** None
* **Implementation Steps:** Extract `formatReferenceRange(low?: number | null, high?: number | null, unit?: string)` helper handling both bounds, single-sided `<` / `>`, or absent bounds cleanly.
* **Expected Outcome:** Zero `"undefined"` text strings anywhere on lab tables or trend charts.
* **Test Cases:** Unit-test helper on `{0, 100}`, `{undefined, 130}`, `{40, undefined}`, `{undefined, undefined}`.
* **Acceptance Criteria:** Visual table checks show clean formatted bounds or localized fallback text.
* **Definition of Done:** Unit test + Typecheck/Lint green.

---

### Phase 5: Medicine Recognition, Bilingual OCR & Governed Drug/Cost Data

#### `TASK-021` — Fix `/api/recognize/medication` <-> FastAPI Contract & Implement Image OCR
* **Scope Tier:** Required for MVP | **Priority:** HIGH | **Est. Effort:** ~4–5 hrs *(approx.)*
* **Linked Findings:** `FR-11`, `DEF-08`, `ARC-05`
* **Description:** Align `/api/recognize/medication` and FastAPI `/recognize/medication` on one validated contract, fix FastAPI `main.py` to decode uploaded image bytes using `Pillow` + `pytesseract` (not `.decode("utf-8")`), and map `MedicationRecognitionResult` fields cleanly back to Next.js.
* **Why Needed:** Next.js currently fails with HTTP `422` against FastAPI, and FastAPI corrupts binary image uploads via UTF-8 decode (`DEF-08`).
* **Exact Files:** [src/app/api/recognize/medication/route.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/app/api/recognize/medication/route.ts#L50-L96), [ai_service/app/main.py](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/ai_service/app/main.py#L112-L131), `ai_service/tests/test_api_endpoints.py`
* **Dependencies:** `TASK-004`
* **Implementation Steps:**
  1. Update FastAPI `main.py` `/recognize/medication` to open `image` uploads with `PIL.Image.open(BytesIO(content))` and extract text with `pytesseract.image_to_string`, combining with `rawText` and `barcode` inputs cleanly.
  2. Update Next.js `route.ts` to forward `FormData` (supporting optional uploaded image + `ocrText` + `barcode`) with `X-Internal-Secret`, parse `MedicationRecognitionResult` (`detectedName`, `detectedStrength`, `detectedForm`, `confidence`, `success`), and run deterministic catalog ranking when candidates match.
* **Expected Outcome:** Live image and text recognition work end-to-end across Next.js and FastAPI.
* **Test Cases:** Send real PNG test fixture + `ocrText` + invalid contract assertions in `pytest` and Next.js integration tests.
* **Acceptance Criteria:** Zero HTTP `422` protocol errors; binary image extracts expected package text cleanly.
* **Definition of Done:** Cross-service payload contract verified in both test suites.

#### `TASK-022` — Enable Bilingual Arabic (`ara`) + English (`eng`) OCR Support
* **Scope Tier:** Required for Full Project Scope | **Priority:** MEDIUM | **Est. Effort:** ~3–4 hrs *(approx.)*
* **Linked Findings:** `REQ-MOD-F-OCR`, `FR-08`, `FR-11`, `DEF-19`
* **Description:** Install `tesseract-ocr-ara` inside `ai_service/Dockerfile`, update `pytesseract` calls to use `lang="eng+ara"` (configurable per upload), and allow bilingual `"eng+ara"` language selection in browser `tesseract.js` flows on `medications/new` and `lab-reports/upload`.
* **Why Needed:** Target users operate in Egypt (`EGP` / Arabic RTL UI), yet OCR is hardcoded exclusively to English (`DEF-19`).
* **Exact Files:** [ai_service/Dockerfile](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/ai_service/Dockerfile#L9), [ai_service/app/main.py](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/ai_service/app/main.py), [src/app/(dashboard)/medications/new/page.tsx](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/app/(dashboard)/medications/new/page.tsx), [src/app/(dashboard)/lab-reports/upload/page.tsx](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/app/(dashboard)/lab-reports/upload/page.tsx)
* **Dependencies:** `TASK-018`, `TASK-021`
* **Implementation Steps:** Add `tesseract-ocr-ara` apt package to `ai_service/Dockerfile`, expose `ocrLang` option (`eng` / `eng+ara`), and normalize Arabic-Indic digits (`٠١٢٣٤٥٦٧٨٩` -> `0-9`) before numeric biomarker extraction.
* **Expected Outcome:** Mixed Arabic/English medication cartons and lab headers preserve Arabic names & normalized numbers.
* **Test Cases:** Unit test Arabic-Indic numeral normalization + synthetic Arabic/English label text fixture.
* **Acceptance Criteria:** Arabic-Indic numbers parse identically to ASCII digits; container image builds with `ara` traineddata.
* **Definition of Done:** Tested in `pytest` & Jest normalization specs.

#### `TASK-023` — Migrate Catalog, Prices & Interactions to Firestore & Enforce `releaseType` Compatibility
* **Scope Tier:** Required for Full Project Scope | **Priority:** MEDIUM | **Est. Effort:** ~6–8 hrs *(approx.)*
* **Linked Findings:** `FR-12`, `REQ-MOD-H-SAFETY`, `DEF-19`, `MF-05`
* **Description:** Move hardcoded arrays in `medicine-catalog.ts` into seeded Firestore collections (`medicationCatalog`, `medicinePrices`, `interactionReferences`), enforce `releaseType` equality alongside `activeIngredients + strengthMg + dosageForm` in `findMedicineCostAlternatives`, and display dataset provenance & coverage warnings prominently.
* **Why Needed:** Security rules already provision `medicationCatalog`, `medicinePrices`, and `interactionReferences`, yet collections are unused (`DEF-19`), and IR vs XR formulations risk unsafe cost equivalence without `releaseType` checking.
* **Exact Files:** [src/lib/catalog/medicine-catalog.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/lib/catalog/medicine-catalog.ts), *New:* `scripts/seed-catalog.mjs`, *New:* `src/features/catalog/actions.ts`, [src/app/(dashboard)/medications/cost-comparison/page.tsx](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/app/(dashboard)/medications/cost-comparison/page.tsx)
* **Dependencies:** `TASK-006`, `TASK-009`
* **Implementation Steps:**
  1. Write idempotent Admin SDK seed script (`scripts/seed-catalog.mjs`) populating Firestore `medicationCatalog`, `medicinePrices`, and `interactionReferences` cleanly.
  2. Read reference collections through `src/features/catalog/actions.ts` with safe in-memory TS fallback solely in Demo Mode.
  3. Update `findMedicineCostAlternatives` to reject pairs when `releaseType` differs (e.g., Immediate Release vs Extended Release), surfacing an explicit clinical caution badge.
* **Expected Outcome:** Cost comparison and safety rules query governed Firestore reference data cleanly and block incompatible release-type swaps.
* **Test Cases:** Compare Metformin 500mg IR vs Metformin 500mg XR -> verify marked incompatible / excluded from exact equivalent alternatives.
* **Acceptance Criteria:** Static arrays act solely as Demo seed; Firestore reference reads work live; `releaseType` test passes.
* **Definition of Done:** Seed script + unit test verifying `releaseType` guard green.

#### `TASK-024` — Implement Protected Administrator Role (`ADMIN`) & Catalog Governance UI/APIs
* **Scope Tier:** Required for Full Project Scope | **Priority:** MEDIUM | **Est. Effort:** ~6–8 hrs *(approx.)*
* **Linked Findings:** `REQ-MOD-D-ADMIN`, `FR-01`, `FR-13`, `DEF-20`
* **Description:** Build Firebase custom-claim / `role === 'ADMIN'` server authorization middleware, `/admin` dashboard routes, and CRUD APIs allowing administrators to review/update `medicationCatalog`, `medicinePrices` (with `source`, `observedAt`), and `interactionReferences` while logging every modification to immutable `auditLogs`.
* **Why Needed:** `'ADMIN'` is defined in `src/types/index.ts:8` and §5.3 of the proposal, yet zero Admin UI or backend enforcement exists.
* **Exact Files:** *New:* `src/app/(dashboard)/admin/page.tsx`, *New:* `src/app/api/admin/catalog/route.ts`, [src/components/layout/sidebar.tsx](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/components/layout/sidebar.tsx), [src/lib/api/auth-guard.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/lib/api/auth-guard.ts)
* **Dependencies:** `TASK-002`, `TASK-004`, `TASK-023`
* **Implementation Steps:** Verify Firebase custom claim `admin === true` or Admin-verified profile in `requireAdminUser()`, add Admin catalog/price update forms, and emit `CATALOG_UPDATED` audit log entries cleanly.
* **Expected Outcome:** Non-admin tokens receive `403 Forbidden`; curated drug/price updates reflect immediately without code deployments.
* **Test Cases:** Patient calling `/api/admin/catalog` -> `403`; Admin claim token -> `200` + audit log created.
* **Acceptance Criteria:** Strict server RBAC check on every admin route; zero client direct writes allowed in `firestore.rules`.
* **Definition of Done:** Route tests & Admin smoke test green.

---

### Phase 6: LLM Guardrails, Scalability & Data Retention

#### `TASK-025` — Harden AI Report Assistant Grounding, Numeric Verification & Bilingual Errors
* **Scope Tier:** Required for Full Project Scope | **Priority:** HIGH | **Est. Effort:** ~5 hrs *(approx.)*
* **Linked Findings:** `REQ-MOD-J-LLM`, `DEF-04`, `DEF-20`, `MF-08`
* **Description:** Refactor `/api/ai/report-assistant` to accept `patientUserId` + `reportId`, fetch verified confirmed `LabResult` rows server-side via `adminDb` (after checking owner OR active `VIEW_LAB_RESULTS` caregiver consent), validate LLM output against allowed numbers & mandatory medical disclaimer before returning, and surface explicit status badges rather than swallowing Gemini errors.
* **Why Needed:** Caller currently submits arbitrary raw lab JSON to prompt Gemini, raw LLM text bypasses hallucination checks, and upstream errors silently degrade without indicator (`DEF-04`, `DEF-20`).
* **Exact Files:** [src/app/api/ai/report-assistant/route.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/app/api/ai/report-assistant/route.ts), [src/lib/ai/report-assistant.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/lib/ai/report-assistant.ts)
* **Dependencies:** `TASK-001`, `TASK-004`
* **Implementation Steps:**
  1. Require `reportId` (and optional `targetUserId`) in live mode; fetch `labReports` and `labResults` directly from `adminDb` after relationship check.
  2. Add post-LLM deterministic validator (`validateAssistantOutput`): extract all numeric values from LLM output and verify none contradict or invent unseen clinical metrics; verify non-diagnostic disclaimer presence; fall back cleanly to deterministic template with `fallbackReason` telemetry on failure.
  3. Add localized Arabic rendering inside deterministic fallback findings.
* **Expected Outcome:** Zero prompt-injection / forged-value abuse and verifiable numeric grounding on every AI response.
* **Test Cases:** Inject mismatched number in mocked Gemini response -> validator detects drift and flags/falls back safely; test Arabic language response parity.
* **Acceptance Criteria:** Caregiver without `VIEW_LAB_RESULTS` receives `403`; hallucinated metric test triggers safe deterministic fallback.
* **Definition of Done:** Unit & API integration tests green.

#### `TASK-026` — Implement Cursor Pagination, Missing Firestore Indexes & Retention TTL Governance
* **Scope Tier:** Required for Full Project Scope | **Priority:** MEDIUM | **Est. Effort:** ~5–6 hrs *(approx.)*
* **Linked Findings:** `FR-14`, `DEF-20`, `SEC-08`
* **Description:** Replace unbounded/truncated queries (`getMedications`, `getLabResults`, `getDoseLogs` `50`/`100` limits) with cursor-based pagination, declare missing composite indexes in `firebase/firestore.indexes.json`, and configure Firestore TTL / documented retention metadata (`expiresAt`) for transient notifications/draft scans.
* **Why Needed:** Current queries silently truncate dose history at 50/100 rows (`DEF-20`), omit needed composite indexes, and have zero automated data retention cleanup (`FR-14`).
* **Exact Files:** [firebase/firestore.indexes.json](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/firebase/firestore.indexes.json), [src/features/dose-logs/actions.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/features/dose-logs/actions.ts), [src/features/laboratory/actions.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/features/laboratory/actions.ts), [src/features/medications/actions.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/features/medications/actions.ts)
* **Dependencies:** `TASK-014`
* **Implementation Steps:** Add cursor (`startAfter`) + `pageSize` support and "Load More" UI triggers on dose history & lab results, add composite indexes (`doseEvents`, `doseLogs`, `labResults`, `auditLogs`, `caregiverRelationships`), and add `expiresAt` field + Firestore TTL documentation for notifications/failed uploads.
* **Expected Outcome:** Large patient histories paginate cleanly without silent data loss or Firestore missing-index errors.
* **Test Cases:** Seed 120 `doseLogs` -> paginate page 1/2/3 cleanly asserting total count === 120.
* **Acceptance Criteria:** Valid `firestore.indexes.json` JSON; zero silent client truncations.
* **Definition of Done:** Pagination unit/emulator test passed.

---

### Phase 7: Verification, AI Benchmarking & Academic Demo Readiness

#### `TASK-027` — Implement Automated Firebase Emulator Security Rules Test Suite
* **Scope Tier:** Required for MVP | **Priority:** HIGH | **Est. Effort:** ~5–6 hrs *(approx.)*
* **Linked Findings:** `REQ-MOD-M-TEST`, `DEF-01`, `DEF-02`, `DEF-03`, `DEF-06`
* **Description:** Add `@firebase/rules-unit-testing` suite validating every patient isolation rule, caregiver relationship scope (`VIEW_MEDS`, `VIEW_SCHEDULES`, `VIEW_LAB_RESULTS`), privilege escalation protection (`DEF-02`), immutable `auditLogs`, and Cloud Storage lab/medication paths (`DEF-03`).
* **Why Needed:** Every Critical/High security bug (`DEF-01..03`) slipped into the repository solely because zero security rules tests exist.
* **Exact Files:** *New:* `tests/security-rules/firestore.rules.test.ts`, *New:* `tests/security-rules/storage.rules.test.ts`, `package.json`, `scripts/run-all-tests.ps1`
* **Dependencies:** `TASK-001`, `TASK-002`, `TASK-003`
* **Implementation Steps:** Configure `@firebase/rules-unit-testing` against Firebase local emulators (`firebase.json`), cover positive & negative matrices per collection, and hook into CI/PowerShell runner.
* **Expected Outcome:** Automated regression shield guaranteeing cross-tenant isolation and rule alignment.
* **Test Cases:** Minimum 20 rules assertions covering owner allow, stranger deny, active scoped caregiver allow, revoked caregiver deny, `role: 'ADMIN'` deny, storage path allow/deny.
* **Acceptance Criteria:** 100% pass rate under `firebase emulators:exec`.
* **Definition of Done:** Tests executable locally in CI script cleanly.

#### `TASK-028` — Implement Next.js API Route Handler Integration Test Suite
* **Scope Tier:** Required for MVP | **Priority:** HIGH | **Est. Effort:** ~4–5 hrs *(approx.)*
* **Linked Findings:** `REQ-MOD-M-TEST`, `DEF-04`, `DEF-05`, `DEF-08`
* **Description:** Write integration tests invoking Next.js Route Handlers (`extract/lab-report`, `recognize/medication`, `ai/report-assistant`, `privacy/account`, `caregivers/respond`, `caregivers/revoke`, `health`) directly with mocked Firebase Admin & `fetch` stubs.
* **Why Needed:** Zero tests currently execute Next.js API route files, allowing unauthenticated routes (`DEF-04`) and HTTP 202 auth-error swallowing (`DEF-05`) to pass undetected.
* **Exact Files:** *New:* `tests/api/routes.test.ts`, `package.json`
* **Dependencies:** `TASK-004`, `TASK-005`, `TASK-007`, `TASK-021`
* **Implementation Steps:** Mock `adminAuth`/`adminDb`/`adminStorage` cleanly, assert `401`/`403`/`413`/`429` error responses, validate multipart serialization toward FastAPI, and test chunked batch account deletion (`>500` mock records).
* **Expected Outcome:** Fast headless API contract & auth verification without requiring external GCP calls.
* **Test Cases:** Auth missing (`401`), wrong caregiver scope (`403`), invalid file MIME/size (`400`/`413`), malformed JSON, happy paths (`200`).
* **Acceptance Criteria:** All 7 API route modules covered with positive and negative security cases cleanly passing in Jest.
* **Definition of Done:** `npx jest` passes all new `tests/api/*` cases.

#### `TASK-029` — Create Ground-Truth Dataset & AI/OCR Precision/Recall Benchmark Suite (§7.8)
* **Scope Tier:** Required for Full Project Scope | **Priority:** MEDIUM | **Est. Effort:** ~6 hrs *(approx.)*
* **Linked Findings:** `REQ-MOD-M-EVAL`, `MF-09`, §7.8, §12.4
* **Description:** Assemble a synthetic/anonymized evaluation fixture set (sample Egyptian lab PDFs—both native text and scanned image PDFs—inequality reference bounds, Arabic/English labels, medication packaging images) and write an evaluation runner reporting field-level precision, recall, unit normalization accuracy, matching top-k accuracy, and LLM numeric-fidelity score.
* **Why Needed:** Proposal §7.8 & §12.4 explicitly require documented evaluation metrics rather than unmeasured OCR/AI claims.
* **Exact Files:** *New:* `tests/fixtures/ai_eval/`, *New:* `scripts/evaluate-ai-pipeline.mjs` (or Python evaluator in `ai_service/tests/`), *New:* `docs/AI_EVALUATION_REPORT.md`
* **Dependencies:** `TASK-018`, `TASK-019`, `TASK-021`, `TASK-025`
* **Implementation Steps:** Generate ≥15 synthetic lab reports & ≥15 package inputs (including ambiguous & adversarial cases), run extraction/matching evaluators, compute precision/recall/latency, and assert minimum acceptance thresholds in tests.
* **Expected Outcome:** Reproducible quantitative quality benchmark ready for defense/academic report §12.
* **Test Cases:** Assert precision >= 0.90 & zero silent unit/numeric distortion on golden corpus.
* **Acceptance Criteria:** Reproducible script writes reproducible metrics table.
* **Definition of Done:** Evaluation run passes cleanly and outputs report.

#### `TASK-030` — Add Playwright End-to-End Browser Suite & `/api/health` Readiness Checks
* **Scope Tier:** Required for Full Project Scope | **Priority:** MEDIUM | **Est. Effort:** ~6–8 hrs *(approx.)*
* **Linked Findings:** `REQ-MOD-M-TEST`, `REQ-INFRA-BUILD`
* **Description:** Configure Playwright running core user journeys against the built app (login/demo flow, add medication + schedule, log taken/skipped dose, confirm lab upload, view trends, invite/revoke caregiver, export privacy JSON) and upgrade `/api/health` to inspect Firebase Admin/AI microservice readiness (`?deep=1`).
* **Why Needed:** No browser E2E checks verify actual React rendering, client state transitions, or Next.js routing end-to-end.
* **Exact Files:** *New:* `tests/e2e/smoke.spec.ts`, *New:* `playwright.config.ts`, [src/app/api/health/route.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/app/api/health/route.ts)
* **Dependencies:** `TASK-006`, `TASK-011`, `TASK-012`, `TASK-020`
* **Implementation Steps:** Configure headless Chromium Playwright script running against built Next.js (`npm run start`), assert zero `console.error`s and full happy-path demo/emulator journeys.
* **Expected Outcome:** Automated verification proving UI routes render and persist correctly after every release.
* **Test Cases:** Patient onboarding -> add med -> take dose -> upload report -> check trend -> caregiver view -> switch `ar` RTL.
* **Acceptance Criteria:** All E2E specs pass reliably on built `.next` bundle.
* **Definition of Done:** `npx playwright test` clean exit `0`.

#### `TASK-031` — WCAG Accessibility Audit, Arabic Dynamic Findings & Docker Runtime Check
* **Scope Tier:** Required for Full Project Scope | **Priority:** MEDIUM | **Est. Effort:** ~4–5 hrs *(approx.)*
* **Linked Findings:** `REQ-MOD-K-UX`, `REQ-MOD-J-LLM`
* **Description:** Audit keyboard focus/modal trap (`modal.tsx`), ARIA labels across icon buttons/charts, translate dynamic AI explanation strings (`report-assistant.ts`) to support Arabic natively, and verify `docker-compose up --build` inter-container communication (`web` <-> `ai-service`).
* **Why Needed:** Ensures RTL/Arabic parity extends into dynamic summaries and multi-container Docker deployment works cleanly outside local dev.
* **Exact Files:** [src/lib/ai/report-assistant.ts](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/lib/ai/report-assistant.ts), `src/components/ui/*`, [docker-compose.yml](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/docker-compose.yml)
* **Dependencies:** `TASK-006`, `TASK-009`, `TASK-022`
* **Implementation Steps:** Add Arabic deterministic summary templates in `report-assistant.ts`, verify `modal.tsx` Escape/focus return, and smoke-test Docker Compose build + `/api/health?deep=1`.
* **Expected Outcome:** Consistent EN/AR experience across charts/summaries and verified Docker deployment.
* **Test Cases:** Playwright AXE accessibility scan + Arabic language toggle on AI assistant + Docker `/api/health` verification.
* **Acceptance Criteria:** Zero critical AXE violations; Docker Compose containers report healthy & connected.
* **Definition of Done:** Automated A11y scan & Docker smoke check recorded cleanly.

#### `TASK-032` — Academic Demo Seed Workflow, Runbook & Appendix C Provenance Documentation
* **Scope Tier:** Required for Full Project Scope | **Priority:** LOW | **Est. Effort:** ~3 hrs *(approx.)*
* **Linked Findings:** Proposal §16 & Appendix C
* **Description:** Create a deterministic diabetes follow-up demo seed scenario (matching §16: `Metformin` + `Glimepiride` + historical `HbA1c` / `Fasting Glucose` reports + consented caregiver + clear provenance disclaimer citing Appendix C data limitations) for defense demonstrations.
* **Why Needed:** Provides evaluators a repeatable 5-minute demonstration covering all core workflows cleanly without improvising test data.
* **Exact Files:** *New:* `scripts/seed-demo-scenario.mjs`, *New:* `docs/DEMO_RUNBOOK.md`
* **Dependencies:** `TASK-023`, `TASK-027`, `TASK-030`
* **Implementation Steps:** Document exact synthetic persona credentials (local demo/emulator only), sample scanned/PDF fixture files, and step-by-step verification script.
* **Expected Outcome:** Repeatable presentation flow matching §16 end-to-end.
* **Test Cases:** Dry-run full 5-minute demo script against seeded emulator environment cleanly.
* **Acceptance Criteria:** Every MVP screen transitions smoothly without console errors or placeholder gaps.
* **Definition of Done:** Verified dry run documented cleanly.

#### `TASK-033` — External Approved Medicine Price & Drug-Interaction Feed Synchronization
* **Scope Tier:** Optional / Future Work | **Priority:** LOW | **Est. Effort:** ~12+ hrs *(approx., external legal/API dependency)*
* **Linked Findings:** `FR-12`, §4.2, Appendix C
* **Description:** Connect approved/licensed Egyptian pharmacy pricing and clinical interaction datasets via scheduled admin ingestion pipelines with source attribution and staleness alerts.
* **Why Needed:** Proposal §4.2 and Appendix C explicitly defer live external pharmacy integrations pending legal data licensing; current static/seeded prices suffice for MVP/academic defense when labeled with provenance & timestamps.
* **Exact Files:** *New:* `src/app/api/admin/sync-prices/route.ts`
* **Dependencies:** `TASK-023`, `TASK-024`, external legal data-source sign-off
* **Implementation Steps:** Design provider adapter interface, parse licensed source feeds, preserve `source` + `observedAt` per `MedicinePrice`, and flag records >120 days stale cleanly.
* **Expected Outcome:** Up-to-date market pricing synced cleanly into `medicinePrices`.
* **Test Cases:** Adapter unit tests validating stale date detection & source metadata preservation.
* **Acceptance Criteria:** Every ingested price displays verified provenance & date.
* **Definition of Done:** Adapter verified cleanly behind Admin governance.

---

## 14. Dependency and Execution Order

### 14.1 Critical Sequential Path
```
[Phase 0 Security & Build Foundation]
  TASK-001 (Rules ID alignment) ----\
  TASK-002 (Lock user role rules) ---+--> TASK-007 (Server Caregiver Accept/Revoke) --> TASK-027 (Firebase Rules Tests)
  TASK-004 (API Auth & Rate Limit) --+--> TASK-003 (Storage Lab Path & Proxy URL)  --> TASK-017 (Confirm Dedup & Confidence)
                                     +--> TASK-005 (Privacy Delete Storage & Batch)
                                     +--> TASK-018 (Scanned PDF OCR Rasterizer)  --\
                                     +--> TASK-021 (FastAPI Med Contract & OCR)  ---+--> TASK-029 (AI Benchmark Suite)
                                     +--> TASK-025 (LLM Grounding & Validator)   --/
  TASK-006 (Fix next/font build & envs) --> TASK-030 (Playwright E2E on Built App)
  TASK-014 (Schedule slot & index fix) ---> TASK-015 (Web Push SW/VAPID) --> TASK-016 (Server Reminder Cron)
  TASK-023 (Firestore Catalog/Prices)  ---> TASK-024 (Admin UI & RBAC)
```

### 14.2 Parallelizable Work Tracks (Once `TASK-001`..`TASK-006` Complete)
* **Track A — Core Rules, Privacy & Auth Lifecycle:** `TASK-007`, `TASK-008`, `TASK-010`, `TASK-027`, `TASK-028`
* **Track B — Medications, Adherence & Push Notifications:** `TASK-011`, `TASK-012`, `TASK-014`, `TASK-015`, `TASK-016`
* **Track C — Lab Ingestion, OCR & AI Safety:** `TASK-017`, `TASK-018`, `TASK-019`, `TASK-020`, `TASK-021`, `TASK-022`, `TASK-025`, `TASK-029`
* **Track D — Data Governance, Catalog, UI Polish & Demo:** `TASK-009`, `TASK-023`, `TASK-024`, `TASK-026`, `TASK-030`, `TASK-031`, `TASK-032`

---

## 15. Final Acceptance Checklist

### Security & Access Isolation Gate
- [ ] `TASK-001`, `TASK-002`, `TASK-003` merged and **20+ emulator rules tests (`TASK-027`) pass 100%** (patient isolation, scoped caregiver allow/deny, `role: 'ADMIN'` self-escalation blocked, Storage lab path allow/deny verified).
- [ ] All non-health API routes verify Firebase ID tokens, authorize patient/caregiver tenant access, and enforce rate limits + upload limits (`TASK-004`, `TASK-028`).
- [ ] `DELETE /api/privacy/account` fails closed (`401`) on bad tokens, chunks >500-op deletions, and removes Storage objects under `users/{uid}/` (`TASK-005`).
- [ ] Service Worker stores zero authenticated HTML/PHI responses and purges caches cleanly on sign-out (`TASK-008`).

### Core Patient & Caregiver Workflows Gate
- [ ] `npm run build`, `npm run typecheck`, `npm run lint`, `npm test`, `npx jest`, and `pytest` all exit **`0`** cleanly (`TASK-006`, `TASK-030`).
- [ ] Medications paused/archived deactivate linked live Firestore schedules (`TASK-012`), frequency labels render accurately (`INTERVAL_DAYS`/`AS_NEEDED`), and `DoseLog.isUserReported: true` + FR-06 / non-doubling warnings appear on UI (`TASK-011`).
- [ ] Caregiver invitations accept/revoke through server transactions with bilateral audit logs and `revokedAt` consent history (`TASK-007`).
- [ ] Headless server reminder scheduler & VAPID Web Push notify patients and escalate overdue unconfirmed slots with zero open browser tabs (`TASK-014`, `TASK-015`, `TASK-016`).

### Laboratory, Recognition, Catalog & AI Quality Gate
- [ ] Lab uploads persist original PDFs/images to Cloud Storage, handle scanned PDFs cleanly (`TASK-018`), deduplicate re-confirmed rows, persist `confidence` (`TASK-017`), parse `<`/`>` ranges (`TASK-019`), and never print `"undefined"` (`TASK-020`).
- [ ] `/api/recognize/medication` communicates cleanly with FastAPI over multipart, extracts real image text cleanly (`TASK-021`), and supports Arabic+English (`TASK-022`).
- [ ] `medicationCatalog`, `medicinePrices`, and `interactionReferences` read from Firestore with `releaseType` checking and Admin management (`TASK-023`, `TASK-024`).
- [ ] AI Report Assistant fetches server-verified confirmed labs, enforces numeric fidelity & disclaimer guards (`TASK-025`), and achieves target metrics on the synthetic AI benchmark suite (`TASK-029`).

---

## 16. Remaining Risks and Open Questions

1. **Authoritative Medical & Pricing Data Sourcing (§4.2, Appendix C):** Code currently holds 18 sample drugs, 11 EGP prices, and 7 interaction pairs. The team/faculty must decide whether seeded synthetic/curated reference data suffices for academic defense (clearly badged as sample data) or whether a licensed Egyptian pharmaceutical source must be acquired prior to submission.
2. **Production Host for Scheduled Cron Worker (`TASK-016`):** Hosting the Next.js app on serverless infrastructure (Vercel / Cloud Run) requires selecting an external trigger (Cloud Scheduler, Vercel Cron, or dedicated worker container) with `CRON_SECRET`/OIDC credentials to execute `/api/jobs/reminders` every 1–5 minutes.
3. **Cloud Credentials & Live External Testing:** Live Firebase project deployment (`Auth`, `Firestore`, `Cloud Storage`), live `GEMINI_API_KEY` quota/billing, VAPID keys (`web-push`), and browser hardware camera barcode scanning remain **Not Verified** locally until team credentials and target browsers are exercised.
4. **TLS Certificate Proxy Environment (`DEF-16`):** `UNABLE_TO_VERIFY_LEAF_SIGNATURE` occurred fetching Google Fonts during `npm run build`; adopting `next/font/local` (`TASK-006`) eliminates build-time font network dependency, though `npm`/`pip`/Firebase installs behind TLS-inspecting proxies should still be documented cleanly for CI runners.
5. **Institutional Ethics / Real Patient Data Governance:** Real patient laboratory/medication uploads require institutional ethics sign-off and formal privacy counsel before onboarding non-synthetic subjects; current MVP/academic testing should remain strictly limited to synthetic or explicitly consented pilot records per report header guidelines.

---

## 17. Final Verdict

### 1. Is the project complete?
**No.** With **46.1% overall weighted completion** (**56.5% Core MVP completion**) and only **4 of 28** audited requirements fully **Implemented** (**13 Partially Implemented**, **7 Not Implemented**, **4 Broken**), the codebase is an incomplete prototype rather than a finished platform. It looks nearly complete in offline/local **Demo Mode** UI walkthroughs (**74.2% frontend**), yet foundational live cloud rules (`DEF-01`..`DEF-03`, `DEF-06`), API security (`DEF-04`, `DEF-05`), FastAPI integration (`DEF-08`), scanned PDF OCR (`DEF-10`), background push scheduling (`DEF-09`), and production Next.js compilation (`DEF-16`) contain confirmed blockers.

### 2. Is it ready for demonstration?
* **Controlled Local UI Demo (`Demo Mode` / `localhost` dev server):** **Marginally Ready** for a scripted UI showcase (caregiver switching, medication CRUD, deterministic lab trend charts, cost comparison, and text-layer lab draft edits function locally in `npm run dev`), **provided** evaluators are explicitly informed that persistence, caregiver rules, server reminders, and external LLM calls are simulated.
* **Live Cloud / Unscripted Production Demo:** **Not Ready.** Live Firebase caregiver views fail (`DEF-01`), live lab storage uploads drop files silently (`DEF-03`), scanned PDFs fail silently (`DEF-10`), and `npm run build` exits with code `1` (`DEF-16`).

### 3. Is it ready for academic submission?
**Not yet.** While the UI design, bilingual RTL UX, pure TypeScript calculators (`timezone.ts`, `analytics.ts`), and 54 unit/mock tests demonstrate strong engineering effort, submitting now exposes **3 Critical security/correctness defects** (`DEF-01`..`DEF-03`), **7 High-severity defects** (`DEF-04`..`DEF-10`), zero security-rules tests, zero AI precision/recall benchmarks (§7.8), and an uncompilable Next.js production build (`DEF-16`).

### 4. What prevents it from being considered complete?
1. **Live Authorization & Storage Failures (`DEF-01`, `DEF-02`, `DEF-03`, `DEF-06`):** Caregiver rule key mismatch, user role self-escalation to `'ADMIN'`, broken Storage upload path, and client-rejected audit log writes.
2. **Insecure / Broken Backend Routes & Account Wipe (`DEF-04`, `DEF-05`, `DEF-08`):** Unauthenticated Next.js AI/OCR routes, `DELETE /api/privacy/account` masking invalid tokens as `202` and skipping Storage wipe, and Next.js <-> FastAPI multipart contract failure.
3. **Missing Core Workflows (`DEF-09`, `DEF-10`, `FR-06`):** No server reminder/escalation push worker, no scanned-PDF OCR rasterization, and unused `DoseLog.isUserReported` framing.
4. **Failing Build & Missing QA Verification (`DEF-16`, §7.8, §12):** Failing `npm run build` on Google Fonts TLS and zero automated Firebase Rules, Next.js API, Playwright E2E, or AI benchmark evaluation tests.

### 5. Exact Remaining Steps
1. **Immediate MVP Gate (`18` MVP tasks across Phases 0–7):** Resolve `TASK-001`..`TASK-008`, `TASK-010`..`TASK-012`, `TASK-014`, `TASK-017`, `TASK-018`, `TASK-020`, `TASK-021`, `TASK-027`, and `TASK-028` so live Firebase rules, storage, API auth, scanned PDFs, FastAPI recognition, `npm run build`, and rules/API test suites pass end-to-end.
2. **Full Scope Completion (`13` Full-Scope tasks):** Complete Web Push/cron workers (`TASK-015`, `TASK-016`), governed Firestore drug/price/interaction data & Admin role (`TASK-023`, `TASK-024`), bilingual OCR & parser parity (`TASK-019`, `TASK-022`), LLM numeric verification (`TASK-025`), pagination/TTL (`TASK-026`), AI benchmarks (`TASK-029`), Playwright E2E + WCAG/Docker (`TASK-030`, `TASK-031`), and demo runbook (`TASK-032`).
3. **Verify Live Runtime & Re-Audit:** Run full automated suites + Firebase Emulator rules tests + `npm run build` + demo dry-run, updating status from **Not Verified** to live-tested before academic defense.
