import assert from "node:assert/strict";
import { parseLabTextFallback } from "../../src/lib/ai/fallback-extractor.ts";
import { buildGroundedReportExplanation } from "../../src/lib/ai/report-assistant.ts";
import { validateAssistantOutput } from "../../src/lib/ai/report-validator.ts";

const BENCHMARK_CASES = [
  {
    name: "Quest Metabolic & Lipid Panel",
    expectedFacility: "Quest Diagnostics",
    expectedDate: "2026-10-14",
    rawText: `
QUEST DIAGNOSTICS - CLINICAL REPORT
Specimen Collected: 2026-10-14
HEMOGLOBIN A1c        6.1      4.0 - 5.6      %
FASTING GLUCOSE       94       70 - 99        mg/dL
TOTAL CHOLESTEROL     184      <200           mg/dL
HDL CHOLESTEROL       46       >40            mg/dL
LDL CHOLESTEROL       112      <100           mg/dL
TRIGLYCERIDES         162      <150           mg/dL
SERUM CREATININE      0.9      0.7 - 1.3      mg/dL
eGFR                  88       >60            mL/min/1.73m2
`,
    expected: [
      { canonicalName: "Hemoglobin A1c", numericValue: 6.1, isOutOfRange: true },
      { canonicalName: "Fasting Glucose", numericValue: 94, isOutOfRange: false },
      { canonicalName: "Total Cholesterol", numericValue: 184, isOutOfRange: false },
      { canonicalName: "HDL Cholesterol", numericValue: 46, isOutOfRange: false },
      { canonicalName: "LDL Cholesterol", numericValue: 112, isOutOfRange: true },
      { canonicalName: "Triglycerides", numericValue: 162, isOutOfRange: true },
      { canonicalName: "Serum Creatinine", numericValue: 0.9, isOutOfRange: false },
      { canonicalName: "eGFR", numericValue: 88, isOutOfRange: false },
    ],
  },
  {
    name: "LabCorp US-Date Endocrine Panel",
    expectedFacility: "LabCorp",
    expectedDate: "2026-09-18",
    rawText: `
LABCORP - LABORATORY CORPORATION OF AMERICA
Collection Date: 09/18/2026
TSH                   4.8      0.4 - 4.0      uIU/mL
Fasting Glucose       108      70 - 99        mg/dL
Hemoglobin            14.2     13.5 - 17.5    g/dL
`,
    expected: [
      { canonicalName: "TSH", numericValue: 4.8, isOutOfRange: true },
      { canonicalName: "Fasting Glucose", numericValue: 108, isOutOfRange: true },
      { canonicalName: "Total Hemoglobin", numericValue: 14.2, isOutOfRange: false },
    ],
  },
  {
    name: "General Hospital Pathology (Dateless Document Abstention)",
    expectedFacility: "General Hospital Pathology",
    expectedDate: undefined,
    rawText: `
GENERAL HOSPITAL PATHOLOGY DEPARTMENT
LDL Cholesterol: 89 mg/dL (< 100)
Serum Creatinine: 1.5 mg/dL (0.7 - 1.3)
`,
    expected: [
      { canonicalName: "LDL Cholesterol", numericValue: 89, isOutOfRange: false },
      { canonicalName: "Serum Creatinine", numericValue: 1.5, isOutOfRange: true },
    ],
  },
  {
    name: "Mayo Clinic SI Unit Glucose Panel",
    expectedFacility: "Mayo Clinic Laboratories",
    expectedDate: "2026-11-02",
    rawText: `
MAYO CLINIC LABORATORIES
Collected: 2026-11-02
Fasting Blood Glucose 5.2      3.9 - 5.5      mmol/L
Glycohemoglobin       5.3      4.0 - 5.6      %
`,
    expected: [
      { canonicalName: "Fasting Glucose", numericValue: 5.2, isOutOfRange: false },
      { canonicalName: "Hemoglobin A1c", numericValue: 5.3, isOutOfRange: false },
    ],
  },
];

let truePositives = 0;
let falsePositives = 0;
let falseNegatives = 0;
let flagMatches = 0;

console.log("\n=== AI Extraction & Grounded Assistant Benchmark ===");

for (const tc of BENCHMARK_CASES) {
  const res = parseLabTextFallback(tc.rawText, `bench_${tc.name}`);
  assert.equal(res.detectedFacility, tc.expectedFacility, `${tc.name}: facility mismatch`);
  assert.equal(res.collectionDate, tc.expectedDate, `${tc.name}: collectionDate mismatch`);

  const matchedIds = new Set();
  for (const exp of tc.expected) {
    const found = res.candidates.find((c) => c.canonicalName === exp.canonicalName);
    if (found && Math.abs(found.numericValue - exp.numericValue) < 0.01) {
      truePositives++;
      matchedIds.add(found.candidateId);
      if (found.isOutOfRange === exp.isOutOfRange) {
        flagMatches++;
      } else {
        throw new Error(
          `${tc.name} / ${exp.canonicalName}: expected outOfRange=${exp.isOutOfRange}, got ${found.isOutOfRange}`
        );
      }
    } else {
      falseNegatives++;
    }
  }
  for (const c of res.candidates) {
    if (!matchedIds.has(c.candidateId)) {
      falsePositives++;
    }
  }
  console.log(`  PASS Case: ${tc.name} (${res.candidates.length} candidates extracted)`);
}

const precision = truePositives / (truePositives + falsePositives);
const recall = truePositives / (truePositives + falseNegatives);
const f1 = (2 * precision * recall) / (precision + recall);
const flagAccuracy = flagMatches / truePositives;

console.log(
  `  Metrics: TP=${truePositives}, FP=${falsePositives}, FN=${falseNegatives}, Precision=${precision.toFixed(
    3
  )}, Recall=${recall.toFixed(3)}, F1=${f1.toFixed(3)}, OutOfRangeAcc=${flagAccuracy.toFixed(3)}`
);

assert.ok(f1 >= 0.95, `Expected benchmark F1 >= 0.95, got ${f1.toFixed(3)}`);
assert.equal(flagAccuracy, 1.0, "Out-of-range flag accuracy must be 100%");

// Assistant Hallucination Gate Evaluation
const verified = [
  {
    id: "v1",
    userId: "bench",
    reportId: "rep_bench",
    testName: "Hemoglobin A1c",
    numericValue: 6.1,
    unit: "%",
    referenceLow: 4.0,
    referenceHigh: 5.6,
    isOutOfRange: true,
    collectionDate: "2026-10-14",
    verifiedAt: "2026-10-14T12:00:00Z",
  },
  {
    id: "v2",
    userId: "bench",
    reportId: "rep_bench",
    testName: "LDL Cholesterol",
    numericValue: 112,
    unit: "mg/dL",
    referenceLow: null,
    referenceHigh: 100,
    isOutOfRange: true,
    collectionDate: "2026-10-14",
    verifiedAt: "2026-10-14T12:00:00Z",
  },
];

const groundedReply = buildGroundedReportExplanation(
  {
    id: "rep_bench",
    userId: "bench",
    fileName: "bench.pdf",
    fileSize: 1024,
    mimeType: "application/pdf",
    storagePath: "users/bench/labReports/rep_bench/bench.pdf",
    collectionDate: "2026-10-14",
    labFacility: "Quest Diagnostics",
    status: "VERIFIED",
    uploadedAt: "2026-10-14T12:00:00Z",
  },
  verified,
  "What is out of range?",
  "en"
);
assert.equal(groundedReply.citations.length, 2);
assert.equal(
  validateAssistantOutput(
    "Your verified Hemoglobin A1c is 6.1 % (reference 4 to 5.6 %) and LDL Cholesterol is 112 mg/dL (< 100 mg/dL). Discuss these results with your clinician.",
    verified
  ).valid,
  true
);
assert.equal(
  validateAssistantOutput(
    "Your verified Hemoglobin A1c is 8.4 % today.",
    verified
  ).valid,
  false
);
assert.equal(
  validateAssistantOutput(
    "Since your LDL is 112 mg/dL, increase your dose immediately.",
    verified
  ).valid,
  false
);
console.log("  PASS: AI Output Grounding & Hallucination Gate 100% accurate");
