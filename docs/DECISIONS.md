# Architecture Decision Records (ADRs): Smart Medication Adherence Platform

**Document Version:** 1.0.0  
**Classification:** Authoritative Technical Decision Log

---

## ADR-001: Next.js App Router, React Server Components & Server Actions

* **Context:** The application requires high performance, rapid initial page loads on mobile networks, search-engine indexing for public educational resources, and secure server-side execution of database mutations.
* **Decision:** We adopt Next.js 14+ App Router with TypeScript. We leverage React Server Components (RSC) for initial layout and data hydration, combined with Server Actions for mutating business logic.
* **Consequences:**
  * Eliminates the need for a separate Node.js Express backend server, reducing infrastructure cost and operational overhead.
  * Server Actions encapsulate authentication token validation and Zod schema parsing before interacting with the Firebase Admin SDK.

---

## ADR-002: Tenant-Namespaced Firestore Subcollections

* **Context:** Healthcare platforms require strict tenant data isolation. We need to prevent cross-user data leakage and maintain simple, auditable Firebase Security Rules.
* **Decision:** All private health records (`medications`, `schedules`, `doseLogs`, `labReports`, `labResults`, `notificationPreferences`) are stored as subcollections under `/users/{uid}/`.
* **Consequences:**
  * Path-based declarative security rules (`match /users/{userId}/** { allow ...: if request.auth.uid == userId; }`) guarantee that an authenticated user can never query or mutate another patient's data.
  * Caregiver relationships and pending invitations are stored in root collections (`caregiverRelationships`, `caregiverInvitations`) to allow indexed cross-user lookups.

---

## ADR-003: Stateless AI Extraction Microservice with In-Memory Parser Fallback

* **Context:** Extracting tabular clinical data from diagnostic lab PDFs and scanned images requires PDF parsing and OCR libraries (Tesseract / EasyOCR), typically best handled in Python. However, local developers and CI/CD environments must not be blocked if Python or OCR binaries are absent.
* **Decision:** We architect a hybrid pipeline:
  1. Primary: A standalone Python 3.13 FastAPI microservice (`ai_service/`) providing OCR and NLP biomarker extraction.
  2. Fallback: A built-in Next.js server-side fallback parser (`src/lib/ai/fallback-extractor.ts`) capable of extracting vector PDF text streams natively.
* **Consequences:**
  * The AI service remains completely stateless (ADR-003) and never connects directly to Firestore or Cloud Storage credentials.
  * Local development and automated tests run seamlessly with or without the Python microservice running.

---

## ADR-004: Direct Cloud Storage Resumable Uploads via Security Rules

* **Context:** Laboratory PDF reports can be up to $10\text{MB}$. Routing large file uploads through Next.js serverless functions would cause excessive bandwidth consumption and exceed serverless payload limits.
* **Decision:** Web clients upload files directly to Cloud Storage for Firebase using the client SDK (`uploadBytesResumable`).
* **Consequences:**
  * Storage Security Rules enforce authorization (`request.auth.uid == userId`), MIME type checks (`application/pdf`, `image/png`, `image/jpeg`), and maximum file size ($10\text{MB}$).
  * Once the upload completes, the client sends only the file metadata (`storagePath`) to the Next.js Server Action to initiate processing.

---

## ADR-005: Mandatory Human-in-the-Loop Verification for All Extracted Laboratory Data

* **Context:** OCR and language model parsers can hallucinate, misinterpret faded laboratory digits (e.g., mistaking `6.1` for `8.1`), or misalign tabular columns. Committing unverified AI extractions directly to a patient's permanent clinical chart violates medical software safety standards.
* **Decision:** All AI extraction outputs are initially written to `users/{uid}/labReports/{reportId}` with status `PENDING_REVIEW`. They are **never** committed to `labResults` until the user reviews, edits, and explicitly clicks **"Confirm & Save Results"**.
* **Consequences:**
  * Longitudinal trend charts query only confirmed records from `labResults`.
  * Protects patients from erroneous adherence or clinical assumptions based on optical recognition artifacts.

---

## ADR-006: Granular Cryptographic Caregiver Authorization with 72-Hour Expiration

* **Context:** Patients must be able to share adherence progress with family members or nurses without exposing their entire health profile or granting write permissions.
* **Decision:** We implement Role-Based Access Control (RBAC) with granular permission scopes (`VIEW_SCHEDULE`, `VIEW_DOSE_LOGS`, `VIEW_LAB_RESULTS`). Invitations use high-entropy cryptographic tokens valid for 72 hours.
* **Consequences:**
  * Caregiver access is strictly read-only.
  * Patients can revoke caregiver authorization at any moment, taking effect immediately at the Firestore Security Rules layer.

---

## ADR-007: Slot-Hashed Idempotency Keys for Dose Logging and Notifications

* **Context:** Flaky mobile network connections often lead to rapid double-clicking of "Take Dose" buttons. In addition, scheduled reminder jobs can evaluate overlapping time windows.
* **Decision:** Every dose log and reminder dispatch generates an idempotency key derived from: `hash(userId + medicationId + scheduledDate + doseTime)`.
* **Consequences:**
  * Repeated clicks or retried background jobs execute idempotent upserts, preventing duplicate records or multiple notification spam.

---

## ADR-008: WCAG 2.1 Level AA Compliant Design System & System Typography

* **Context:** Target users include elderly patients, individuals with motor tremors, and people reviewing schedules on mobile phones in direct sunlight.
* **Decision:** We build a dedicated, calm healthcare visual system using Tailwind CSS, high-contrast tokens ($\ge 4.5:1$ text contrast), large interaction targets ($\ge 44 \times 44\text{px}$), and native system font fallbacks.
* **Consequences:**
  * Zero font-loading latency (no FOIT/FOUT).
  * High accessibility score out-of-the-box.
