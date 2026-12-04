# Server Actions & API Contracts Specification: Smart Medication Adherence Platform

**Document Version:** 1.0.0  
**Interface Paradigm:** Next.js Server Actions & Edge/Node Route Handlers  
**Validation Library:** Zod v3 (`zod`) with Strict Type Inference

---

## 1. Architectural Conventions

All mutating interactions utilize Next.js Server Actions declared in `src/features/*/actions.ts`. Each action adheres to a uniform result pattern:

```typescript
export type ActionResult<T> =
  | { success: true; data: T; message?: string }
  | { success: false; error: string; code?: string; fieldErrors?: Record<string, string[]> };
```

Every server action strictly executes:
1. **Authentication Check:** Resolves `currentUserId` from verified session. Rejects with `UNAUTHORIZED` if absent.
2. **Input Validation:** Parses raw arguments through a declared Zod schema (`safeParse`). Rejects with `VALIDATION_ERROR` and specific field diagnostics upon failure.
3. **Tenant Ownership Verification:** Enforces that mutations apply only to records where `userId === currentUserId`.

---

## 2. Server Action Contracts

### 2.1 Medication Management Actions

#### `createMedicationAction`
* **Purpose:** Registers a new medication prescription along with an initial schedule.
* **Input Schema:**
  ```typescript
  export const CreateMedicationSchema = z.object({
    name: z.string().min(1, "Medication name is required").max(100),
    form: z.enum(['TABLET', 'CAPSULE', 'LIQUID', 'INJECTION', 'INHALER', 'DROPS', 'PATCH', 'OTHER']),
    strength: z.string().min(1, "Strength is required").max(50),
    instructions: z.string().max(500).optional(),
    prescribedBy: z.string().max(100).optional(),
    rxNumber: z.string().max(50).optional(),
    colorTag: z.string().regex(/^#[0-9A-Fa-f]{6}$/).default("#0f766e"),
    startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid date format"),
    endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().nullable(),
    schedule: z.object({
      frequencyType: z.enum(['DAILY', 'SPECIFIC_DAYS', 'INTERVAL_DAYS', 'AS_NEEDED']),
      daysOfWeek: z.array(z.number().int().min(0).max(6)).optional(),
      intervalDays: z.number().int().positive().optional(),
      doseTimes: z.array(z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/)).min(1),
      dosageQuantity: z.string().default("1 dose")
    }).optional()
  });
  ```
* **Response:** `ActionResult<{ medicationId: string; scheduleId?: string }>`
* **Side Effects:** Batched Firestore write creating both medication and schedule documents. Revalidates `/medications` and `/dashboard`.

---

### 2.2 Dose Adherence Actions

#### `logDoseAction`
* **Purpose:** Records adherence state (`TAKEN`, `SKIPPED`, `MISSED`) for a scheduled dose slot.
* **Input Schema:**
  ```typescript
  export const LogDoseSchema = z.object({
    medicationId: z.string().min(1),
    scheduleId: z.string().min(1),
    medicationName: z.string().min(1),
    scheduledTime: z.string().datetime(), // ISO 8601 UTC
    scheduledDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    status: z.enum(['TAKEN', 'SKIPPED', 'MISSED']),
    actualTakenAt: z.string().datetime().optional(),
    skipReason: z.enum(['SIDE_EFFECTS', 'FASTING', 'OUT_OF_MEDICATION', 'FORGOT', 'DOCTOR_ADVISED', 'OTHER']).optional(),
    notes: z.string().max(500).optional()
  });
  ```
* **Idempotency Guarantee:** The document ID is deterministically hashed as `hash(userId + medicationId + scheduledTime)`. Retried network clicks will safely upsert without creating duplicate logs.
* **Response:** `ActionResult<{ doseLogId: string }>`

---

### 2.3 Laboratory Report & Review Actions

#### `createLabReportRecordAction`
* **Purpose:** Registers an uploaded laboratory document record in Firestore following successful Cloud Storage upload.
* **Input Schema:**
  ```typescript
  export const CreateLabReportSchema = z.object({
    fileName: z.string().min(1).max(255),
    fileSize: z.number().int().positive().max(10485760), // 10MB
    mimeType: z.enum(['application/pdf', 'image/jpeg', 'image/png', 'image/webp']),
    storagePath: z.string().min(1)
  });
  ```

#### `confirmLabResultsAction`
* **Purpose:** Commits user-verified biomarker candidates to the permanent `labResults` collection.
* **Input Schema:**
  ```typescript
  export const ConfirmLabResultsSchema = z.object({
    reportId: z.string().min(1),
    collectionDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    labFacility: z.string().max(100).optional(),
    results: z.array(z.object({
      testName: z.string().min(1).max(100),
      testCode: z.string().optional(),
      numericValue: z.number(),
      unit: z.string().min(1).max(30),
      referenceLow: z.number().optional().nullable(),
      referenceHigh: z.number().optional().nullable(),
      isOutOfRange: z.boolean().default(false)
    })).min(1, "At least one verified result is required")
  });
  ```
* **Side Effects:** Atomic batch write:
  1. Writes each confirmed biomarker document to `users/{uid}/labResults`.
  2. Updates `users/{uid}/labReports/{reportId}` status to `VERIFIED`.
  3. Revalidates `/lab-reports` and `/lab-results/trends`.

---

### 2.4 Caregiver Sharing Actions

#### `createCaregiverInvitationAction`
* **Purpose:** Issues a scoped, time-limited cryptographic invitation to a prospective caregiver.
* **Input Schema:**
  ```typescript
  export const CreateInvitationSchema = z.object({
    caregiverEmail: z.string().email(),
    permissions: z.array(z.enum(['VIEW_SCHEDULE', 'VIEW_DOSE_LOGS', 'VIEW_LAB_RESULTS'])).min(1)
  });
  ```
* **Response:** `ActionResult<{ inviteId: string; inviteUrl: string; expiresAt: string }>`

#### `revokeCaregiverAccessAction`
* **Purpose:** Immediately terminates a caregiver's active read authorization.
* **Input Schema:**
  ```typescript
  export const RevokeCaregiverSchema = z.object({
    relationshipId: z.string().min(1)
  });
  ```
* **Side Effects:** Sets `status: 'REVOKED'` in `caregiverRelationships/{relationshipId}`. Firestore Security Rules immediately sever subsequent read access.

---

### 2.5 Account Governance Actions

#### `deleteUserAccountAction`
* **Purpose:** Fulfills Right to Erasure / GDPR / HIPAA requirements by cascading deletion across all subcollections, uploaded blobs, and auth credentials.
* **Input Schema:**
  ```typescript
  export const DeleteAccountSchema = z.object({
    confirmationPhrase: z.literal("DELETE MY ACCOUNT")
  });
  ```
