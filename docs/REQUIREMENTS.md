# System Requirements Specification: Smart Medication Adherence Platform

**Document Version:** 1.0.0  
**Specification Level:** Level-4 Traceable System Requirements

---

## 1. Functional Requirements Matrix

### FR-001: User Authentication and Identity Management
* **Description:** The system must provide secure user registration, login, logout, password reset, and session management using Firebase Authentication.
* **Acceptance Criteria:**
  1. Users can register with email and a password conforming to strong complexity rules ($\ge 8$ chars, $\ge 1$ digit, $\ge 1$ uppercase letter).
  2. Users receive an email verification link upon registration.
  3. Authenticated sessions persist securely across browser refreshes via encrypted client tokens and server-validated session cookies.
  4. Users can trigger a password recovery flow that generates a time-limited reset email.
  5. Unauthenticated requests to protected routes (`/dashboard`, `/medications`, `/lab-reports`, etc.) redirect to `/login` with a `returnUrl` parameter.

### FR-002: Medication Management (Catalog & Prescriptions)
* **Description:** The system must allow users to manage their individual medication records with structured dosage instructions.
* **Acceptance Criteria:**
  1. User can create, view, edit, and archive medications.
  2. Required fields: `name` (string), `form` (e.g., tablet, capsule, liquid, injection, inhaler), `strength` (e.g., 500mg, 10ml).
  3. Optional fields: `instructions` (e.g., "take with food"), `startDate`, `endDate`, `prescribingDoctor`, `rxNumber`, `notes`, `colorTag`.
  4. Archiving or discontinuing a medication retains historical records and dose logs intact.
  5. Deletion requires explicit user confirmation with a warning dialog.

### FR-003: Medication Scheduling Engine
* **Description:** The system must support recurring and flexible medication dosing schedules.
* **Acceptance Criteria:**
  1. Supports cadence types: `DAILY`, `SPECIFIC_DAYS` (e.g., Mon, Wed, Fri), `INTERVAL_DAYS` (e.g., every 3 days), and `AS_NEEDED` (PRN).
  2. Allows multiple dose times per day (e.g., `08:00`, `14:00`, `20:00`) with localized timezone tracking.
  3. Computes scheduled dose slots deterministically for any arbitrary date window.
  4. Modifying a schedule takes effect from the modification timestamp forward without corrupting prior historical slots.

### FR-004: Adherence Dose Logging
* **Description:** The system must record whether scheduled doses were taken, skipped, or missed, with contextual audit notes.
* **Acceptance Criteria:**
  1. Users can record dose status: `TAKEN`, `SKIPPED`, or `MISSED`.
  2. Recording `TAKEN` records the timestamp when logged, with an option to specify an earlier actual time taken.
  3. Recording `SKIPPED` allows selecting an optional reason code (e.g., "side effects", "fasting for test", "out of stock", "forgot").
  4. Once logged, dose logs cannot be erased by accidental clicks; they can be updated with an audit trail note.
  5. The platform calculates a rolling 7-day and 30-day adherence percentage:
     $$\text{Adherence Rate} = \frac{N_{\text{TAKEN}}}{N_{\text{SCHEDULED}} - N_{\text{SKIPPED\_EXCUSED}}} \times 100\%$$

### FR-005: Medication Reminders & Notifications
* **Description:** The system must deliver timely notifications to alert users of upcoming or due medication doses.
* **Acceptance Criteria:**
  1. In-app banner and auditory/visual alerts display for active sessions when a dose time is reached.
  2. Web Push Notifications are supported via Service Worker for users who grant browser notification permissions.
  3. Reminder records enforce idempotency keys to prevent duplicate notifications for the same scheduled slot.
  4. Users can configure quiet hours and reminder lead times (e.g., at time of dose, 10 minutes prior).

### FR-006: Laboratory Report Ingestion
* **Description:** The system must accept laboratory report document uploads in PDF and common image formats.
* **Acceptance Criteria:**
  1. Permitted MIME types: `application/pdf`, `image/jpeg`, `image/png`, `image/webp`.
  2. Maximum upload size: $10\text{MB}$ per file.
  3. Uploaded files are stored in private Cloud Storage with user-namespaced paths: `users/{userId}/labReports/{reportId}/{filename}`.
  4. Validates magic byte signatures on the server to prevent malicious executable uploads disguised as PDFs.
  5. Generates an initial Firestore record with status `UPLOADED` and progress tracking.

### FR-007: AI-Assisted Laboratory Extraction
* **Description:** The system must process uploaded laboratory reports using direct text extraction and OCR to isolate test names, values, units, reference intervals, and collection dates.
* **Acceptance Criteria:**
  1. Extracts text from digital PDFs via vector text layers directly without degradation.
  2. Applies OCR (Tesseract / EasyOCR / PaddleOCR) to scanned documents and images with contrast preprocessing.
  3. Parses common lab panels: Complete Blood Count (CBC), Comprehensive Metabolic Panel (CMP), Lipid Panel, HbA1c, Thyroid Panel (TSH/Free T4), Renal Function (BUN/Creatinine/eGFR).
  4. Normalizes test names to standard LOINC-compatible canonical identifiers.
  5. Generates candidate extraction objects containing raw text, normalized field, parsed numeric value, unit, reference range, and extraction confidence score ($0.0 - 1.0$).
  6. Transition record status to `EXTRACTED` or `EXTRACTION_FAILED` with human-readable error reasons.

### FR-008: Human-in-the-Loop Extraction Verification
* **Description:** The platform must mandate explicit human review and verification of all AI-extracted laboratory candidates before promoting them to verified clinical results.
* **Acceptance Criteria:**
  1. Displays an interactive side-by-side or split-pane review interface showing the original document preview alongside editable extraction candidates.
  2. Highlights low-confidence candidates (confidence $< 0.80$) with visual caution indicators.
  3. Users can edit test name, numeric result, units, reference range, and sample collection date.
  4. Users can reject or delete hallucinated or spurious rows.
  5. Users can manually add missing test rows not detected by the parser.
  6. Submitting verification writes confirmed records to `labResults` collection with status `VERIFIED` and stamps the `verifiedAt` timestamp.

### FR-009: Longitudinal Laboratory Trend Visualization
* **Description:** The system must render interactive charts displaying chronological trajectories of confirmed laboratory biomarkers over time.
* **Acceptance Criteria:**
  1. Visualizes test biomarkers on a Cartesian chart (Recharts) with date on the x-axis and biomarker value on the y-axis.
  2. Displays reference range boundaries (Lower Limit of Normal and Upper Limit of Normal) as shaded bands or reference lines.
  3. Flags out-of-range historical results with distinct visual indicators (amber/red badges).
  4. Enforces unit compatibility: warns the user if historical records contain differing units (e.g., $\text{mg/dL}$ vs $\text{mmol/L}$) and avoids misleading conflation.
  5. Provides empty states when fewer than two verified results exist for a selected biomarker.

### FR-010: Caregiver Access and Granular Authorization
* **Description:** Users must be able to invite caregivers and grant scoped, revocable access to specific health information subsets.
* **Acceptance Criteria:**
  1. User can generate a secure, cryptographic invitation link sent to a caregiver's email with a 72-hour expiration window.
  2. Supported permissions (least-privilege checkboxes):
     * `VIEW_SCHEDULE`: Read-only access to medication list and scheduled times.
     * `VIEW_DOSE_LOGS`: Read-only access to historical dose adherence logs.
     * `VIEW_LAB_RESULTS`: Read-only access to confirmed laboratory results and trends.
  3. Caregivers must authenticate before accepting the invitation.
  4. The patient can modify permissions or immediately revoke caregiver access at any time.
  5. Caregivers have strictly read-only access and cannot alter medications, log doses, or delete records.

---

## 2. Non-Functional Requirements (NFRs)

| ID | Category | Requirement Specification |
| :--- | :--- | :--- |
| **NFR-001** | **Security** | Zero-trust data architecture. Firebase Security Rules must enforce user boundary isolation at the database layer. No unauthenticated reads or cross-tenant document queries. |
| **NFR-002** | **Privacy** | Zero-PII transmission to AI models. Uploaded laboratory documents are de-identified in memory or strictly retained within encrypted tenant storage. |
| **NFR-003** | **Accessibility** | Complete adherence to **WCAG 2.1 Level AA**. Contrast ratio $\ge 4.5:1$ for normal text, $\ge 3:1$ for large text and UI controls. Full keyboard navigation and ARIA attributes for modals, alerts, and tables. |
| **NFR-004** | **Performance** | Page Initial Load (LCP) $< 1.5$ seconds on 4G networks. Client-side state transitions $< 100\text{ms}$. Time-to-interactive $< 2.0$ seconds. |
| **NFR-005** | **Reliability** | System availability $\ge 99.9\%$. Offline caching of today's medication schedule and pending dose logs via Service Worker and Firestore offline persistence. |
| **NFR-006** | **Compatibility** | Fully responsive layout supporting mobile viewports ($360\text{px}$ minimum width), tablet ($768\text{px}$), and desktop ($1024\text{px}+$ across Chrome, Safari, Firefox, and Edge. |
| **NFR-007** | **Data Integrity** | Cascade deletion upon user account deletion: all medications, schedules, dose logs, lab files, and caregiver links must be purged securely within 30 days. |
