/**
 * Formats optional clinical laboratory reference bounds without emitting "undefined".
 */
export function formatReferenceRange(
  referenceLow?: number | null,
  referenceHigh?: number | null,
  unit?: string
): string {
  const hasLow = typeof referenceLow === "number" && !Number.isNaN(referenceLow);
  const hasHigh = typeof referenceHigh === "number" && !Number.isNaN(referenceHigh);
  const suffix = unit ? ` ${unit}` : "";

  if (hasLow && hasHigh) {
    return `${referenceLow} – ${referenceHigh}${suffix}`;
  }
  if (hasLow) {
    return `≥ ${referenceLow}${suffix}`;
  }
  if (hasHigh) {
    return `< ${referenceHigh}${suffix}`;
  }
  return "—";
}
