# Database Schema Specification: Cloud Firestore Architecture

**Document Version:** 1.0.0  
**Storage Engine:** Google Cloud Firestore (NoSQL Document Store)  
**Security Paradigm:** Tenant-Namespaced Subcollections with Root Relationship Tables

---

## 1. Architectural Strategy: Subcollections vs. Root Collections

To guarantee bulletproof multi-tenant isolation, minimal query surface, and straightforward Firebase Security Rules:
* **Patient-Specific Entities** (`medications`, `schedules`, `doseLogs`, `labReports`, `labResults`, `notificationPreferences`) are stored as **subcollections under `users/{uid}`**. This enforces path-based authorization (`/users/{userId}/**`) where `request.auth.uid == userId` automatically secures all private sub-resources.
* **Shared Cross-Tenant Entities** (`caregiverInvitations`, `caregiverRelationships`) are stored as **top-level root collections** with explicit foreign keys (`patientUserId`, `caregiverUserId`) to allow bilateral queries and indexed lookups.

```mermaid
erDiagram
    users ||--o{ medications : "owns"
    users ||--o{ schedules : "owns"
    users ||--o{ doseLogs : "owns"
    users ||--o{ labReports : "owns"
    users ||--o{ labResults : "owns"
    users ||--o| notificationPreferences : "configures"
    medications ||--o{ schedules : "configured_by"
    schedules ||--o{ doseLogs : "logged_against"
    labReports ||--o{ labResults : "verified_from"
    users ||--o{ caregiverInvitations : "issues"
    users ||--o{ caregiverRelationships : "shares_with"
```

---

## 2. Collection Specifications

### 2.1 Collection: `users` (Root Collection)
* **Path:** `users/{uid}`
* **Purpose:** Core patient profile, account metadata, and global preferences.
* **Document ID:** Firebase Auth User UID (`auth.uid`).

| Field Name | Type | Req? | Description & Constraints |
| :--- | :--- | :--- | :--- |
| `uid` | `string` | Yes | Unique identifier matching Firebase Auth. |
| `email` | `string` | Yes | Valid email address string. |
| `displayName` | `string` | Yes | Patient preferred display name (e.g., "Eleanor Vance"). |
| `timeZone` | `string` | Yes | IANA timezone string (e.g., "America/New_York", "UTC"). |
| `createdAt` | `timestamp`| Yes | Server timestamp when profile was initialized. |
| `updatedAt` | `timestamp`| Yes | Server timestamp when last updated. |
| `accountStatus`| `string` | Yes | Enum: `'ACTIVE' \| 'SUSPENDED' \| 'DELETED'`. |

---

### 2.2 Subcollection: `users/{uid}/medications`
* **Path:** `users/{uid}/medications/{medicationId}`
* **Purpose:** Represents individual prescription or over-the-counter medications.
* **Document ID:** Auto-generated Firestore UUID / push ID.

| Field Name | Type | Req? | Description & Constraints |
| :--- | :--- | :--- | :--- |
| `id` | `string` | Yes | Document identifier. |
| `userId` | `string` | Yes | Redundant parent UID for cross-collection queries. |
| `name` | `string` | Yes | Medication brand or generic name (e.g., "Metformin"). |
| `form` | `string` | Yes | Enum: `'TABLET' \| 'CAPSULE' \| 'LIQUID' \| 'INJECTION' \| 'INHALER' \| 'DROPS' \| 'PATCH' \| 'OTHER'`. |
| `strength` | `string` | Yes | Dosage strength (e.g., "500 mg", "10 mcg"). |
| `instructions` | `string` | No | Usage notes (e.g., "Take with evening meal"). |
| `prescribedBy` | `string` | No | Prescribing clinician (optional user note). |
| `rxNumber` | `string` | No | Prescription identifier (optional). |
| `colorTag` | `string` | No | Hex color token for visual recognition (e.g., "#0f766e"). |
| `status` | `string` | Yes | Enum: `'ACTIVE' \| 'ARCHIVED' \| 'DISCONTINUED'`. Default `'ACTIVE'`. |
| `startDate` | `string` | Yes | ISO 8601 Date string (`YYYY-MM-DD`). |
| `endDate` | `string` | No | ISO 8601 Date string (`YYYY-MM-DD`) or `null`. |
| `createdAt` | `timestamp`| Yes | `serverTimestamp()`. |
| `updatedAt` | `timestamp`| Yes | `serverTimestamp()`. |

---

### 2.3 Subcollection: `users/{uid}/schedules`
* **Path:** `users/{uid}/schedules/{scheduleId}`
* **Purpose:** Recurring cadence and dose timing configuration linked to a medication.
* **Document ID:** Auto-generated Firestore ID.

| Field Name | Type | Req? | Description & Constraints |
| :--- | :--- | :--- | :--- |
| `id` | `string` | Yes | Document ID. |
| `userId` | `string` | Yes | Parent UID. |
| `medicationId`| `string` | Yes | Reference to `medications/{medicationId}`. |
| `frequencyType`| `string` | Yes | Enum: `'DAILY' \| 'SPECIFIC_DAYS' \| 'INTERVAL_DAYS' \| 'AS_NEEDED'`. |
| `daysOfWeek` | `array<number>`| No | Array of integers `[0..6]` where 0=Sunday (for `SPECIFIC_DAYS`). |
| `intervalDays`| `number` | No | Positive integer (e.g., `3` for every 3 days). |
| `doseTimes` | `array<string>`| Yes | Array of 24h clock strings `["08:00", "20:00"]`. |
| `dosageQuantity`| `string` | Yes | Dose quantity (e.g., "1 tablet", "5 ml"). |
| `timeZone` | `string` | Yes | Timezone in which dose times are grounded. |
| `active` | `boolean` | Yes | Whether schedule is active. Default `true`. |
| `createdAt` | `timestamp`| Yes | `serverTimestamp()`. |
| `updatedAt` | `timestamp`| Yes | `serverTimestamp()`. |

---

### 2.4 Subcollection: `users/{uid}/doseLogs`
* **Path:** `users/{uid}/doseLogs/{doseLogId}`
* **Purpose:** Immutable adherence records of scheduled doses taken, skipped, or missed.
* **Document ID:** Auto-generated Firestore ID or deterministic composite key: `{medicationId}_{scheduledDate}_{doseTime}` to prevent duplicates.

| Field Name | Type | Req? | Description & Constraints |
| :--- | :--- | :--- | :--- |
| `id` | `string` | Yes | Document identifier. |
| `userId` | `string` | Yes | Parent UID. |
| `medicationId`| `string` | Yes | Foreign key to medication document. |
| `scheduleId` | `string` | Yes | Foreign key to schedule document. |
| `medicationName`| `string`| Yes | Snapshot of medication name at log time (preserves history). |
| `scheduledTime`| `string` | Yes | ISO 8601 Timestamp of intended dose (UTC). |
| `scheduledDate`| `string` | Yes | ISO Date string (`YYYY-MM-DD`) in user local timezone. |
| `status` | `string` | Yes | Enum: `'TAKEN' \| 'SKIPPED' \| 'MISSED'`. |
| `loggedAt` | `timestamp`| Yes | Actual server timestamp when user recorded the dose. |
| `actualTakenAt`| `timestamp`| No | User-adjusted time if taken earlier/later. |
| `skipReason` | `string` | No | Enum: `'SIDE_EFFECTS' \| 'FASTING' \| 'OUT_OF_MEDICATION' \| 'FORGOT' \| 'DOCTOR_ADVISED' \| 'OTHER'`. |
| `notes` | `string` | No | Optional user audit note. |

---

### 2.5 Subcollection: `users/{uid}/labReports`
* **Path:** `users/{uid}/labReports/{reportId}`
* **Purpose:** Metadata and processing state for uploaded laboratory documents.
* **Document ID:** Auto-generated Firestore ID.

| Field Name | Type | Req? | Description & Constraints |
| :--- | :--- | :--- | :--- |
| `id` | `string` | Yes | Document identifier. |
| `userId` | `string` | Yes | Parent UID. |
| `fileName` | `string` | Yes | Sanitized original filename. |
| `fileSize` | `number` | Yes | Size in bytes ($\le 10,485,760$). |
| `mimeType` | `string` | Yes | Enum: `'application/pdf' \| 'image/jpeg' \| 'image/png' \| 'image/webp'`. |
| `storagePath` | `string` | Yes | Path in Cloud Storage: `users/{uid}/labReports/{id}/{file}`. |
| `status` | `string` | Yes | Enum: `'UPLOADED' \| 'PROCESSING' \| 'EXTRACTED' \| 'VERIFIED' \| 'FAILED'`. |
| `labFacility` | `string` | No | Detected lab name (e.g., "Quest Diagnostics", "Labcorp"). |
| `collectionDate`| `string`| No | Date specimen collected (`YYYY-MM-DD`). |
| `rawExtraction`| `map` | No | Structured candidate JSON returned by AI service. |
| `errorMessage`| `string` | No | Failure reason if extraction failed. |
| `uploadedAt` | `timestamp`| Yes | `serverTimestamp()`. |
| `verifiedAt` | `timestamp`| No | Timestamp when user confirmed extraction. |

---

### 2.6 Subcollection: `users/{uid}/labResults`
* **Path:** `users/{uid}/labResults/{resultId}`
* **Purpose:** Verified, human-confirmed clinical biomarkers used for historical charting.
* **Document ID:** Auto-generated Firestore ID.

| Field Name | Type | Req? | Description & Constraints |
| :--- | :--- | :--- | :--- |
| `id` | `string` | Yes | Document identifier. |
| `userId` | `string` | Yes | Parent UID. |
| `reportId` | `string` | Yes | Foreign key to originating `labReports` document. |
| `testName` | `string` | Yes | Canonical test name (e.g., "Hemoglobin A1c", "Total Cholesterol"). |
| `testCode` | `string` | No | Standardized LOINC code if mapped (e.g., "4548-4"). |
| `numericValue`| `number` | Yes | Parsed numeric value (e.g., `5.7`, `184`). |
| `unit` | `string` | Yes | Standardized unit (e.g., "%", "mg/dL", "mmol/L"). |
| `referenceLow`| `number` | No | Lower limit of normal range. |
| `referenceHigh`|`number` | No | Upper limit of normal range. |
| `isOutOfRange`| `boolean`| Yes | Calculated: `value < referenceLow \|\| value > referenceHigh`. |
| `collectionDate`|`string`| Yes | Date of test (`YYYY-MM-DD`). |
| `verifiedAt` | `timestamp`| Yes | Timestamp when confirmed by user. |

---

### 2.7 Subcollection: `users/{uid}/notificationPreferences`
* **Path:** `users/{uid}/notificationPreferences/default`
* **Purpose:** User alert settings, push subscriptions, and quiet hours.

| Field Name | Type | Req? | Description |
| :--- | :--- | :--- | :--- |
| `enableInApp` | `boolean` | Yes | Show in-app banner/dialog reminders (default `true`). |
| `enableWebPush`| `boolean`| Yes | Send browser web push notifications (default `false`). |
| `pushSubscription`| `map` | No | VAPID push subscription object (endpoint, p256dh, auth). |
| `reminderLeadMinutes`|`number`| Yes | Minutes prior to scheduled dose to trigger reminder (default `0`). |
| `quietHoursStart`| `string`| No | 24h format (e.g., "22:00") or `null`. |
| `quietHoursEnd` | `string`| No | 24h format (e.g., "07:00") or `null`. |

---

### 2.8 Root Collection: `caregiverInvitations`
* **Path:** `caregiverInvitations/{invitationId}`
* **Purpose:** Pending invitations issued by patients to prospective caregivers.

| Field Name | Type | Req? | Description |
| :--- | :--- | :--- | :--- |
| `id` | `string` | Yes | Document identifier. |
| `patientUserId`| `string` | Yes | UID of patient sharing data. |
| `patientName` | `string` | Yes | Display name of patient for display on invite screen. |
| `caregiverEmail`|`string`| Yes | Destination email of prospective caregiver. |
| `tokenHash` | `string` | Yes | SHA-256 hash of cryptographic invitation secret. |
| `permissions` | `array<string>`| Yes | Subset of: `['VIEW_SCHEDULE', 'VIEW_DOSE_LOGS', 'VIEW_LAB_RESULTS']`. |
| `status` | `string` | Yes | Enum: `'PENDING' \| 'ACCEPTED' \| 'REVOKED' \| 'EXPIRED'`. |
| `expiresAt` | `timestamp`| Yes | Timestamp exactly 72 hours from issuance. |
| `createdAt` | `timestamp`| Yes | `serverTimestamp()`. |

---

### 2.9 Root Collection: `caregiverRelationships`
* **Path:** `caregiverRelationships/{relationshipId}`
* **Purpose:** Active authorization bindings granting a caregiver read-access to patient data.

| Field Name | Type | Req? | Description |
| :--- | :--- | :--- | :--- |
| `id` | `string` | Yes | Composite ID: `{patientUserId}_{caregiverUserId}`. |
| `patientUserId`| `string` | Yes | Patient granting access. |
| `caregiverUserId`|`string`| Yes | Authenticated caregiver receiving access. |
| `caregiverEmail`|`string`| Yes | Email address of caregiver. |
| `permissions` | `array<string>`| Yes | Granted permission scopes. |
| `status` | `string` | Yes | Enum: `'ACTIVE' \| 'REVOKED'`. |
| `createdAt` | `timestamp`| Yes | When invitation was accepted. |
| `updatedAt` | `timestamp`| Yes | Last permission modification. |

---

## 3. Required Firestore Composite Indexes

To support complex queries, the following composite indexes are configured in `firebase/firestore.indexes.json`:

1. **Collection Group `doseLogs`:**
   * Fields: `userId` (ASC), `scheduledDate` (DESC), `status` (ASC)
2. **Subcollection `users/{uid}/doseLogs`:**
   * Fields: `scheduledDate` (DESC), `scheduledTime` (ASC)
3. **Subcollection `users/{uid}/labResults`:**
   * Fields: `testName` (ASC), `collectionDate` (ASC)
4. **Root Collection `caregiverRelationships`:**
   * Fields: `caregiverUserId` (ASC), `status` (ASC)
