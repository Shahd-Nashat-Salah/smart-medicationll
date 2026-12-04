/**
 * Laboratory Unit Normalization, Compatibility Validation & Trend Analytics
 * Ensures mathematically valid historical trends and source traceability (FR-08, FR-09).
 */

import type { LabResult } from "../../types/index";

interface UnitConversionSpec {
  canonicalUnit: string;
  compatibleUnits: Record<string, { toCanonical: (v: number) => number; fromCanonical: (v: number) => number }>;
}

function normalizeTestKey(testName: string): string {
  const t = testName.trim().toLowerCase();
  if (t.includes("glucose")) return "GLUCOSE";
  if (t.includes("ldl") || t.includes("hdl") || t.includes("cholesterol")) return "CHOLESTEROL";
  if (t.includes("triglyceride")) return "TRIGLYCERIDES";
  if (t.includes("creatinine")) return "CREATININE";
  if (t.includes("hba1c") || t.includes("a1c")) return "HBA1C";
  return t.toUpperCase();
}

export function normalizeLabUnitString(unit: string): string {
  const u = unit.trim();
  const lower = u.toLowerCase().replace(/\s+/g, "");
  if (lower === "mg/dl") return "mg/dL";
  if (lower === "mmol/l") return "mmol/L";
  if (lower === "umol/l" || lower === "µmol/l" || lower === "μmol/l") return "umol/L";
  if (lower === "mmol/mol") return "mmol/mol";
  if (lower === "%" || lower === "percent") return "%";
  if (lower === "u/l" || lower === "iu/l") return "U/L";
  if (lower === "meq/l") return "mEq/L";
  if (lower === "ng/ml") return "ng/mL";
  if (lower === "g/dl") return "g/dL";
  return u;
}

const CONVERSION_TABLE: Record<string, UnitConversionSpec> = {
  GLUCOSE: {
    canonicalUnit: "mg/dL",
    compatibleUnits: {
      "mg/dL": { toCanonical: (v) => v, fromCanonical: (v) => v },
      "mmol/L": { toCanonical: (v) => v * 18.0182, fromCanonical: (v) => v / 18.0182 },
    },
  },
  CHOLESTEROL: {
    canonicalUnit: "mg/dL",
    compatibleUnits: {
      "mg/dL": { toCanonical: (v) => v, fromCanonical: (v) => v },
      "mmol/L": { toCanonical: (v) => v * 38.67, fromCanonical: (v) => v / 38.67 },
    },
  },
  TRIGLYCERIDES: {
    canonicalUnit: "mg/dL",
    compatibleUnits: {
      "mg/dL": { toCanonical: (v) => v, fromCanonical: (v) => v },
      "mmol/L": { toCanonical: (v) => v * 88.57, fromCanonical: (v) => v / 88.57 },
    },
  },
  CREATININE: {
    canonicalUnit: "mg/dL",
    compatibleUnits: {
      "mg/dL": { toCanonical: (v) => v, fromCanonical: (v) => v },
      "umol/L": { toCanonical: (v) => v / 88.4, fromCanonical: (v) => v * 88.4 },
    },
  },
  HBA1C: {
    canonicalUnit: "%",
    compatibleUnits: {
      "%": { toCanonical: (v) => v, fromCanonical: (v) => v },
      "mmol/mol": {
        toCanonical: (v) => v / 10.929 + 2.15,
        fromCanonical: (v) => 10.929 * (v - 2.15),
      },
    },
  },
};

export function recomputeOutOfRange(
  numericValue: number,
  referenceLow?: number | null,
  referenceHigh?: number | null
): boolean {
  if (Number.isNaN(numericValue)) return false;
  if (typeof referenceLow === "number" && !Number.isNaN(referenceLow) && numericValue < referenceLow) {
    return true;
  }
  if (typeof referenceHigh === "number" && !Number.isNaN(referenceHigh) && numericValue > referenceHigh) {
    return true;
  }
  return false;
}

export function convertBiomarkerValue(
  testName: string,
  value: number,
  fromUnit: string,
  toUnit: string
): number | null {
  const normFrom = normalizeLabUnitString(fromUnit);
  const normTo = normalizeLabUnitString(toUnit);
  if (normFrom === normTo) return value;

  const spec = CONVERSION_TABLE[normalizeTestKey(testName)];
  if (!spec) return null;

  const fromConv = spec.compatibleUnits[normFrom];
  const toConv = spec.compatibleUnits[normTo];
  if (!fromConv || !toConv) return null;

  const canonical = fromConv.toCanonical(value);
  return Number(toConv.fromCanonical(canonical).toFixed(2));
}

export interface NormalizedTrendPoint extends LabResult {
  normalizedValue: number;
  normalizedUnit: string;
  normalizedRefLow?: number | null;
  normalizedRefHigh?: number | null;
  wasConverted: boolean;
  isCompatible: boolean;
}

export interface BiomarkerTrendAnalysis {
  testName: string;
  primaryUnit: string;
  distinctRawUnits: string[];
  hasUnconvertibleUnitConflict: boolean;
  wasNormalizedAcrossUnits: boolean;
  points: NormalizedTrendPoint[];
  latestPoint: NormalizedTrendPoint | null;
  deltaAbsolute: number | null;
  deltaPercent: number | null;
  direction: "INCREASING" | "DECREASING" | "STABLE" | "INCOMPATIBLE_UNITS" | "INSUFFICIENT_DATA";
  outOfRangeCount: number;
  warningMessage?: string;
}

export function analyzeBiomarkerTrend(
  allResults: LabResult[],
  testName: string,
  preferredUnit?: string
): BiomarkerTrendAnalysis {
  const sorted = allResults
    .filter((r) => r.testName === testName)
    .sort((a, b) => a.collectionDate.localeCompare(b.collectionDate));

  if (sorted.length === 0) {
    return {
      testName,
      primaryUnit: "",
      distinctRawUnits: [],
      hasUnconvertibleUnitConflict: false,
      wasNormalizedAcrossUnits: false,
      points: [],
      latestPoint: null,
      deltaAbsolute: null,
      deltaPercent: null,
      direction: "INSUFFICIENT_DATA",
      outOfRangeCount: 0,
    };
  }

  const distinctRawUnits = Array.from(new Set(sorted.map((r) => normalizeLabUnitString(r.unit))));
  const primaryUnit = preferredUnit
    ? normalizeLabUnitString(preferredUnit)
    : distinctRawUnits[0];

  let hasUnconvertibleUnitConflict = false;
  let wasNormalizedAcrossUnits = false;

  const points: NormalizedTrendPoint[] = sorted.map((r) => {
    const rawNormUnit = normalizeLabUnitString(r.unit);
    if (rawNormUnit === primaryUnit) {
      return {
        ...r,
        normalizedValue: r.numericValue,
        normalizedUnit: primaryUnit,
        normalizedRefLow: r.referenceLow,
        normalizedRefHigh: r.referenceHigh,
        wasConverted: false,
        isCompatible: true,
      };
    }

    const convertedVal = convertBiomarkerValue(testName, r.numericValue, rawNormUnit, primaryUnit);
    if (convertedVal === null) {
      hasUnconvertibleUnitConflict = true;
      return {
        ...r,
        normalizedValue: r.numericValue,
        normalizedUnit: rawNormUnit,
        normalizedRefLow: r.referenceLow,
        normalizedRefHigh: r.referenceHigh,
        wasConverted: false,
        isCompatible: false,
      };
    }

    wasNormalizedAcrossUnits = true;
    return {
      ...r,
      normalizedValue: convertedVal,
      normalizedUnit: primaryUnit,
      normalizedRefLow:
        typeof r.referenceLow === "number"
          ? convertBiomarkerValue(testName, r.referenceLow, rawNormUnit, primaryUnit)
          : r.referenceLow,
      normalizedRefHigh:
        typeof r.referenceHigh === "number"
          ? convertBiomarkerValue(testName, r.referenceHigh, rawNormUnit, primaryUnit)
          : r.referenceHigh,
      wasConverted: true,
      isCompatible: true,
    };
  });

  const compatiblePoints = points.filter((p) => p.isCompatible);
  const outOfRangeCount = points.filter((p) => p.isOutOfRange).length;
  const latestPoint = points[points.length - 1] || null;

  if (hasUnconvertibleUnitConflict) {
    return {
      testName,
      primaryUnit,
      distinctRawUnits,
      hasUnconvertibleUnitConflict: true,
      wasNormalizedAcrossUnits,
      points,
      latestPoint,
      deltaAbsolute: null,
      deltaPercent: null,
      direction: "INCOMPATIBLE_UNITS",
      outOfRangeCount,
      warningMessage: `Mixed incompatible units detected (${distinctRawUnits.join(
        " vs "
      )}). Trend calculation is suspended to prevent misleading clinical comparisons.`,
    };
  }

  if (compatiblePoints.length < 2) {
    return {
      testName,
      primaryUnit,
      distinctRawUnits,
      hasUnconvertibleUnitConflict: false,
      wasNormalizedAcrossUnits,
      points,
      latestPoint,
      deltaAbsolute: null,
      deltaPercent: null,
      direction: "INSUFFICIENT_DATA",
      outOfRangeCount,
    };
  }

  const prev = compatiblePoints[compatiblePoints.length - 2];
  const curr = compatiblePoints[compatiblePoints.length - 1];
  const deltaAbsolute = Number((curr.normalizedValue - prev.normalizedValue).toFixed(2));
  const deltaPercent =
    prev.normalizedValue !== 0
      ? Number(((deltaAbsolute / Math.abs(prev.normalizedValue)) * 100).toFixed(1))
      : null;

  let direction: BiomarkerTrendAnalysis["direction"] = "STABLE";
  if (Math.abs(deltaAbsolute) > Math.max(0.05, Math.abs(prev.normalizedValue) * 0.02)) {
    direction = deltaAbsolute > 0 ? "INCREASING" : "DECREASING";
  }

  return {
    testName,
    primaryUnit,
    distinctRawUnits,
    hasUnconvertibleUnitConflict: false,
    wasNormalizedAcrossUnits,
    points,
    latestPoint,
    deltaAbsolute,
    deltaPercent,
    direction,
    outOfRangeCount,
    warningMessage: wasNormalizedAcrossUnits
      ? `Values across ${distinctRawUnits.join(" and ")} were normalized into ${primaryUnit} using standard biochemical factors.`
      : undefined,
  };
}
