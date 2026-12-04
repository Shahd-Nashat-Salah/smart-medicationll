# Quality Assurance & Testing Strategy Specification: Smart Medication Adherence Platform

**Document Version:** 1.0.0  
**Testing Philosophy:** Multi-Tiered Verification, Automated Regression Gates, and Zero-Real-PHI Data Policy

---

## 1. Testing Pyramid & Verification Tiers

```mermaid
flowchart TD
    E2E["End-to-End Tests (Playwright / Cypress)<br/>Complete user journeys: Register -> Log Dose -> Upload Lab -> Verify -> Caregiver"]
    INT["Integration Tests (Jest / Firebase Emulators)<br/>Server Actions, Firestore Security Rules, Storage Rules, AI API"]
    COMP["Component Tests (React Testing Library)<br/>Dose cards, schedule wizards, split-pane lab review, accessible forms"]
    UNIT["Unit Tests (Jest / Vitest / Pytest)<br/>Schedule calculation, adherence rate math, Zod schemas, OCR regex parsers"]

    UNIT --> COMP
    COMP --> INT
    INT --> E2E
```

---

## 2. Test Suites & Focus Areas

### 2.1 Unit Testing
* **Target Files:** `src/lib/dates/*`, `src/lib/validation/*`, `src/features/schedules/calculator.ts`, `ai_service/app/parsers/*`.
* **High-Priority Test Cases:**
  1. *Schedule Slot Expander:* Generates exact slots across Daily, Specific Days (e.g. Mon/Wed/Fri), and Interval days (every 3 days).
  2. *Adherence Percentage Math:* Computes correct rolling 7-day adherence rate, factoring in skipped vs taken doses without division by zero when 0 doses scheduled.
  3. *Biomarker Tokenizer:* Correctly extracts test names, numbers, units, and ranges from raw test string candidates.
  4. *Out-of-Range Classifier:* Identifies whether a measured number is out of bounds against reference intervals, including boundary edge cases ($value == referenceLow$ or $referenceHigh$).

### 2.2 Component & Accessibility Testing
* **Target Files:** `src/components/dashboard/*`, `src/components/medications/*`, `src/components/laboratory/*`.
* **Requirements:**
  1. Accessibility testing via `jest-axe` to assert zero WCAG 2.1 AA violations.
  2. Keyboard accessibility: Tab indexing through the dose logging cards and quick-action buttons.
  3. ARIA live region assertion: Verifies screen readers receive `"Dose recorded as taken"` upon user action.

### 2.3 Firebase Security Rules Testing (`@firebase/rules-unit-testing`)
* **Target Files:** `tests/rules/firestore.test.ts`, `tests/rules/storage.test.ts`.
* **Mandatory Assertions:**
  1. *Owner Isolation:* User A can read/write `users/userA/medications/med1`.
  2. *Cross-Tenant Denial:* User B is rejected with `PERMISSION_DENIED` attempting to read `users/userA/medications/med1`.
  3. *Unauthenticated Denial:* Unauthenticated requests to any path under `/users` are rejected.
  4. *Caregiver Scoping:*
     * Caregiver with `VIEW_SCHEDULE` can read `users/userA/medications` and `users/userA/schedules`.
     * Caregiver without `VIEW_LAB_RESULTS` is denied access to `users/userA/labResults`.
     * Caregiver is denied write/mutation access to all patient collections.

### 2.4 AI Document Extraction Verification
* **Synthetic Test Fixtures:**
  * `fixtures/synthetic_quest_cbc.pdf`: Synthetic CBC report with 8 standard biomarkers.
  * `fixtures/synthetic_cmp.pdf`: Synthetic Comprehensive Metabolic Panel.
  * `fixtures/blurry_scan.png`: Simulated degraded image to test low-confidence warning triggers.
* **Assertions:**
  1. Emits extraction confidence score between $0.0$ and $1.0$.
  2. Emits explicit warnings when reference ranges cannot be verified.
  3. Never commits extracted results directly to `labResults` without passing through the review interface.

---

## 3. Test Execution Commands

```powershell
# Run Frontend & Business Logic Unit Tests
npm test

# Run Unit Tests with Coverage
npm test -- --coverage

# Run TypeScript Typecheck
npx tsc --noEmit

# Run ESLint Analysis
npm run lint

# Run Python AI Microservice Tests (in ai_service directory)
cd ai_service
pytest tests/ -v
```
