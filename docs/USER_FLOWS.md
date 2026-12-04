# User Flows and Interactive Journeys: Smart Medication Adherence Platform

**Document Version:** 1.0.0  
**Target Architecture:** Next.js App Router & Cloud Firestore Client/Server Flows

---

## 1. Authentication & Onboarding Journeys

### Flow 1.1: Registration and Email Verification
```mermaid
sequenceDiagram
    autonumber
    actor User
    participant Browser as Next.js Client
    participant Auth as Firebase Auth
    participant DB as Cloud Firestore

    User->>Browser: Enters email, password, name
    Browser->>Browser: Client Zod validation (password complexity)
    alt Invalid Input
        Browser-->>User: Display field error (e.g., "Password requires at least 8 chars")
    else Valid Input
        Browser->>Auth: createUserWithEmailAndPassword(email, pass)
        Auth-->>Browser: UserCredential { user: { uid, email } }
        Browser->>DB: setDoc(users/{uid}, { profile, createdAt, preferences })
        Browser->>Auth: sendEmailVerification(user)
        Browser-->>User: Redirect to /dashboard with "Verify Email" banner
    end
```

* **Edge Cases & Failure Paths:**
  * *Email already in use:* Shows localized error alert with direct link to `/login` or `/forgot-password`.
  * *Network failure during Firestore profile doc creation:* Retry queue or fallback on subsequent login via `onAuthStateChanged`.

### Flow 1.2: Initial Onboarding Wizard
1. **Welcome Screen:** Brief orientation explaining privacy principles (non-diagnostic, zero-PII).
2. **First Medication Setup:** Option to add first prescription immediately or explore demo mode with synthetic data.
3. **Notification Preferences:** Permission prompt for Browser Web Push (with clear explanation of value for dose reminders).
4. **Time Zone Confirmation:** Auto-detects browser timezone (`Intl.DateTimeFormat().resolvedOptions().timeZone`) and allows explicit confirmation to guarantee schedule precision.

---

## 2. Medication Management & Scheduling Journeys

### Flow 2.1: Adding a Medication & Schedule
```mermaid
flowchart TD
    A[User clicks 'Add Medication'] --> B[Enter Name, Strength, Form, Instructions]
    B --> C{Define Schedule Now?}
    C -->|No, Save as PRN / As Needed| D[Save Medication to Firestore]
    C -->|Yes| E[Select Frequency: Daily / Specific Days / Interval]
    E --> F[Select Times of Day: e.g. 08:00, 20:00]
    F --> G[Set Start Date & Optional End Date]
    G --> H[Submit Form]
    H --> I{Validation Check}
    I -->|Invalid| J[Highlight missing fields with accessible ARIA errors]
    I -->|Valid| K[Atomic Batch Write: Medication Doc + Schedule Doc]
    K --> L[Toast: 'Medication and schedule saved']
    L --> M[Redirect to /medications]
```

### Flow 2.2: Modifying an Existing Schedule
* **Context:** Patient's doctor adjusts Atorvastatin from once daily at night to twice daily.
* **Journey:**
  1. User navigates to `/medications/[id]`, clicks **"Edit Schedule"**.
  2. The current active schedule is loaded.
  3. User adds a second dose time (`08:00`) alongside existing (`20:00`).
  4. System updates the schedule record with `updatedAt: serverTimestamp()`.
  5. **Data Preservation Rule:** Historical dose logs logged prior to the update retain their original scheduled time stamp and are never retroactively shifted.

---

## 3. Daily Adherence & Dose Logging Journeys

### Flow 3.1: Logging a Scheduled Dose (Taken, Skipped, or Missed)
```mermaid
sequenceDiagram
    autonumber
    actor User
    participant UI as Dashboard View
    participant Store as Dose Log Manager
    participant DB as Cloud Firestore

    UI->>User: Displays "Today's Schedule" card with current dose slot
    alt User clicks "Take Dose"
        User->>UI: Clicks "Mark Taken"
        UI->>Store: createDoseLog({ status: 'TAKEN', loggedAt: now })
        Store->>DB: addDoc(users/{uid}/doseLogs, payload)
        DB-->>Store: Confirmed { id }
        UI-->>User: Card state transitions to Green Checkmark ("Taken at 08:02 AM")
    else User clicks "Skip Dose"
        User->>UI: Clicks "Skip Dose"
        UI-->>User: Opens Quick-Select Modal: "Reason for skipping?"
        User->>UI: Selects "Fasting for blood test" (optional)
        UI->>Store: createDoseLog({ status: 'SKIPPED', skipReason: 'FASTING' })
        Store->>DB: addDoc(users/{uid}/doseLogs, payload)
        UI-->>User: Card state transitions to Amber Badge ("Skipped: Fasting")
    end
```

* **Offline Scenario:** If user loses internet connectivity, the Action caches the dose log in Firestore IndexedDB local storage and syncs automatically upon network reconnection.

---

## 4. Laboratory Report Upload & AI Extraction Journeys

### Flow 4.1: Report Upload, Extraction, and Human Verification
```mermaid
sequenceDiagram
    autonumber
    actor User
    participant Client as Next.js Client
    participant Storage as Cloud Storage
    participant API as AI Extraction Service
    participant DB as Cloud Firestore

    User->>Client: Drags & drops PDF lab report
    Client->>Client: Validates MIME type (PDF/PNG/JPG) & size (<= 10MB)
    Client->>Storage: uploadBytesResumable(users/{uid}/labReports/{id})
    Storage-->>Client: Storage Reference & Download URL
    Client->>DB: create(labReport, { status: 'PROCESSING' })
    
    Client->>API: POST /api/extract/lab-report { reportId, fileUrl }
    Note over API: Direct PDF text layer parse + OCR fallback.<br/>Regex & NLP biomarker normalization.
    API-->>Client: 200 OK { candidates: [...], confidence: 0.94 }
    Client->>DB: update(labReport, { status: 'EXTRACTED', candidates })

    Client-->>User: Redirects to /lab-reports/[id] (Review Mode)
    User->>Client: Reviews split-pane: original PDF vs extracted rows
    User->>Client: Edits misspelled biomarker ("HbA1c: 6.2%") & confirms rows
    User->>Client: Clicks "Approve & Save Verified Results"
    Client->>DB: Atomic Batch: write verified labResults + mark report VERIFIED
    Client-->>User: Success toast + redirect to /lab-results/trends
```

* **Error & Fallback Handling:**
  * *Unparseable Document (e.g., blurry photo):* API returns error code `UNREADABLE_DOCUMENT`. UI presents actionable feedback: "Text could not be extracted with high confidence. You can enter your values manually or upload a clearer scan."
  * *Missing Units:* Field is highlighted in yellow warning badge asking the user to select the appropriate unit from a dropdown before saving.

---

## 5. Caregiver Sharing Journeys

### Flow 5.1: Inviting a Caregiver with Scoped Permissions
```mermaid
flowchart TD
    A[Patient visits /caregivers] --> B[Click 'Invite Caregiver']
    B --> C[Enter Caregiver Email & Name]
    C --> D[Select Granular Permissions:<br/>- View Medication Schedule<br/>- View Adherence Dose Logs<br/>- View Lab Reports & Trends]
    D --> E[Submit Invitation]
    E --> F[Generate Cryptographic Token with 72h TTL]
    F --> G[Store in caregiverInvitations collection]
    G --> H[Display Invite Link & Send Email]
    H --> I[Caregiver clicks link]
    I --> J{Caregiver Authenticated?}
    J -->|No| K[Redirect to Sign-in/Register]
    J -->|Yes| L[Display Consent Screen with Patient Name & Granted Scopes]
    L --> M[Caregiver clicks 'Accept Invitation']
    M --> N[Create caregiverRelationships doc & expire invitation token]
    N --> O[Caregiver redirected to Patient Read-Only Dashboard]
```

### Flow 5.2: Revoking Caregiver Access
* **Context:** Patient no longer requires caregiver monitoring or wishes to cancel an invitation.
* **Journey:**
  1. Patient navigates to `/caregivers`.
  2. Clicks **"Revoke Access"** next to the active caregiver's card.
  3. Confirmation modal appears: *"Revoke access for Sarah Miller? They will immediately lose access to your schedules and logs."*
  4. Patient confirms.
  5. The `caregiverRelationships` document is updated with `status: 'REVOKED'` and `revokedAt: serverTimestamp()`.
  6. Subsequent queries from the caregiver are instantly blocked by Firestore Security Rules.
