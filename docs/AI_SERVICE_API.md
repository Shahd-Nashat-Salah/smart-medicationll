# AI Microservice API Specification: Python FastAPI Engine

**Document Version:** 1.0.0  
**Service Host:** FastAPI on Python 3.13 (`ai_service/`)  
**Default Port:** `8000` (Internal Private Network)  
**Security Model:** Internal Shared Secret Header (`X-Internal-Secret`)

---

## 1. Authentication & Network Topology

The AI service is an internal private compute worker. It must never be exposed directly to public internet traffic.

* **Caller:** Next.js Application Server (API Route Handlers / Server Actions).
* **Header Requirement:** All incoming requests must include:
  ```http
  X-Internal-Secret: <INTERNAL_SERVICE_SECRET>
  Content-Type: application/json (or multipart/form-data)
  ```
* Requests missing or failing the secret header are immediately rejected with `401 Unauthorized` (`{"detail": "Invalid internal service credentials"}`).

---

## 2. API Endpoints

### 2.1 Health & Diagnostics
* **Path:** `GET /health`
* **Purpose:** Heartbeat and dependency diagnostic probe for orchestrators and container health checks.
* **Authentication:** None (or internal secret optional).
* **Response:** `200 OK`
  ```json
  {
    "status": "HEALTHY",
    "service": "smart-medication-ai",
    "version": "1.0.0",
    "ocrEngines": ["pdf_direct", "tesseract_fallback"],
    "uptimeSeconds": 1420
  }
  ```

---

### 2.2 Extract Laboratory Report
* **Path:** `POST /extract/lab-report`
* **Purpose:** Ingests a laboratory report (via secure temporary signed URL or multipart file stream), executes text/OCR extraction, normalizes clinical biomarkers, and returns candidate objects.
* **Request Format:** `multipart/form-data` or `application/json`
  ```json
  {
    "reportId": "rep_94827104",
    "fileUrl": "https://storage.googleapis.com/...signed-url...",
    "preferredPanel": "AUTO_DETECT",
    "language": "en"
  }
  ```
* **Payload Constraints:**
  * Maximum file size: $10\text{MB}$ ($10,485,760$ bytes).
  * Supported MIME types: `application/pdf`, `image/jpeg`, `image/png`, `image/webp`.
  * Request timeout: $30$ seconds.

* **Success Response:** `200 OK`
  ```json
  {
    "success": true,
    "reportId": "rep_94827104",
    "detectedFacility": "Quest Diagnostics",
    "collectionDate": "2026-10-14",
    "overallConfidence": 0.94,
    "candidates": [
      {
        "candidateId": "cand_01",
        "rawText": "HEMOGLOBIN A1c   6.1 %   4.0-5.6 %   H",
        "canonicalName": "Hemoglobin A1c",
        "testCode": "4548-4",
        "numericValue": 6.1,
        "unit": "%",
        "referenceLow": 4.0,
        "referenceHigh": 5.6,
        "isOutOfRange": true,
        "confidence": 0.98,
        "ambiguities": []
      }
    ]
  }
  ```

* **Error Responses:**
  * `400 Bad Request`: Invalid file format or magic byte mismatch (`{"error": "INVALID_FILE_FORMAT"}`).
  * `413 Payload Too Large`: File exceeds $10\text{MB}$ limit.
  * `422 Unprocessable Entity`: Document text unreadable or unparseable (`{"error": "UNREADABLE_DOCUMENT"}`).
  * `504 Gateway Timeout`: OCR execution exceeded 30s threshold.

---

### 2.3 Recognize Medication Packaging
* **Path:** `POST /recognize/medication`
* **Purpose:** Performs optical character recognition on medication packaging or pill bottle labels to assist with guided medication entry.
* **Request Format:** `multipart/form-data`
  * Form field `image`: Binary image file (`image/jpeg`, `image/png`).
* **Success Response:** `200 OK`
  ```json
  {
    "success": true,
    "detectedName": "Metformin Hydrochloride",
    "detectedStrength": "500 mg",
    "detectedForm": "TABLET",
    "candidateMatches": [
      {
        "name": "Metformin HCl",
        "strength": "500 mg",
        "form": "TABLET",
        "confidence": 0.92
      }
    ],
    "disclaimer": "AI-assisted candidate recognition only. Must be confirmed by user against physical prescription."
  }
  ```

---

## 3. Development Fallback & Mock Mode

To allow seamless full-stack local development when Python or OCR libraries are not running:
1. The Next.js API layer implements an **automatic fallback extractor** (`src/lib/ai/fallback-extractor.ts`).
2. If the Python AI service at `AI_SERVICE_URL` is unreachable or times out, the fallback engine:
   * Parses basic PDF text stream using lightweight native JavaScript PDF text parser.
   * Recognizes standard high-frequency test strings (Glucose, HbA1c, Cholesterol, Creatinine).
   * Generates deterministic extraction candidates clearly labeled with `engine: "DEV_FALLBACK"`.
3. This guarantees that developers, QA engineers, and automated tests can exercise the full upload $\rightarrow$ extract $\rightarrow$ review $\rightarrow$ verify workflow out-of-the-box without requiring local Tesseract or GPU dependencies.
