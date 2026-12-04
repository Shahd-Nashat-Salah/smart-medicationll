# Deployment & Operations Guide: Smart Medication Adherence Platform

**Document Version:** 1.0.0  
**Target Environments:** Vercel / Firebase App Hosting & Google Cloud Run

---

## 1. Hosting Architecture Overview

The system is architected for zero-downtime continuous deployment:

```mermaid
flowchart LR
    subgraph Edge & Web Tier
        Vercel["Next.js App Server<br/>(Vercel / Firebase App Hosting)"]
    end

    subgraph Managed Cloud Services
        Auth["Firebase Authentication"]
        Firestore["Cloud Firestore"]
        Storage["Cloud Storage"]
    end

    subgraph Private Compute Container
        CloudRun["FastAPI Worker<br/>(Google Cloud Run / Private VPC)"]
    end

    Vercel --> Auth
    Vercel --> Firestore
    Vercel --> Storage
    Vercel -->|Internal HTTPS + Secret| CloudRun
```

---

## 2. Environment Variables Matrix

| Variable Name | Environment | Description |
| :--- | :--- | :--- |
| `NEXT_PUBLIC_FIREBASE_API_KEY` | Client & Server | Public Firebase Web API Key |
| `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` | Client & Server | Firebase Auth domain (e.g. `smart-med.firebaseapp.com`) |
| `NEXT_PUBLIC_FIREBASE_PROJECT_ID` | Client & Server | Firebase Project ID |
| `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`| Client & Server | Cloud Storage bucket hostname |
| `NEXT_PUBLIC_APP_URL` | Client & Server | Fully qualified canonical domain URL |
| `FIREBASE_ADMIN_PROJECT_ID` | Server Only | GCP Project ID for Firebase Admin SDK |
| `FIREBASE_ADMIN_CLIENT_EMAIL` | Server Only | IAM Service Account email |
| `FIREBASE_ADMIN_PRIVATE_KEY` | Server Only | RSA Private Key for Admin SDK auth |
| `AI_SERVICE_URL` | Server Only | Endpoint URL for Python FastAPI container |
| `INTERNAL_SERVICE_SECRET` | Server Only | 32+ character shared HMAC token |

---

## 3. Production Build & Deployment Pipeline

### 3.1 Next.js Application Deployment (Vercel / Next.js)
```powershell
# 1. Clean install
npm ci

# 2. Typecheck verification
npx tsc --noEmit

# 3. Linter analysis
npm run lint

# 4. Production optimized bundle compilation
npm run build

# 5. Production execution
npm run start
```

### 3.2 AI Microservice Container Deployment (Google Cloud Run)
```dockerfile
# ai_service/Dockerfile
FROM python:3.13-slim

WORKDIR /app
ENV PYTHONUNBUFFERED=1

RUN apt-get update && apt-get install -y --no-install-recommends \
    tesseract-ocr \
    libgl1-mesa-glx \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY app/ ./app

EXPOSE 8000
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
```

Deploy to Cloud Run:
```bash
gcloud run deploy smart-medication-ai \
  --source ./ai_service \
  --region us-central1 \
  --allow-unauthenticated=false \
  --set-env-vars INTERNAL_SERVICE_SECRET="<YOUR_SECRET>"
```

---

## 4. Health Probes & Monitoring

* **Liveness Probe:** `GET /api/health` returns `200 OK` with JSON timestamp.
* **Readiness Probe:** Evaluates Firebase Admin token resolution and AI service connectivity.
* **Automated Rollback Strategy:** Vercel and Cloud Run preserve previous immutable deployment artifacts. If health checks fail post-deployment, traffic is routed to the prior healthy revision within 10 seconds.
