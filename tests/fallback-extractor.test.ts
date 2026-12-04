import { parseLabTextFallback } from "../src/lib/ai/fallback-extractor";

describe("Fallback Laboratory Extraction Engine", () => {
  const SYNTHETIC_QUEST_PANEL = `
QUEST DIAGNOSTICS - CLINICAL PATHOLOGY REPORT
Specimen Collected: 2026-10-14
Patient: DOE, JOHN (SYNTHETIC RECORD)

Test Name              In Range    Out Of Range    Reference Range    Units
HEMOGLOBIN A1c                     6.1             4.0 - 5.6          %
FASTING GLUCOSE        94                          70 - 99            mg/dL
TOTAL CHOLESTEROL      184                         <200               mg/dL
HDL CHOLESTEROL        46                          >40                mg/dL
TRIGLYCERIDES                      162             <150               mg/dL
SERUM CREATININE       0.9                         0.7 - 1.3          mg/dL
eGFR                   88                          >60                mL/min/1.73m2
TSH                    2.1                         0.4 - 4.0          uIU/mL
`;

  test("Extracts biomarkers with high confidence and detects facility", () => {
    const result = parseLabTextFallback(SYNTHETIC_QUEST_PANEL, "rep_test_01");

    expect(result.success).toBe(true);
    expect(result.detectedFacility).toBe("Quest Diagnostics");
    expect(result.collectionDate).toBe("2026-10-14");
    expect(result.candidates.length).toBeGreaterThanOrEqual(6);
    expect(result.overallConfidence).toBeGreaterThan(0.8);
  });

  test("Accurately identifies out-of-range clinical flags", () => {
    const result = parseLabTextFallback(SYNTHETIC_QUEST_PANEL, "rep_test_01");

    const a1c = result.candidates.find((c) => c.canonicalName === "Hemoglobin A1c");
    expect(a1c).toBeDefined();
    expect(a1c?.numericValue).toBe(6.1);
    expect(a1c?.unit).toBe("%");
    expect(a1c?.isOutOfRange).toBe(true);

    const glucose = result.candidates.find((c) => c.canonicalName === "Fasting Glucose");
    expect(glucose).toBeDefined();
    expect(glucose?.numericValue).toBe(94.0);
    expect(glucose?.isOutOfRange).toBe(false);

    const trig = result.candidates.find((c) => c.canonicalName === "Triglycerides");
    expect(trig).toBeDefined();
    expect(trig?.numericValue).toBe(162.0);
    expect(trig?.referenceLow).toBeNull();
    expect(trig?.referenceHigh).toBe(150);
    expect(trig?.isOutOfRange).toBe(true);

    const hdl = result.candidates.find((c) => c.canonicalName === "HDL Cholesterol");
    expect(hdl?.referenceLow).toBe(40);
    expect(hdl?.referenceHigh).toBeNull();
    expect(hdl?.isOutOfRange).toBe(false);
  });

  test("Leaves collectionDate undefined when missing and parses one-sided inequality limits", () => {
    const partialText = `
GENERAL HOSPITAL PATHOLOGY
LDL Cholesterol: 132 mg/dL (Ref < 100)
Serum Creatinine: 1.0 mg/dL (Ref >= 0.7)
`;
    const res = parseLabTextFallback(partialText, "rep_partial");
    expect(res.detectedFacility).toBe("General Hospital Pathology");
    expect(res.collectionDate).toBeUndefined();

    const ldl = res.candidates.find((c) => c.canonicalName === "LDL Cholesterol");
    expect(ldl?.referenceLow).toBeNull();
    expect(ldl?.referenceHigh).toBe(100);
    expect(ldl?.isOutOfRange).toBe(true);
  });

  test("Gracefully handles empty or unparseable input", () => {
    const emptyResult = parseLabTextFallback("", "rep_empty");
    expect(emptyResult.success).toBe(false);
    expect(emptyResult.candidates.length).toBe(0);
    expect(emptyResult.overallConfidence).toBe(0.0);
  });
});
