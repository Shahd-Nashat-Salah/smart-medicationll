/**
 * Fallback & Deterministic Laboratory Report Parser
 * Smart Medication Adherence Platform
 * 
 * Provides built-in extraction when the Python microservice is offline or for local/CI environments.
 */

import type { BiomarkerCandidate } from "../../types/index.ts";

interface FallbackExtractionResult {
  success: boolean;
  reportId: string;
  detectedFacility?: string;
  collectionDate?: string;
  overallConfidence: number;
  candidates: BiomarkerCandidate[];
  engine: "PYTHON_SERVICE" | "NATIVE_FALLBACK";
}

interface CanonicalDefinition {
  canonicalName: string;
  testCode: string;
  pattern: RegExp;
  defaultUnit: string;
  refLow?: number | null;
  refHigh?: number | null;
}

const CANONICAL_CATALOG: CanonicalDefinition[] = [
  {
    canonicalName: "Hemoglobin A1c",
    testCode: "4548-4",
    pattern: /(?:hemoglobin\s+a1c|hba1c|glycohemoglobin|a1c)/i,
    defaultUnit: "%",
    refLow: 4.0,
    refHigh: 5.6,
  },
  {
    canonicalName: "Fasting Glucose",
    testCode: "1558-6",
    pattern: /(?:fasting\s+blood\s+glucose|fasting\s+glucose|glucose,\s+serum|glucose)/i,
    defaultUnit: "mg/dL",
    refLow: 70.0,
    refHigh: 99.0,
  },
  {
    canonicalName: "HDL Cholesterol",
    testCode: "2085-9",
    pattern: /(?:hdl\s+cholesterol|hdl-c|high\s+density\s+lipoprotein)/i,
    defaultUnit: "mg/dL",
    refLow: 40.0,
    refHigh: null,
  },
  {
    canonicalName: "LDL Cholesterol",
    testCode: "13457-7",
    pattern: /(?:ldl\s+cholesterol|ldl-c(?:\s*\(calc\))?|low\s+density\s+lipoprotein)/i,
    defaultUnit: "mg/dL",
    refLow: null,
    refHigh: 100.0,
  },
  {
    canonicalName: "Total Cholesterol",
    testCode: "2093-3",
    pattern: /(?:total\s+cholesterol|cholesterol,\s+total|cholesterol)/i,
    defaultUnit: "mg/dL",
    refLow: null,
    refHigh: 200.0,
  },
  {
    canonicalName: "Triglycerides",
    testCode: "2571-8",
    pattern: /(?:triglycerides|triglyceride|trig)/i,
    defaultUnit: "mg/dL",
    refLow: null,
    refHigh: 150.0,
  },
  {
    canonicalName: "Serum Creatinine",
    testCode: "2160-0",
    pattern: /(?:serum\s+creatinine|creatinine,\s+serum|creatinine)/i,
    defaultUnit: "mg/dL",
    refLow: 0.7,
    refHigh: 1.3,
  },
  {
    canonicalName: "eGFR",
    testCode: "33914-3",
    pattern: /(?:egfr|estimated\s+gfr|egfr\s+non-african\s+amer)/i,
    defaultUnit: "mL/min/1.73m2",
    refLow: 60.0,
    refHigh: null,
  },
  {
    canonicalName: "TSH",
    testCode: "3016-3",
    pattern: /(?:tsh|thyroid\s+stimulating\s+hormone)/i,
    defaultUnit: "uIU/mL",
    refLow: 0.4,
    refHigh: 4.0,
  },
  {
    canonicalName: "Total Hemoglobin",
    testCode: "718-7",
    pattern: /(?:hemoglobin|hgb|total\s+hemoglobin)/i,
    defaultUnit: "g/dL",
    refLow: 13.5,
    refHigh: 17.5,
  },
];

function extractFacility(text: string): string | undefined {
  const lower = text.toLowerCase();
  if (lower.includes("quest diagnostics")) return "Quest Diagnostics";
  if (lower.includes("labcorp") || lower.includes("laboratory corporation")) return "LabCorp";
  if (lower.includes("mayo clinic")) return "Mayo Clinic Laboratories";
  if (lower.includes("general hospital")) return "General Hospital Pathology";
  return undefined;
}

function extractCollectionDate(text: string): string | undefined {
  // Matches 2026-10-14 or 10/14/2026
  const isoMatch = text.match(/\b(20\d{2})[-/](0[1-9]|1[0-2])[-/](0[1-9]|[12]\d|3[01])\b/);
  if (isoMatch) {
    return `${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}`;
  }
  const usMatch = text.match(/\b(0[1-9]|1[0-2])\/(0[1-9]|[12]\d|3[01])\/(20\d{2})\b/);
  if (usMatch) {
    return `${usMatch[3]}-${usMatch[1]}-${usMatch[2]}`;
  }
  return undefined;
}

export function parseLabTextFallback(rawText: string, reportId: string): FallbackExtractionResult {
  const lines = rawText.split(/\r?\n/);
  const candidates: BiomarkerCandidate[] = [];
  let count = 1;

  const facility = extractFacility(rawText);
  const collectionDate = extractCollectionDate(rawText);

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.length < 5) continue;

    for (const item of CANONICAL_CATALOG) {
      const match = trimmed.match(item.pattern);
      if (!match) continue;

      const postMatch = trimmed.slice(match.index! + match[0].length);
      const numMatch = postMatch.match(/[:\s]+([<>]=?)?\s*(\d+(?:\.\d+)?)/);
      if (!numMatch) continue;

      const numVal = parseFloat(numMatch[2]);
      if (isNaN(numVal)) continue;

      const afterValue = postMatch.slice(numMatch.index! + numMatch[0].length);

      // Extract unit
      let unit = item.defaultUnit;
      const unitMatch = postMatch.match(/\b(mg\/dL|mmol\/L|%|uIU\/mL|mL\/min(?:\/1\.73m2)?|g\/dL|ng\/mL)\b/i);
      if (unitMatch) {
        unit = unitMatch[1];
      }

      // Check range (dashed A-B first, then one-sided inequality <X / <=X / >Y / >=Y)
      let refLow = item.refLow ?? null;
      let refHigh = item.refHigh ?? null;
      const rangeMatch = afterValue.match(/(\d+(?:\.\d+)?)\s*-\s*(\d+(?:\.\d+)?)/);
      const ineqMatch = !rangeMatch
        ? afterValue.match(/(<=|<|>=|>)\s*(\d+(?:\.\d+)?)/)
        : null;
      if (rangeMatch) {
        refLow = parseFloat(rangeMatch[1]);
        refHigh = parseFloat(rangeMatch[2]);
      } else if (ineqMatch) {
        const op = ineqMatch[1];
        const bound = parseFloat(ineqMatch[2]);
        if (op.startsWith("<")) {
          refLow = null;
          refHigh = bound;
        } else {
          refLow = bound;
          refHigh = null;
        }
      }

      let isOut = false;
      if (refLow !== null && numVal < refLow) isOut = true;
      if (refHigh !== null && numVal > refHigh) isOut = true;

      let confidence = 0.95;
      const ambiguities: string[] = [];
      if (!unitMatch) {
        confidence -= 0.1;
        ambiguities.push("Unit inferred from standard catalog");
      }
      if (!rangeMatch && !ineqMatch && (refLow !== null || refHigh !== null)) {
        confidence -= 0.05;
        ambiguities.push("Reference range derived from standard catalog");
      }

      candidates.push({
        candidateId: `cand_${String(count).padStart(2, "0")}`,
        rawText: trimmed,
        canonicalName: item.canonicalName,
        testCode: item.testCode,
        numericValue: numVal,
        unit,
        referenceLow: refLow,
        referenceHigh: refHigh,
        isOutOfRange: isOut,
        confidence: Math.round(confidence * 100) / 100,
        ambiguities,
      });

      count++;
      break;
    }
  }

  const overallConfidence =
    candidates.length > 0
      ? Math.round((candidates.reduce((sum, c) => sum + c.confidence, 0) / candidates.length) * 100) / 100
      : 0.0;

  return {
    success: candidates.length > 0,
    reportId,
    detectedFacility: facility,
    collectionDate,
    overallConfidence,
    candidates,
    engine: "NATIVE_FALLBACK",
  };
}
