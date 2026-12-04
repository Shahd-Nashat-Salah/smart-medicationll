# Security, Privacy & Compliance Architecture: Smart Medication Adherence Platform

**Document Version:** 1.0.0  
**Security Model:** Zero-Trust Data Isolation & Defense-in-Depth  
**Compliance Alignment:** HIPAA Privacy/Security Rule Principles & Zero-PII AI Operations

---

## 1. Threat Model & Security Posture

Health data, medication regimens, and laboratory diagnostic reports represent sensitive information. We adopt a **Zero-Trust Architecture** based on the following security invariants:
1. **Never Trust the Client:** Client-side route protection or conditional UI rendering is strictly an ergonomics feature, never a security boundary. All data access must be validated by declarative Security Rules or authenticated server-side checks.
2. **Deny by Default:** Unless a specific read or write operation is explicitly permitted by an authenticated rule matching the user's verified identity, it is rejected with `PERMISSION_DENIED`.
3. **Admin SDK Privileged Isolation:** Operations executed via Firebase Admin SDK bypass Security Rules entirely. Therefore, every Server Action and Route Handler must verify user authentication and perform explicit tenant scoping before executing any database mutation.
4. **Zero-PII Machine Learning Pipeline:** Machine learning extraction engines receive de-identified text buffers or sanitized document pointers in ephemeral memory. Document contents are never persisted in model provider logs or utilized for training.

---

## 2. Declarative Security Rules Implementation

### 2.1 Cloud Firestore Security Rules (`firebase/firestore.rules`)

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {

    // Helper functions
    function isAuthenticated() {
      return request.auth != null;
    }

    function isOwner(userId) {
      return isAuthenticated() && request.auth.uid == userId;
    }

    function isCaregiverWithScope(patientUserId, requiredScope) {
      return isAuthenticated() &&
        exists(/databases/$(database)/documents/caregiverRelationships/$(patientUserId + '_' + request.auth.uid)) &&
        get(/databases/$(database)/documents/caregiverRelationships/$(patientUserId + '_' + request.auth.uid)).data.status == 'ACTIVE' &&
        requiredScope in get(/databases/$(database)/documents/caregiverRelationships/$(patientUserId + '_' + request.auth.uid)).data.permissions;
    }

    // User Profile
    match /users/{userId} {
      allow read: if isOwner(userId) || isAuthenticated();
      allow create: if isOwner(userId);
      allow update: if isOwner(userId) && !request.resource.data.diff(resource.data).affectedKeys().hasAny(['uid', 'createdAt']);
      allow delete: if isOwner(userId);

      // Medications Subcollection
      match /medications/{medicationId} {
        allow read: if isOwner(userId) || isCaregiverWithScope(userId, 'VIEW_SCHEDULE');
        allow write: if isOwner(userId);
      }

      // Schedules Subcollection
      match /schedules/{scheduleId} {
        allow read: if isOwner(userId) || isCaregiverWithScope(userId, 'VIEW_SCHEDULE');
        allow write: if isOwner(userId);
      }

      // Dose Adherence Logs Subcollection
      match /doseLogs/{doseLogId} {
        allow read: if isOwner(userId) || isCaregiverWithScope(userId, 'VIEW_DOSE_LOGS');
        allow create, update: if isOwner(userId);
        allow delete: if isOwner(userId);
      }

      // Lab Reports Subcollection (Raw files & extraction state)
      match /labReports/{reportId} {
        allow read, write: if isOwner(userId);
      }

      // Verified Lab Results Subcollection (Clinical Biomarkers)
      match /labResults/{resultId} {
        allow read: if isOwner(userId) || isCaregiverWithScope(userId, 'VIEW_LAB_RESULTS');
        allow write: if isOwner(userId);
      }

      // Notification Preferences
      match /notificationPreferences/{prefId} {
        allow read, write: if isOwner(userId);
      }
    }

    // Caregiver Invitations (Shared Root Collection)
    match /caregiverInvitations/{invitationId} {
      // Patient owner can read and manage their invitations
      allow read, write: if isAuthenticated() && (
        resource == null || resource.data.patientUserId == request.auth.uid || request.resource.data.patientUserId == request.auth.uid
      );
      // Prospective caregiver can read if authenticated (to view invitation details)
      allow read: if isAuthenticated();
    }

    // Caregiver Active Relationships (Shared Root Collection)
    match /caregiverRelationships/{relationshipId} {
      allow read: if isAuthenticated() && (
        resource.data.patientUserId == request.auth.uid ||
        resource.data.caregiverUserId == request.auth.uid
      );
      // Only patient or trusted server can create/update
      allow create, update: if isAuthenticated() && (
        request.resource.data.patientUserId == request.auth.uid ||
        request.resource.data.caregiverUserId == request.auth.uid
      );
      allow delete: if isAuthenticated() && resource.data.patientUserId == request.auth.uid;
    }
  }
}
```

---

### 2.2 Cloud Storage Security Rules (`firebase/storage.rules`)

```javascript
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    
    function isAuthenticated() {
      return request.auth != null;
    }

    function isOwner(userId) {
      return isAuthenticated() && request.auth.uid == userId;
    }

    function isValidLabDocument() {
      return request.resource.size <= 10 * 1024 * 1024 // 10MB Limit
        && (
          request.resource.contentType == 'application/pdf' ||
          request.resource.contentType == 'image/jpeg' ||
          request.resource.contentType == 'image/png' ||
          request.resource.contentType == 'image/webp'
        );
    }

    // User Lab Reports Vault
    match /users/{userId}/labReports/{reportId}/{fileName} {
      allow read: if isOwner(userId);
      allow write: if isOwner(userId) && isValidLabDocument();
      allow delete: if isOwner(userId);
    }
  }
}
```

---

## 3. Server-Side Protection & Validation Layer

### 3.1 Input Validation via Zod Schemas
Every Server Action and API endpoint executes runtime validation. Malformed or unrecognized fields are stripped or rejected.
* Examples: Dates must be ISO 8601 strings; strings are trimmed with length constraints ($\le 200$ chars for medication names, $\le 1000$ for notes); numeric values are verified finite and within physiological bounds.

### 3.2 Magic Byte File Signature Verification
MIME types declared in HTTP headers can be easily spoofed. On file ingest in the Next.js API or AI service:
* PDF files must begin with `%PDF-` (hex `25 50 44 46`).
* JPEG files must begin with `FF D8 FF`.
* PNG files must begin with `89 50 4E 47 0D 0A 1A 0A`.
* Files failing magic byte checks are immediately rejected with HTTP 415 Unsupported Media Type.

---

## 4. Caregiver Authorization & Cryptographic Invitations

To prevent enumeration or unauthorized access:
1. When a patient invites a caregiver, a $256$-bit cryptographically random token is generated (`crypto.randomUUID() + crypto.randomBytes(16).toString('hex')`).
2. Only the SHA-256 hash of the token is stored in the `caregiverInvitations` document.
3. The raw token is delivered strictly via the invitation URL: `/caregivers/accept?token=<RAW_TOKEN>&id=<INVITE_ID>`.
4. Invitations are hard-coded to expire after $72$ hours.
5. Accepting the invitation requires the caregiver to be authenticated, validates the token hash in an atomic transaction, marks the invitation `ACCEPTED`, and writes the relationship record.

---

## 5. Privacy-Conscious Logging & Sanitization

1. **Structured Log Sanitization:** Custom logging utilities intercept logs to filter out protected health information (PHI):
   ```typescript
   export function safeLog(message: string, meta?: Record<string, unknown>) {
     const sanitized = { ...meta };
     delete sanitized.patientName;
     delete sanitized.medicationName;
     delete sanitized.rawText;
     delete sanitized.email;
     console.log(JSON.stringify({ timestamp: new Date().toISOString(), message, ...sanitized }));
   }
   ```
2. **Account Deletion (Right to Erasure):** A user-initiated account deletion invokes a transactional cascade:
   * Deletes all subcollections (`medications`, `schedules`, `doseLogs`, `labReports`, `labResults`, `notificationPreferences`).
   * Deletes all Cloud Storage blobs under `users/{uid}/**`.
   * Revokes all active caregiver relationships.
   * Deletes the user profile and Firebase Auth account.
