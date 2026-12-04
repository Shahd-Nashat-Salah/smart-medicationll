# Technical Architecture Specification: Smart Medication Adherence Platform

**Document Version:** 1.0.0  
**Architectural Paradigm:** Serverless Reactive Cloud with Zero-Trust Security Boundaries

---

## 1. High-Level System Architecture Diagram

```mermaid
flowchart TB
    subgraph Untrusted Client Tier [Untrusted Browser Client / Edge]
        Browser["React 18 / Next.js Client<br/>(Tailwind CSS, Radix UI)"]
        SW["Service Worker<br/>(Web Push & Offline Cache)"]
    end

    subgraph Trusted Application Tier [Trusted Next.js Application Server]
        RSC["React Server Components"]
        API["Route Handlers & Server Actions<br/>(Firebase Admin SDK, Zod Validation)"]
    end

    subgraph Firebase Cloud Platform [Managed Cloud Backend Tier]
        FirebaseAuth["Firebase Authentication<br/>(JWT Tokens, Claims)"]
        Firestore["Cloud Firestore<br/>(Subcollections, Security Rules)"]
        Storage["Cloud Storage for Firebase<br/>(Encrypted Objects, Storage Rules)"]
    end

    subgraph AI Processing Microservice [Stateless AI & Document Compute Engine]
        FastAPI["Python 3.13 FastAPI Worker<br/>(PDF text extraction, OCR, Regex/NLP)"]
    end

    Browser <-->|HTTPS / JWT Auth| FirebaseAuth
    Browser <-->|WebSockets / HTTPS (Security Rules)| Firestore
    Browser <-->|Direct Resumable Upload (Storage Rules)| Storage
    Browser <-->|Server Action Mutations| API
    RSC -->|Admin SDK Query| Firestore
    API -->|Internal Secret Auth| FastAPI
```

---

## 2. Trust Boundaries & Security Enclaves

Understanding trust boundaries is vital for healthcare data protection:

| Component | Trust Level | Capabilities & Invariants | Security Enforcement |
| :--- | :--- | :--- | :--- |
| **Browser Client** | **Untrusted** | Renders UI, collects inputs, initiates uploads. Can be manipulated, spoofed, or inspected by user/attacker. | All client writes to Firestore and Storage are constrained by strict Security Rules (`request.auth.uid == userId`). |
| **Next.js Server Actions / API** | **Trusted** | Executes privileged business logic, issues caregiver invites, dispatches background tasks. | Uses Firebase Admin SDK. Validates incoming session tokens; explicitly checks user ownership before invoking mutations. |
| **Cloud Firestore** | **Authoritative Store** | Houses patient medications, schedules, dose logs, and verified lab results. | Enforces declarative security rules at the database engine level. |
| **Cloud Storage** | **Authoritative Blob Store**| Stores encrypted original PDF and image lab reports. | Storage Security Rules isolate blobs to `users/{userId}/labReports/**`. |
| **FastAPI AI Engine** | **Trusted Compute** | Ingests ephemeral document streams, executes OCR, returns structured candidate JSON. | **Strictly stateless.** Never connects directly to the database. Authenticates calls via shared secret (`X-Internal-Secret`). |

---

## 3. Core Sequence Diagrams

### 3.1 Medication Reminder Sequence Diagram
```mermaid
sequenceDiagram
    autonumber
    participant Scheduler as Cloud Scheduler / Cron
    participant NextAPI as Next.js Notification Worker
    participant Firestore as Cloud Firestore
    participant WebPush as Web Push / VAPID Service
    actor User as Patient Device

    Scheduler->>NextAPI: Trigger POST /api/cron/reminders (Bearer Secret)
    NextAPI->>Firestore: Query schedules matching current UTC time window (+/- 5 min)
    Firestore-->>NextAPI: Active schedules list
    loop For each scheduled dose slot
        NextAPI->>Firestore: Check doseLogs for slot idempotency key (prevent duplicates)
        alt Not already logged or notified
            NextAPI->>WebPush: Send Push Payload { title: 'Time for Lisinopril', doseId }
            WebPush-->>User: Visual Banner & Sound Alert
            NextAPI->>Firestore: Record notificationDelivery log (status: DELIVERED)
        end
    end
```

### 3.2 Laboratory Report Processing Sequence Diagram
```mermaid
sequenceDiagram
    autonumber
    actor User
    participant Browser as Web Client
    participant Storage as Cloud Storage
    participant Server as Next.js API Handler
    participant AI as Python AI Service
    participant Firestore as Cloud Firestore

    User->>Browser: Selects Lab Report PDF (e.g. Quest Diagnostics CBC)
    Browser->>Storage: Direct uploadBytesResumable (Storage Rules check auth)
    Storage-->>Browser: Upload complete (storagePath)
    Browser->>Server: POST /api/lab-reports/process { reportId, storagePath }
    Server->>Server: Verify user owns reportId; fetch signed read URL
    Server->>AI: POST /extract/lab-report { downloadUrl, options }
    Note over AI: 1. Extract vector PDF text<br/>2. If scanned, run OCR preprocessing<br/>3. Match regex & canonical test catalog<br/>4. Calculate confidence scores
    AI-->>Server: Return { candidates: [...], panelType: 'CBC' }
    Server->>Firestore: Update labReports/{reportId} (status: 'EXTRACTED', candidates)
    Server-->>Browser: Extraction complete -> Navigate to Review UI
```

### 3.3 Caregiver Authorization Flow Diagram
```mermaid
sequenceDiagram
    autonumber
    actor Patient
    actor Caregiver
    participant NextAPI as Next.js Server Actions
    participant Firestore as Cloud Firestore

    Patient->>NextAPI: createCaregiverInvitation({ email, scopes: ['VIEW_SCHEDULE', 'VIEW_DOSE_LOGS'] })
    NextAPI->>NextAPI: Generate cryptographically secure inviteToken (crypto.randomUUID)
    NextAPI->>Firestore: Store caregiverInvitations doc (tokenHash, expiresAt: now + 72h)
    NextAPI-->>Patient: Returns shareable invitation link
    Patient->>Caregiver: Sends link (e.g., via email or messaging)
    Caregiver->>NextAPI: GET /caregivers/accept?token=XYZ
    NextAPI->>Firestore: Validate tokenHash and expiration
    Caregiver->>NextAPI: Confirm acceptance (as authenticated caregiver UID)
    NextAPI->>Firestore: Batch: Create caregiverRelationships doc + Mark invitation ACCEPTED
    NextAPI-->>Caregiver: Redirect to Patient's read-only dashboard
```

---

## 4. Next.js Routing and Server Architecture

The Next.js application leverages modern App Router features:
1. **React Server Components (RSC):** Utilized for initial dashboard skeleton rendering, prefetching medication catalogs, and static content generation, eliminating client-side layout shift.
2. **Server Actions (`src/features/*/actions.ts`):** Handles all mutating business logic (e.g., `logDoseAction`, `saveMedicationAction`, `confirmLabResultsAction`), encapsulating validation, transaction safety, and revalidation tags (`revalidatePath`).
3. **Route Handlers (`src/app/api/*`):** Used for webhooks, scheduled cron invocations, file streaming proxies, and integration endpoints requiring custom HTTP header manipulation.
4. **Zod Runtime Schema Validation:** All payloads across Server Actions and Route Handlers are parsed with strict Zod schemas before database persistence.

---

## 5. Logging, Monitoring & Error Boundaries

* **Zero-PII Logging:** Application logs record only abstract IDs (`userId`, `medicationId`, `reportId`), status codes, and latency figures. Medical report text, medication names, and personal identification are never emitted to application logs.
* **Structured Error Hierarchy:** Centralized `AppError` class with categorized sub-types (`ValidationError`, `AuthorizationError`, `NotFoundError`, `AIServiceError`).
* **Health Probes:** Route Handler `GET /api/health` reports status of Firebase connectivity and AI microservice reachability.
