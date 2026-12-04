import {
  searchMedicineCatalog,
  lookupByBarcode,
  extractPackageDraftFromOcr,
  evaluateMedicationSafety,
  findMedicineCostAlternatives,
} from "../src/lib/catalog/medicine-catalog";
import {
  normalizeLabUnitString,
  recomputeOutOfRange,
  convertBiomarkerValue,
  analyzeBiomarkerTrend,
} from "../src/lib/laboratory/analytics";
import { buildGroundedReportExplanation } from "../src/lib/ai/report-assistant";
import { validateAssistantOutput } from "../src/lib/ai/report-validator";
import { formatReferenceRange } from "../src/lib/laboratory/format";
import {
  CreateMedicationSchema,
  UpdateMedicationSchema,
  LogDoseSchema,
  UpdateProfileSchema,
  NotificationPreferencesSchema,
  ReportAssistantQuerySchema,
} from "../src/lib/validation/schemas";
import type { LabReport, LabResult, Medication } from "../src/types";

describe("Medicine Catalog, Safety & Cost Comparison Engine", () => {
  const activeWarfarin: Medication = {
    id: "med_warf",
    userId: "u1",
    name: "Marevan",
    activeIngredient: "Warfarin",
    form: "TABLET",
    strength: "5mg",
    colorTag: "#0B4F48",
    status: "ACTIVE",
    startDate: "2026-01-01",
    createdAt: "2026-01-01T00:00:00Z",
    updatedAt: "2026-01-01T00:00:00Z",
  };

  const activeGlucophage: Medication = {
    id: "med_gluco",
    userId: "u1",
    name: "Glucophage XR",
    activeIngredient: "Metformin",
    form: "TABLET",
    strength: "500mg",
    colorTag: "#0B4F48",
    status: "ACTIVE",
    startDate: "2026-01-01",
    createdAt: "2026-01-01T00:00:00Z",
    updatedAt: "2026-01-01T00:00:00Z",
  };

  test("Looks up medication accurately by EAN barcode", () => {
    const item = lookupByBarcode("6221000100011");
    expect(item).not.toBeNull();
    expect(item?.brandName).toBe("Glucophage XR");
    expect(item?.activeIngredient).toBe("Metformin");
    expect(item?.strength).toBe("500mg");
    expect(lookupByBarcode("0000000000000")).toBeNull();
  });

  test("Extracts structured package draft from OCR text", () => {
    const draft = extractPackageDraftFromOcr("GLUCOPHAGE XR 500 mg Extended Release 30 Tablets");
    expect(draft.name).toBe("Glucophage XR");
    expect(draft.activeIngredient).toBe("Metformin");
    expect(draft.strength).toMatch(/500\s*mg/i);
    expect(draft.form).toBe("TABLET");
  });

  test("Searches catalog by brand, active ingredient, or Arabic query", () => {
    const results = searchMedicineCatalog("Metformin");
    expect(results.length).toBeGreaterThanOrEqual(2);
    expect(results.some((r) => r.brandName === "Cidophage")).toBe(true);
  });

  test("Detects duplicate active ingredient across distinct brands", () => {
    const warnings = evaluateMedicationSafety(
      { name: "Cidophage", activeIngredient: "Metformin", strength: "500mg" },
      [activeGlucophage],
      "en"
    );
    expect(warnings.some((w) => w.type === "DUPLICATE_INGREDIENT" && w.severity === "HIGH")).toBe(true);
  });

  test("Detects curated drug-drug interaction risks (Warfarin + Aspirin)", () => {
    const warnings = evaluateMedicationSafety(
      { name: "Aspirin Protect", activeIngredient: "Aspirin", strength: "100mg" },
      [activeWarfarin],
      "en"
    );
    expect(warnings.some((w) => w.type === "DRUG_INTERACTION" && w.severity === "HIGH")).toBe(true);
  });

  test("Matches medicine cost alternatives strictly by strength, form & releaseType and flags stale observations", () => {
    const xrComparison = findMedicineCostAlternatives(
      {
        name: "Glucophage XR",
        activeIngredient: "Metformin",
        strength: "500mg",
        form: "TABLET",
        releaseType: "EXTENDED",
      },
      new Date("2028-01-01T00:00:00Z")
    );
    expect(xrComparison.matchedIngredient).toBe("metformin");
    expect(xrComparison.directOptions.length).toBe(1);
    expect(xrComparison.directOptions[0].brandName).toBe("Glucophage XR");
    expect(xrComparison.otherStrengthOptions.some((o) => o.brandName === "Cidophage")).toBe(true);

    const comparison = findMedicineCostAlternatives(
      {
        name: "Lipitor",
        activeIngredient: "Atorvastatin",
        strength: "20mg",
        form: "TABLET",
        releaseType: "IMMEDIATE",
      },
      new Date("2028-01-01T00:00:00Z")
    );
    expect(comparison.matchedIngredient).toBe("atorvastatin");
    expect(comparison.directOptions.length).toBeGreaterThanOrEqual(2);
    expect(comparison.directOptions.every((o) => o.strength.toLowerCase() === "20mg")).toBe(true);
    // Direct options sorted cheapest unit price first
    for (let i = 1; i < comparison.directOptions.length; i++) {
      expect(comparison.directOptions[i].pricePerUnit).toBeGreaterThanOrEqual(
        comparison.directOptions[i - 1].pricePerUnit
      );
    }
    expect(comparison.directOptions.every((o) => o.isStalePrice)).toBe(true);
  });
});

describe("Laboratory Unit Normalization & Trend Analytics", () => {
  test("Normalizes unit variants and recomputes out-of-range status", () => {
    expect(normalizeLabUnitString("mg/dl")).toBe("mg/dL");
    expect(normalizeLabUnitString("µmol/L")).toBe("umol/L");
    expect(recomputeOutOfRange(112, 70, 99)).toBe(true);
    expect(recomputeOutOfRange(85, 70, 99)).toBe(false);
    expect(recomputeOutOfRange(65, 70, null)).toBe(true);
  });

  test("Converts compatible biochemical units and rejects incompatible ones", () => {
    const glucoseMg = convertBiomarkerValue("Fasting Glucose", 5.55, "mmol/L", "mg/dL");
    expect(glucoseMg).not.toBeNull();
    expect(Math.round(glucoseMg!)).toBe(100);

    const incompatible = convertBiomarkerValue("ALT (SGPT)", 45, "U/L", "mg/dL");
    expect(incompatible).toBeNull();
  });

  test("Normalizes trend across mmol/L and mg/dL and suspends plotting on unit conflict", () => {
    const compatibleResults: LabResult[] = [
      {
        id: "r1",
        userId: "u1",
        reportId: "rep1",
        testName: "Fasting Glucose",
        numericValue: 110,
        unit: "mg/dL",
        referenceLow: 70,
        referenceHigh: 99,
        isOutOfRange: true,
        collectionDate: "2026-08-01",
        verifiedAt: "2026-08-01T10:00:00Z",
      },
      {
        id: "r2",
        userId: "u1",
        reportId: "rep2",
        testName: "Fasting Glucose",
        numericValue: 5.0,
        unit: "mmol/L",
        referenceLow: 3.9,
        referenceHigh: 5.5,
        isOutOfRange: false,
        collectionDate: "2026-09-01",
        verifiedAt: "2026-09-01T10:00:00Z",
      },
    ];

    const analysis = analyzeBiomarkerTrend(compatibleResults, "Fasting Glucose", "mg/dL");
    expect(analysis.hasUnconvertibleUnitConflict).toBe(false);
    expect(analysis.wasNormalizedAcrossUnits).toBe(true);
    expect(analysis.direction).toBe("DECREASING");
    expect(analysis.deltaAbsolute).toBeLessThan(0);

    const conflictedResults: LabResult[] = [
      {
        id: "r3",
        userId: "u1",
        reportId: "rep3",
        testName: "Custom Enzyme",
        numericValue: 40,
        unit: "U/L",
        isOutOfRange: false,
        collectionDate: "2026-08-01",
        verifiedAt: "2026-08-01T10:00:00Z",
      },
      {
        id: "r4",
        userId: "u1",
        reportId: "rep4",
        testName: "Custom Enzyme",
        numericValue: 2.1,
        unit: "mg/dL",
        isOutOfRange: false,
        collectionDate: "2026-09-01",
        verifiedAt: "2026-09-01T10:00:00Z",
      },
    ];

    const suspended = analyzeBiomarkerTrend(conflictedResults, "Custom Enzyme");
    expect(suspended.hasUnconvertibleUnitConflict).toBe(true);
    expect(suspended.direction).toBe("INCOMPATIBLE_UNITS");
    expect(suspended.deltaAbsolute).toBeNull();
  });
});

describe("Grounded AI Report Assistant", () => {
  const sampleReport: LabReport = {
    id: "rep_1",
    userId: "u1",
    fileName: "cmp_panel.pdf",
    fileSize: 102400,
    mimeType: "application/pdf",
    storagePath: "labReports/u1/rep_1/cmp_panel.pdf",
    collectionDate: "2026-09-18",
    labFacility: "Al-Mokhtabar Lab",
    status: "VERIFIED",
    uploadedAt: "2026-09-18T12:00:00Z",
  };

  const sampleResults: LabResult[] = [
    {
      id: "res_1",
      userId: "u1",
      reportId: "rep_1",
      testName: "Fasting Glucose",
      numericValue: 112,
      unit: "mg/dL",
      referenceLow: 70,
      referenceHigh: 99,
      isOutOfRange: true,
      collectionDate: "2026-09-18",
      verifiedAt: "2026-09-18T12:05:00Z",
    },
    {
      id: "res_2",
      userId: "u1",
      reportId: "rep_1",
      testName: "Vitamin B12",
      numericValue: 420,
      unit: "pg/mL",
      isOutOfRange: false,
      collectionDate: "2026-09-18",
      verifiedAt: "2026-09-18T12:05:00Z",
    },
  ];

  test("Generates strictly grounded citations and flags missing reference bounds", () => {
    const reply = buildGroundedReportExplanation(sampleReport, sampleResults, "Why is my Glucose high?", "en");
    expect(reply.citations.length).toBe(2);
    expect(reply.highlights.length).toBeGreaterThanOrEqual(1);
    expect(reply.highlights[0].citation.valueLabel).toBe("112 mg/dL");
    expect(reply.missingContextWarnings.some((w) => w.includes("Vitamin B12"))).toBe(true);
    expect(reply.disclaimer.toLowerCase()).toContain("never diagnoses conditions");
  });

  test("Supports Arabic grounded explanations cleanly", () => {
    const replyAr = buildGroundedReportExplanation(sampleReport, sampleResults, undefined, "ar");
    expect(replyAr.summary).toContain("Al-Mokhtabar Lab");
    expect(replyAr.citations.length).toBe(2);
    expect(replyAr.disclaimer).toContain("للأغراض التثقيفية فقط");
  });

  test("Validates LLM output against verified measurements and rejects hallucinations or prescribing advice", () => {
    expect(
      validateAssistantOutput(
        "Your verified Fasting Glucose result is 112 mg/dL, above the lab reference range of 70 to 99 mg/dL. Please review this with your doctor.",
        sampleResults
      ).valid
    ).toBe(true);

    const hallucinated = validateAssistantOutput(
      "Your Fasting Glucose is 189 mg/dL today, indicating progression.",
      sampleResults
    );
    expect(hallucinated.valid).toBe(false);

    const unsafeAdvice = validateAssistantOutput(
      "You should discontinue your medication because Fasting Glucose is 112 mg/dL.",
      sampleResults
    );
    expect(unsafeAdvice.valid).toBe(false);
  });

  test("Formats partial and null reference ranges without emitting undefined", () => {
    expect(formatReferenceRange(undefined, 100, "mg/dL")).toBe("< 100 mg/dL");
    expect(formatReferenceRange(40, null)).toBe("≥ 40");
    expect(formatReferenceRange(null, undefined)).toBe("—");
    expect(formatReferenceRange(70, 99, "mg/dL")).not.toContain("undefined");
  });
});

describe("Extended Zod Validation Schemas", () => {
  test("Supports PAUSED medication status and BARCODE source tracking", () => {
    const createRes = CreateMedicationSchema.safeParse({
      name: "Glucophage XR",
      activeIngredient: "Metformin",
      catalogId: "cat_glucophage_xr_500",
      form: "TABLET",
      strength: "500mg",
      sourceOfEntry: "BARCODE",
      startDate: "2026-09-01",
      endDate: "2026-12-31",
      schedule: {
        frequencyType: "SPECIFIC_DAYS",
        daysOfWeek: [1, 3, 5],
        doseTimes: ["08:00"],
        dosageQuantity: "1 tablet",
      },
    });
    expect(createRes.success).toBe(true);

    const updateRes = UpdateMedicationSchema.safeParse({
      id: "med_1",
      status: "PAUSED",
    });
    expect(updateRes.success).toBe(true);

    const unconfirmedDose = LogDoseSchema.safeParse({
      medicationId: "med_1",
      scheduleId: "sched_1",
      medicationName: "Glucophage XR",
      scheduledTime: "08:00",
      scheduledDate: "2026-09-20",
      status: "UNCONFIRMED",
    });
    expect(unconfirmedDose.success).toBe(true);
  });

  test("Validates profile, notification preferences, and assistant query schemas", () => {
    expect(
      UpdateProfileSchema.safeParse({
        displayName: "Eleanor Vance",
        timeZone: "Africa/Cairo",
        emergencyContact: "Sarah",
        emergencyPhone: "+201000000000",
      }).success
    ).toBe(true);

    expect(
      NotificationPreferencesSchema.safeParse({
        enableInApp: true,
        enableWebPush: false,
        reminderLeadMinutes: 15,
        missedDoseEscalationMinutes: 60,
        notifyCaregiverOnMissed: true,
        quietHoursStart: "22:00",
        quietHoursEnd: "07:00",
        privacyMaskContent: true,
      }).success
    ).toBe(true);

    expect(
      ReportAssistantQuerySchema.safeParse({
        question: "Explain HbA1c",
        lang: "en",
      }).success
    ).toBe(true);
  });
});
