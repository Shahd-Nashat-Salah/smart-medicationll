# Firebase Setup & Infrastructure Configuration Guide

**Document Version:** 1.0.0  
**Target Platform:** Firebase (Google Cloud Platform) & Local Firebase Emulator Suite

---

## 1. Firebase Project Provisioning (Console Steps)

Follow these steps in the [Firebase Console](https://console.firebase.google.com/):

### 1.1 Create Project
1. Click **"Add project"**, name it `smart-medication-adherence` (or your chosen project ID).
2. Choose whether to enable Google Analytics (recommended off for strict zero-telemetry healthcare compliance).
3. Select Cloud Resource Location (e.g., `nam5` / `us-central` or `eur3` / `europe-west`).

### 1.2 Enable Authentication
1. Navigate to **Build > Authentication > Sign-in method**.
2. Click **Email/Password**:
   * Enable **Email/Password**.
   * Leave Email link (passwordless) disabled for MVP (enabled in future).
3. In **Settings > Authorized domains**, ensure `localhost` is listed. Add your production deployment domain (e.g., `smart-medication.vercel.app`).

### 1.3 Enable Cloud Firestore
1. Navigate to **Build > Firestore Database**.
2. Click **Create database**.
3. Select **Production mode** (Security rules will lock down all collections by default).
4. Choose your database location matching your primary region.

### 1.4 Enable Cloud Storage for Firebase
1. Navigate to **Build > Storage**.
2. Click **Get started**.
3. Select **Production mode**.
4. Configure bucket location. Default bucket name: `<project-id>.appspot.com` (or `<project-id>.firebasestorage.app`).

---

## 2. Environment Variables Configuration

Create a `.env.local` file at the root of the project using the template from `.env.example`. 

> [!CAUTION]
> Never commit `.env.local` or service account keys into Git. Verify `.gitignore` contains `.env*` and `*.json` private key patterns.

```bash
# -----------------------------------------------------------------------------
# CLIENT-SIDE ENVIRONMENT VARIABLES (EXPOSED TO BROWSER)
# -----------------------------------------------------------------------------
NEXT_PUBLIC_FIREBASE_API_KEY=AIzaSyFakePlaceholderApiKeyForDev12345
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=smart-medication-dev.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=smart-medication-dev
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=smart-medication-dev.appspot.com
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=123456789012
NEXT_PUBLIC_FIREBASE_APP_ID=1:123456789012:web:abcdef1234567890
NEXT_PUBLIC_APP_URL=http://localhost:3000

# -----------------------------------------------------------------------------
# SERVER-SIDE TRUSTED CONFIGURATION (PRIVATE TO NEXT.JS SERVER)
# -----------------------------------------------------------------------------
# Firebase Admin SDK Credentials:
# In local development, you can use Application Default Credentials or service account JSON.
FIREBASE_ADMIN_PROJECT_ID=smart-medication-dev
FIREBASE_ADMIN_CLIENT_EMAIL=firebase-adminsdk-xxxxx@smart-medication-dev.iam.gserviceaccount.com
# Format: Single-line string with escaped newlines (\n) or path to json key file
FIREBASE_ADMIN_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nMIIEvgIBADANBgkqhkiG9w0BAQEFAASCBKgwggSkAgEAAoIBAQCfakekey...\n-----END PRIVATE KEY-----\n"

# -----------------------------------------------------------------------------
# AI MICROSERVICE CONNECTION & SECURITY
# -----------------------------------------------------------------------------
AI_SERVICE_URL=http://localhost:8000
INTERNAL_SERVICE_SECRET=development-internal-shared-secret-key-32chars
```

---

## 3. Local Firebase Emulator Suite Setup

To develop and test without incurring cloud charges or needing real credentials:

### 3.1 Install Firebase CLI & Java
```powershell
npm install -g firebase-tools
# Verify Java 11+ is installed for emulator runtime:
java -version
```

### 3.2 Initialize Emulators
The project includes `firebase.json` configured with ports:
* **Auth Emulator:** `9099`
* **Firestore Emulator:** `8080`
* **Storage Emulator:** `9199`
* **Emulator UI Suite:** `4001`

### 3.3 Running Emulators
```powershell
firebase emulators:start --only auth,firestore,storage
```

When `process.env.NEXT_PUBLIC_USE_FIREBASE_EMULATOR === 'true'`, the client automatically connects to `localhost:9099`, `localhost:8080`, and `localhost:9199`.

---

## 4. Deploying Security Rules and Indexes

Deploy rules directly using the Firebase CLI:

```powershell
# Authenticate CLI
firebase login

# Select or switch project
firebase use smart-medication-dev

# Deploy Firestore Security Rules and Indexes
firebase deploy --only firestore:rules,firestore:indexes

# Deploy Cloud Storage Security Rules
firebase deploy --only storage
```

---

## 5. Storage CORS Configuration for Resumable Uploads

To enable direct browser-to-Cloud Storage uploads from `http://localhost:3000` or production web apps, apply CORS configuration via `gsutil` or Google Cloud Shell:

Create `cors.json`:
```json
[
  {
    "origin": ["http://localhost:3000", "https://smart-medication.vercel.app"],
    "method": ["GET", "PUT", "POST", "DELETE", "HEAD"],
    "maxAgeSeconds": 3600,
    "responseHeader": ["Content-Type", "Authorization", "Content-Length", "User-Agent", "x-goog-resumable"]
  }
]
```

Apply via Google Cloud CLI:
```bash
gcloud storage buckets update gs://<your-bucket-name> --cors-file=cors.json
```

---

## 6. Troubleshooting Common Issues

1. **`auth/unauthorized-domain` Error:**
   * *Resolution:* In Firebase Console > Authentication > Settings > Authorized domains, ensure your current hostname (`localhost`, `127.0.0.1`, or Vercel preview domain) is whitelisted.
2. **`Missing or insufficient permissions` Firestore Error:**
   * *Resolution:* Verify that the user is authenticated (`auth.currentUser !== null`) and that the collection path being queried matches `/users/{auth.uid}/**`.
3. **Admin SDK Private Key newline errors:**
   * *Resolution:* If using `FIREBASE_ADMIN_PRIVATE_KEY` in environment variables, ensure `\n` characters are unescaped: `key.replace(/\\n/g, '\n')`.
