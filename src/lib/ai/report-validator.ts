import type { LabResult } from "../../types/index.ts";

export interface OutputValidationResult {
  valid: boolean;
  reason?: string;
}

const UNSAFE_CLAIMS_PATTERN =
  /\b(stop taking|discontinue your|increase your dose|decrease your dose|you have diabetes|diagnose you|caused by your medication)\b/i;

/**
 * Validates external LLM report explanations against verified lab measurements.
 * Rejects fabricated numeric biomarker values or unsafe prescribing/causal claims.
 */
export function validateAssistantOutput(
  candidateText: string,
  verifiedResults: LabResult[]
): OutputValidationResult {
  const trimmed = candidateText.trim();
  if (trimmed.length < 20) {
    return { valid: false, reason: "Candidate explanation too short." };
  }

  if (UNSAFE_CLAIMS_PATTERN.test(trimmed)) {
    return {
      valid: false,
      reason: "Unsafe diagnostic or dosage-altering claim detected.",
    };
  }

  // Ensure every measurement value attached to a known biomarker unit matches an actual verified value
  const verifiedNums = new Set(
    verifiedResults.map((r) => Number(r.numericValue).toString())
  );
  for (const r of verifiedResults) {
    if (typeof r.referenceLow === "number") verifiedNums.add(String(r.referenceLow));
    if (typeof r.referenceHigh === "number") verifiedNums.add(String(r.referenceHigh));
  }

  const knownUnits = Array.from(
    new Set(
      verifiedResults
        .map((r) => r.unit.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
        .filter(Boolean)
    )
  );

  if (knownUnits.length > 0) {
    const unitRegex = new RegExp(
      `(\\d+(?:\\.\\d+)?)\\s*(?:${knownUnits.join("|")})(?![a-zA-Z0-9])`,
      "gi"
    );
    let match: RegExpExecArray | null;
    while ((match = unitRegex.exec(trimmed)) !== null) {
      const mentioned = Number(match[1]);
      if (Number.isNaN(mentioned)) continue;
      const isPresent = Array.from(verifiedNums).some(
        (v) => Math.abs(Number(v) - mentioned) < 0.01
      );
      if (!isPresent) {
        return {
          valid: false,
          reason: `Unverified measurement value detected in LLM output: ${match[0]}`,
        };
      }
    }
  }

  return { valid: true };
}
