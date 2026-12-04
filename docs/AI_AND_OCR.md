# AI & OCR Document Processing Specification: Smart Medication Adherence Platform

**Document Version:** 1.0.0  
**Pipeline Classification:** Ephemeral Human-in-the-Loop Diagnostic Ingestion  
**Safety Stance:** Informational Extraction Only — Never Autonomous Clinical Decision

---

## 1. Document Ingestion & Extraction Architecture

The platform processes diagnostic laboratory reports (e.g., Quest Diagnostics, Labcorp, hospital pathology summaries) and medication packaging labels through a multi-tier pipeline designed for high accuracy and absolute clinical safety.

```mermaid
flowchart TD
    A[User Uploads Lab Document] --> B{MIME & Magic Byte Check}
    B -->|Invalid| C[Reject with HTTP 415 / User Error]
    B -->|Valid PDF or Image| D{Is Digital PDF with Text Layer?}
    
    D -->|Yes: Vector Text Found| E[Direct Text Extraction via PDF Parser]
    D -->|No: Scanned PDF / Image| F[Image Preprocessing & OCR Engine]
    
    E --> G[Canonical Text Stream]
    F --> G
    
    G --> H[Biomarker Pattern Recognizer & NLP Tokenizer]
    H --> I[Standardized Catalog Matching & Normalization]
    I --> J[Confidence Scoring & Ambiguity Detection]
    J --> K[Construct Structured Candidate JSON]
    K --> L[Store in labReports with status: PENDING_REVIEW]
    L --> M[Present Interactive Side-by-Side Review UI]
    M --> N{User Confirms & Edits}
    N -->|User Submits| O[Commit Confirmed Records to labResults Collection]
```

---

## 2. Laboratory Report Extraction Pipeline

### 2.1 Supported Document Formats
* **Digital Vector PDFs:** Common in patient portals. Text stream is extracted with 100% character fidelity.
* **Scanned PDFs & High-Resolution Images (PNG, JPEG, WebP):** Undergo image preprocessing (grayscale conversion, Otsu binarization, skew correction) before OCR.

### 2.2 Extraction Processing Phases
1. **Header Metadata Ingestion:**
   * Extraction of collection date (`collectionDate`), specimen date, and performing laboratory name (`labFacility`).
   * If ambiguous or missing, flagged explicitly as `null` with confidence `0.0`.
2. **Tabular Biomarker Row Parsing:**
   * Uses regular expression tokenizers and table layout heuristic parsers to locate:
     * **Test Name:** Raw extracted label (e.g., `"Hemoglobin A1c"`, `"Glucose, Fasting"`, `"TSH"`).
     * **Measured Value:** Numeric value (`float`) or categorical string (e.g., `"<0.01"`, `"Negative"`).
     * **Standard Unit:** Unit string (e.g., `"%"`, `"mg/dL"`, `"uIU/mL"`, `"g/dL"`).
     * **Reference Interval:** Normal bounds parsed into `referenceLow` and `referenceHigh` (e.g., `"4.0 - 5.6%"` $\rightarrow$ `low: 4.0, high: 5.6`).
     * **Flag:** Out-of-range indicator (`"H"`, `"L"`, `"HIGH"`, `"LOW"`, `"*"`).

### 2.3 Biomarker Catalog Normalization
To prevent disparate variations (e.g., "A1C", "HbA1c", "Glycated Hemoglobin") from creating fragmented trend charts, the parser maps recognized strings against a canonical catalog:

| Raw Label Aliases | Canonical Name | LOINC Code | Standard Unit | Reference Normal |
| :--- | :--- | :--- | :--- | :--- |
| `HbA1c`, `A1C`, `Glycohemoglobin` | `Hemoglobin A1c` | `4548-4` | `%` | $4.0 - 5.6\%$ |
| `Fasting Blood Glucose`, `Glucose`| `Fasting Glucose` | `1558-6` | `mg/dL` | $70 - 99\text{ mg/dL}$ |
| `Total Cholesterol`, `Cholesterol`| `Total Cholesterol` | `2093-3` | `mg/dL` | $< 200\text{ mg/dL}$ |
| `HDL`, `HDL-C`, `High Density` | `HDL Cholesterol` | `2085-9` | `mg/dL` | $> 40\text{ mg/dL}$ |
| `LDL`, `LDL-C (Calc)` | `LDL Cholesterol` | `13457-7` | `mg/dL` | $< 100\text{ mg/dL}$ |
| `Triglycerides`, `TRIG` | `Triglycerides` | `2571-8` | `mg/dL` | $< 150\text{ mg/dL}$ |
| `Creatinine`, `Serum Creatinine` | `Creatinine` | `2160-0` | `mg/dL` | $0.7 - 1.3\text{ mg/dL}$ |
| `eGFR`, `eGFR non-African Amer` | `eGFR` | `33914-3` | `mL/min/1.73m2` | $> 60\text{ mL/min}$ |
| `TSH`, `Thyroid Stimulating` | `TSH` | `3016-3` | `uIU/mL` | $0.4 - 4.0\text{ uIU/mL}$ |
| `Hemoglobin`, `HGB` | `Hemoglobin` | `718-7` | `g/dL` | $13.5 - 17.5\text{ g/dL}$ |

---

## 3. Structured Output & Candidate Schema

The AI extraction service emits structured candidates with explicit confidence scores:

```json
{
  "reportId": "rep_94827104",
  "detectedLab": "Quest Diagnostics",
  "collectionDate": "2026-10-14",
  "overallConfidence": 0.94,
  "candidates": [
    {
      "candidateId": "cand_01",
      "rawText": "HEMOGLOBIN A1c   6.1 %   4.0-5.6 %   H",
      "canonicalName": "Hemoglobin A1c",
      "numericValue": 6.1,
      "unit": "%",
      "referenceLow": 4.0,
      "referenceHigh": 5.6,
      "isOutOfRange": true,
      "confidence": 0.98,
      "ambiguities": []
    },
    {
      "candidateId": "cand_02",
      "rawText": "CHOLESTEROL, TOTAL   192   mg/dL   <200",
      "canonicalName": "Total Cholesterol",
      "numericValue": 192.0,
      "unit": "mg/dL",
      "referenceLow": null,
      "referenceHigh": 200.0,
      "isOutOfRange": false,
      "confidence": 0.95,
      "ambiguities": []
    },
    {
      "candidateId": "cand_03",
      "rawText": "VITAMIN D   28.4   ng/mL   (low confidence label)",
      "canonicalName": "Vitamin D, 25-Hydroxy",
      "numericValue": 28.4,
      "unit": "ng/mL",
      "referenceLow": 30.0,
      "referenceHigh": 100.0,
      "isOutOfRange": true,
      "confidence": 0.72,
      "ambiguities": ["Reference range deduced from adjacent column"]
    }
  ]
}
```

---

## 4. Medication Package OCR Pipeline (Assisted Data Entry)

For assisted medication creation from package photographs:
1. **Preprocessing:** Image contrast stretching and high-pass filtering.
2. **Text Detection:** Identifies bounding boxes around prominent brand text, dosage numbers, and formulation keywords.
3. **Regex Extraction Rules:**
   * Strengths: `/\b(\d+(?:\.\d+)?)\s*(mg|mcg|g|ml|iu|units)\b/i`
   * Forms: `/\b(tablet|tablets|capsule|capsules|oral suspension|solution|cream|inhaler)\b/i`
4. **Mandatory Human Confirmation:** The parsed name, strength, and form are pre-filled into the "Add Medication" wizard as editable form fields. The user must review, confirm, or modify the fields before saving.

---

## 5. Non-Negotiable Medical Safety Rules

1. **No Silent Data Invention:** If a unit or reference range is omitted or truncated on the physical lab report, the parser **never** invents or assumes a standard unit. It sets `unit: ""` and prompts the user to verify.
2. **No Diagnostic Inferences:** The OCR pipeline never emits statements such as *"Your HbA1c of 6.1% indicates you have prediabetes"* or *"Increase your Metformin dose"*. The UI solely highlights whether the value falls within the reported laboratory reference range.
3. **Raw Document Preservation:** The source document in Cloud Storage is never modified, cropped, or overwritten. The patient can inspect the exact original file at any time.
