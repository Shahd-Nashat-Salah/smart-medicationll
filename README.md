# Smart Medication Adherence & Health Tracking Platform

An enterprise-grade, bilingual (English and Arabic with native RTL) clinical adherence and health tracking web platform. Built with Next.js 14 App Router, Firebase, and a companion Python FastAPI microservice for document intelligence and biomarker extraction.

---

## Key Capabilities

- **Medication Management & Safety:**
  - Active prescription registry with dosage forms, strength, and schedule definitions.
  - Real-time duplicate active ingredient detection and drug-drug interaction alerts.
  - Formulation-aware price comparison (distinguishing extended-release vs. immediate-release).

- **Adherence & Scheduling:**
  - Timezone-accurate daily dose slot generation and adherence metric calculations.
  - Adherence history logging (confirmed, skipped, missed doses) with audit trails.
  - Service worker background notifications and quiet hours support.

- **Laboratory Document Ingestion & Biomarker Analytics:**
  - Automated extraction of panels from clinical lab reports (PDF and images).
  - Human-in-the-loop review workflow for extracted values, units, and reference ranges.
  - Longitudinal trend charting with unit normalization and conflicting measurement flags.

- **Grounded Clinical Report Assistant:**
  - Explanation assistant grounded strictly in verified laboratory values.
  - Hallucination guardrail validating AI outputs against source observations.

- **Caregiver Collaboration & Privacy:**
  - Consent-scoped caregiver permissions (`VIEW_SCHEDULE`, `VIEW_DOSE_LOGS`, `VIEW_LAB_RESULTS`).
  - Read-only caregiver views and audit logging for sensitive data access.
  - GDPR/HIPAA-aligned privacy controls: complete data export and cascading account erasure.

---

## Technical Stack

| Component | Technology |
| :--- | :--- |
| **Frontend Framework** | Next.js 14.2.15 (App Router, TypeScript) |
| **Styling & Icons** | Tailwind CSS 3.4, Lucide React, IBM Plex Sans Arabic |
| **Data Visualization** | Recharts 2.12 |
| **Persistence & Auth** | Google Cloud Firestore, Firebase Authentication, Firebase Storage |
| **Microservice** | Python 3.11+ FastAPI, pypdfium2, PIL, Pydantic |
| **Testing** | Jest, ts-jest, Playwright, Pytest, Firebase Emulators |

---

## Repository Structure

```text
├── src/
│   ├── app/                      # Next.js App Router pages and API route handlers
│   │   ├── (auth)/               # Login, registration, password recovery
│   │   ├── (dashboard)/          # Dashboard, medications, lab reports, settings, admin
│   │   └── api/                  # Protected server-side route handlers & cron endpoints
│   ├── components/               # UI components, layout shells, modals, alerts
│   ├── features/                 # Modular feature actions (medications, laboratory, caregivers)
│   ├── lib/                      # Domain logic (catalog, timezone, safety, validation, i18n)
│   └── types/                    # Shared TypeScript interfaces and Firebase definitions
├── ai_service/                   # Python FastAPI microservice for document OCR & parsing
│   ├── app/                      # Microservice routes and laboratory parsers
│   └── tests/                    # Pytest test suite
├── firebase/                     # Firestore and Storage security rules and index definitions
├── docs/                         # Technical audit, runbook, and design specifications
├── tests/                        # Comprehensive unit, API, rules, and E2E benchmark suites
└── scripts/                      # Cross-platform test runners
```

---

## Getting Started

### Prerequisites

- **Node.js**: v20 or later (`npm` v10+)
- **Python**: v3.11 or later (with `venv`)
- **Java**: JRE 11+ (optional, required only for local Firebase Emulators)

### 1. Clone & Install Dependencies

```bash
git clone https://github.com/JanaMoftah/smart-medication-adherence.git
cd smart-medication-adherence

# Install frontend dependencies
npm install

# Setup Python microservice
cd ai_service
python -m venv .venv
# Windows:
.\.venv\Scripts\activate
# macOS/Linux:
# source .venv/bin/activate
pip install -r requirements.txt
cd ..
```

### 2. Environment Configuration

Copy `.env.example` to `.env.local`:

```bash
cp .env.example .env.local
```

Configure your Firebase client credentials, Admin SDK private key, and internal service secret.
*(Note: Never commit `.env.local` to version control.)*

### 3. Running the Development Servers

Run both services in separate terminals:

**Next.js Web App (Terminal 1):**
```bash
npm run dev
# Accessible at http://localhost:3000
```

**FastAPI AI Microservice (Terminal 2):**
```bash
cd ai_service
# Activate venv, then:
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
# Interactive API docs at http://127.0.0.1:8000/docs
```

---

## Verification & Testing Suite

Execute the automated test suites using the provided runners:

```bash
# Run all platform tests (PowerShell):
.\scripts\run-all-tests.ps1

# Or run individual suites:
npm run typecheck         # TypeScript verification
npm run lint              # ESLint check
npm test                  # Standalone platform unit tests
npm run test:jest         # Jest API route & unit tests
npm run test:benchmark    # AI extraction & hallucination gate benchmark
npm run build             # Next.js production build verification

# Python microservice tests:
cd ai_service && pytest tests -v
```

---

## Security & Privacy Notice

- Sensitive operations enforce server-side role-based access control and session verification.
- Security rules restrict Firestore documents and Storage objects strictly to resource owners and authorized caregivers.
- This platform is an assistive health tracking tool and does not substitute for professional medical advice, clinical diagnosis, or prescribed treatment plans.
