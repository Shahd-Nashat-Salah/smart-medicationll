# Project Overview: Smart Medication Adherence Platform

**Document Version:** 1.0.0  
**Status:** Approved Architecture Specification  
**Classification:** Healthcare Technology Platform (Non-Diagnostic)

---

## 1. Product Vision

The **Smart Medication Adherence Platform** is an AI-assisted, privacy-first healthcare web application designed to empower individuals—particularly those managing chronic conditions, multi-drug regimens, or age-related therapies—to take control of their medication routines, monitor clinical biomarker trajectories from laboratory tests, and coordinate care with authorized caregivers.

### Explicit Medical & Regulatory Boundary
> **CRITICAL MEDICAL DISCLAIMER:**  
> The Smart Medication Adherence Platform is an organizational, educational, and personal tracking software platform. It is **not** a medical device (FDA SaMD), **not** an electronic prescription generator, **not** a diagnostic engine, and **not** a replacement for licensed healthcare professionals, pharmacists, or emergency medical services. The platform never recommends dose escalations, never advises taking double doses after a missed dose, and never confirms AI-extracted laboratory readings without explicit human-in-the-loop verification.

---

## 2. Problem Statement

Medication non-adherence is a major global public health challenge. World Health Organization (WHO) studies indicate that nearly **50% of chronic disease patients fail to take medications as prescribed**, leading to preventable disease progression, avoidable hospitalizations, and severe adverse health events.

Contributing barriers include:
1. **Regimen Complexity:** Polypharmacy patients frequently manage 4–10 daily prescriptions with differing cadences (e.g., fasting, with food, every 8 hours, weekly).
2. **Disconnected Clinical Data:** Laboratory reports exist as fragmented physical printouts or PDFs across disparate diagnostic portals, preventing patients from seeing how adherence correlates with biomarker shifts (e.g., HbA1c, lipid panels, liver function).
3. **Caregiver Blindspots:** Family caregivers assisting elderly or dependent relatives lack real-time visibility into whether daily doses were taken or missed without invasive interrogation.
4. **Error-Prone Manual Entry:** Manually transcribing 15+ complex test biomarkers from laboratory sheets leads to transcription fatigue and data abandonment.

---

## 3. Target User Personas

### Persona 1: Eleanor (Chronic Condition Self-Manager)
* **Demographics:** 58 years old, managing Type 2 Diabetes and Hypertension.
* **Medications:** Metformin 500mg BID, Lisinopril 10mg QD, Atorvastatin 20mg QHS.
* **Pain Points:** Forgets evening dose when traveling; struggles to track quarterly HbA1c and creatinine trends across three different lab clinic PDFs.
* **Needs:** Clear visual schedule, one-tap dose logging, easy lab report upload with OCR extraction, and longitudinal trend graphs.

### Persona 2: Arthur & Sarah (Elderly Patient & Adult Daughter Caregiver)
* **Demographics:** Arthur is 78 with mild cognitive slowing; Sarah is 46, working full-time and managing Arthur's care remotely.
* **Medications:** 6 daily cardiac and orthopedic prescriptions.
* **Pain Points:** Sarah constantly calls Arthur to ask "Did you take your pills?", causing relational friction; Arthur gets overwhelmed by complex phone apps.
* **Needs:** Arthur needs large high-contrast buttons ("Take", "Skip"). Sarah needs authorized caregiver access restricted to viewing dose logs without modifying his medical profile or seeing unrelated lab tests.

### Persona 3: Marcus (Post-Acute Recovery Patient)
* **Demographics:** 34 years old, completing a 12-week rehabilitation protocol following surgery.
* **Medications:** Short-term antibiotics, anticoagulants, anti-inflammatory medications.
* **Pain Points:** Variable schedules with specific start/end dates and tapering dosage instructions.
* **Needs:** Temporary schedules with auto-expiration and adherence history exports for follow-up physician consultations.

---

## 4. Product Principles

1. **Patient Sovereign Data Ownership:** All health data belongs exclusively to the user. Users can export their complete data or delete their accounts with guaranteed cascading deletion.
2. **Zero-PII Machine Learning Pipeline:** Laboratory documents processed via optical character recognition (OCR) and parsing engines are processed in ephemeral memory or sanitized storage. Medical notes are never shared with public model training loops.
3. **Strict Human-in-the-Loop Verification:** AI is an assistant, never an authoritative registrar. Extracted laboratory biomarkers remain in a `PENDING_REVIEW` state until the user reviews, corrects, and explicitly confirms them.
4. **Least-Privilege Caregiver Sharing:** Granting caregiver access is granular (e.g., Schedule-only vs. Adherence Logs vs. Lab Results). Access can be revoked instantly at any time.
5. **Calm, High-Legibility Visual Ergonomics:** Healthcare interfaces must be accessible under stress, visual impairment, or motor tremor. We adhere strictly to WCAG 2.1 AA contrast standards, large touch targets ($\ge 44 \times 44\text{px}$), and clear system statuses.

---

## 5. Scope Boundaries

```mermaid
graph TD
    subgraph MVP Scope (In-Scope)
        A1["User Authentication & Profile (Firebase Auth)"]
        A2["Medication CRUD & Rich Prescriptions"]
        A3["Flexible Scheduling (Daily, Specific Days, Intervals)"]
        A4["One-Tap Adherence Dose Logging (Taken, Skipped)"]
        A5["Multi-Channel Reminders (In-App & Browser Push)"]
        A6["Lab Report PDF/Image Upload to Cloud Storage"]
        A7["OCR & Parsing Engine for 10+ Standard Lab Panels"]
        A8["Side-by-Side Extracted Review & Correction UI"]
        A9["Interactive Longitudinal Biomarker Trend Charts"]
        A10["Granular Caregiver Invitation & RBAC Sharing"]
    end

    subgraph Future Enhancements (Post-MVP)
        B1["Automated Drug-Drug Interaction Checking via FDA API"]
        B2["Pharmacy Refill & Electronic Prescription Integration"]
        B3["Direct EHR Integration (FHIR / HL7 standard endpoints)"]
        B4["Hardware Smart Pillbox BLE Bluetooth Sync"]
        B5["Computer Vision Pill Tablet Recognition from Camera"]
        B6["Caregiver Real-time SMS / WhatsApp Webhooks via Twilio"]
    end
```

---

## 6. Success Metrics & Key Performance Indicators (KPIs)

* **Adherence Tracking Velocity:** Average time to log a dose $< 3$ seconds from dashboard load.
* **Extraction Review Accuracy:** $> 90\%$ accuracy on standard tabular PDF lab reports; user correction workflow completed in $< 60$ seconds.
* **Accessibility Compliance:** $100\%$ compliance with WCAG 2.1 AA standards; zero high-severity accessibility defects.
* **System Latency:** Dashboard initial render $< 1.2\text{s}$ (LCP); API server actions $< 350\text{ms}$.
* **Zero Security Violations:** Zero unauthenticated reads or cross-tenant document leaks across Firestore and Storage rules.
