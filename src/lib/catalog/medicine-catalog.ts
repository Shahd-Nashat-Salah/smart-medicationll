/**
 * Curated Pharmaceutical Catalog, Safety Checker & Dated Cost Comparison Engine
 * Pure TypeScript domain service aligned with FR-11, FR-12, and FR-15.
 */

import type {
  InteractionReference,
  Medication,
  MedicationCatalogItem,
  MedicationForm,
  MedicinePrice,
  SafetyWarning,
} from "../../types/index";

export const MEDICATION_CATALOG: MedicationCatalogItem[] = [
  {
    catalogId: "cat_glucophage_xr_500",
    brandName: "Glucophage XR",
    arabicBrandName: "جلوكوفاج إكس آر",
    genericName: "Metformin HCl Extended Release",
    activeIngredient: "Metformin",
    arabicActiveIngredient: "ميتفورمين",
    strength: "500mg",
    form: "TABLET",
    releaseType: "EXTENDED",
    barcodes: ["6221000100011", "3582910045012"],
    therapeuticClass: "Biguanide Antidiabetic",
    source: "Curated National Formulary (EDA Reference)",
    updatedAt: "2026-09-01",
  },
  {
    catalogId: "cat_glucophage_1000",
    brandName: "Glucophage",
    arabicBrandName: "جلوكوفاج",
    genericName: "Metformin HCl",
    activeIngredient: "Metformin",
    arabicActiveIngredient: "ميتفورمين",
    strength: "1000mg",
    form: "TABLET",
    releaseType: "IMMEDIATE",
    barcodes: ["6221000100028"],
    therapeuticClass: "Biguanide Antidiabetic",
    source: "Curated National Formulary (EDA Reference)",
    updatedAt: "2026-09-01",
  },
  {
    catalogId: "cat_cidophage_500",
    brandName: "Cidophage",
    arabicBrandName: "سيدوفاج",
    genericName: "Metformin HCl",
    activeIngredient: "Metformin",
    arabicActiveIngredient: "ميتفورمين",
    strength: "500mg",
    form: "TABLET",
    releaseType: "IMMEDIATE",
    barcodes: ["6221000100035"],
    therapeuticClass: "Biguanide Antidiabetic",
    source: "Curated National Formulary (EDA Reference)",
    updatedAt: "2026-09-01",
  },
  {
    catalogId: "cat_amaryl_2",
    brandName: "Amaryl",
    arabicBrandName: "أماريل",
    genericName: "Glimepiride",
    activeIngredient: "Glimepiride",
    arabicActiveIngredient: "جليميبيريد",
    strength: "2mg",
    form: "TABLET",
    releaseType: "IMMEDIATE",
    barcodes: ["6221000100042"],
    therapeuticClass: "Sulfonylurea Antidiabetic",
    source: "Curated National Formulary (EDA Reference)",
    updatedAt: "2026-09-01",
  },
  {
    catalogId: "cat_zestril_10",
    brandName: "Zestril",
    arabicBrandName: "زيستريل",
    genericName: "Lisinopril",
    activeIngredient: "Lisinopril",
    arabicActiveIngredient: "ليزينوبريل",
    strength: "10mg",
    form: "TABLET",
    releaseType: "IMMEDIATE",
    barcodes: ["6221000100059"],
    therapeuticClass: "ACE Inhibitor",
    source: "Curated National Formulary (EDA Reference)",
    updatedAt: "2026-09-01",
  },
  {
    catalogId: "cat_sinopril_10",
    brandName: "Sinopril",
    arabicBrandName: "سينوبريل",
    genericName: "Lisinopril",
    activeIngredient: "Lisinopril",
    arabicActiveIngredient: "ليزينوبريل",
    strength: "10mg",
    form: "TABLET",
    releaseType: "IMMEDIATE",
    barcodes: ["6221000100066"],
    therapeuticClass: "ACE Inhibitor",
    source: "Curated National Formulary (EDA Reference)",
    updatedAt: "2026-09-01",
  },
  {
    catalogId: "cat_lipitor_20",
    brandName: "Lipitor",
    arabicBrandName: "ليبيتور",
    genericName: "Atorvastatin Calcium",
    activeIngredient: "Atorvastatin",
    arabicActiveIngredient: "أتورفاستاتين",
    strength: "20mg",
    form: "TABLET",
    releaseType: "IMMEDIATE",
    barcodes: ["6221000100073"],
    therapeuticClass: "HMG-CoA Reductase Inhibitor (Statin)",
    source: "Curated National Formulary (EDA Reference)",
    updatedAt: "2026-09-01",
  },
  {
    catalogId: "cat_ator_20",
    brandName: "Ator",
    arabicBrandName: "أتور",
    genericName: "Atorvastatin Calcium",
    activeIngredient: "Atorvastatin",
    arabicActiveIngredient: "أتورفاستاتين",
    strength: "20mg",
    form: "TABLET",
    releaseType: "IMMEDIATE",
    barcodes: ["6221000100080"],
    therapeuticClass: "HMG-CoA Reductase Inhibitor (Statin)",
    source: "Curated National Formulary (EDA Reference)",
    updatedAt: "2026-09-01",
  },
  {
    catalogId: "cat_norvasc_5",
    brandName: "Norvasc",
    arabicBrandName: "نورفاسك",
    genericName: "Amlodipine Besylate",
    activeIngredient: "Amlodipine",
    arabicActiveIngredient: "أملوديبين",
    strength: "5mg",
    form: "TABLET",
    releaseType: "IMMEDIATE",
    barcodes: ["6221000100097"],
    therapeuticClass: "Calcium Channel Blocker",
    source: "Curated National Formulary (EDA Reference)",
    updatedAt: "2026-09-01",
  },
  {
    catalogId: "cat_concor_5",
    brandName: "Concor",
    arabicBrandName: "كونكور",
    genericName: "Bisoprolol Fumarate",
    activeIngredient: "Bisoprolol",
    arabicActiveIngredient: "بيسوبرولول",
    strength: "5mg",
    form: "TABLET",
    releaseType: "IMMEDIATE",
    barcodes: ["6221000100103"],
    therapeuticClass: "Selective Beta-Blocker",
    source: "Curated National Formulary (EDA Reference)",
    updatedAt: "2026-09-01",
  },
  {
    catalogId: "cat_plavix_75",
    brandName: "Plavix",
    arabicBrandName: "بلافيكس",
    genericName: "Clopidogrel Bisulfate",
    activeIngredient: "Clopidogrel",
    arabicActiveIngredient: "كلوبيدوجريل",
    strength: "75mg",
    form: "TABLET",
    releaseType: "IMMEDIATE",
    barcodes: ["6221000100110"],
    therapeuticClass: "Antiplatelet Agent",
    source: "Curated National Formulary (EDA Reference)",
    updatedAt: "2026-09-01",
  },
  {
    catalogId: "cat_losec_20",
    brandName: "Losec MUPS",
    arabicBrandName: "لوسيك",
    genericName: "Omeprazole Magnesium",
    activeIngredient: "Omeprazole",
    arabicActiveIngredient: "أوميبرازول",
    strength: "20mg",
    form: "TABLET",
    releaseType: "DELAYED",
    barcodes: ["6221000100127"],
    therapeuticClass: "Proton Pump Inhibitor",
    source: "Curated National Formulary (EDA Reference)",
    updatedAt: "2026-09-01",
  },
  {
    catalogId: "cat_marevan_5",
    brandName: "Marevan",
    arabicBrandName: "ماريفان",
    genericName: "Warfarin Sodium",
    activeIngredient: "Warfarin",
    arabicActiveIngredient: "وارفارين",
    strength: "5mg",
    form: "TABLET",
    releaseType: "IMMEDIATE",
    barcodes: ["6221000100134"],
    therapeuticClass: "Vitamin K Antagonist Anticoagulant",
    source: "Curated National Formulary (EDA Reference)",
    updatedAt: "2026-09-01",
  },
  {
    catalogId: "cat_aspocid_75",
    brandName: "Aspocid",
    arabicBrandName: "أسبوسيد",
    genericName: "Acetylsalicylic Acid (Aspirin)",
    activeIngredient: "Aspirin",
    arabicActiveIngredient: "أسبرين",
    strength: "75mg",
    form: "TABLET",
    releaseType: "DELAYED",
    barcodes: ["6221000100141"],
    therapeuticClass: "Antiplatelet / NSAID",
    source: "Curated National Formulary (EDA Reference)",
    updatedAt: "2026-09-01",
  },
  {
    catalogId: "cat_brufen_400",
    brandName: "Brufen",
    arabicBrandName: "بروفين",
    genericName: "Ibuprofen",
    activeIngredient: "Ibuprofen",
    arabicActiveIngredient: "إيبوبروفين",
    strength: "400mg",
    form: "TABLET",
    releaseType: "IMMEDIATE",
    barcodes: ["6221000100158"],
    therapeuticClass: "NSAID Analgesic",
    source: "Curated National Formulary (EDA Reference)",
    updatedAt: "2026-09-01",
  },
  {
    catalogId: "cat_panadol_500",
    brandName: "Panadol Advance",
    arabicBrandName: "بنادول أدفانس",
    genericName: "Paracetamol (Acetaminophen)",
    activeIngredient: "Paracetamol",
    arabicActiveIngredient: "باراسيتامول",
    strength: "500mg",
    form: "TABLET",
    releaseType: "IMMEDIATE",
    barcodes: ["6221000100165"],
    therapeuticClass: "Analgesic / Antipyretic",
    source: "Curated National Formulary (EDA Reference)",
    updatedAt: "2026-09-01",
  },
  {
    catalogId: "cat_eltroxin_50",
    brandName: "Eltroxin",
    arabicBrandName: "إلتروكسين",
    genericName: "Levothyroxine Sodium",
    activeIngredient: "Levothyroxine",
    arabicActiveIngredient: "ليفوثيروكسين",
    strength: "50mcg",
    form: "TABLET",
    releaseType: "IMMEDIATE",
    barcodes: ["6221000100172"],
    therapeuticClass: "Thyroid Hormone",
    source: "Curated National Formulary (EDA Reference)",
    updatedAt: "2026-09-01",
  },
  {
    catalogId: "cat_cozaar_50",
    brandName: "Cozaar",
    arabicBrandName: "كوزار",
    genericName: "Losartan Potassium",
    activeIngredient: "Losartan",
    arabicActiveIngredient: "لوسارتان",
    strength: "50mg",
    form: "TABLET",
    releaseType: "IMMEDIATE",
    barcodes: ["6221000100189"],
    therapeuticClass: "Angiotensin II Receptor Blocker",
    source: "Curated National Formulary (EDA Reference)",
    updatedAt: "2026-09-01",
  },
];

export const MEDICINE_PRICES: MedicinePrice[] = [
  {
    priceId: "pr_glucophage_xr_500",
    catalogId: "cat_glucophage_xr_500",
    brandName: "Glucophage XR",
    arabicBrandName: "جلوكوفاج إكس آر",
    activeIngredient: "Metformin",
    strength: "500mg",
    form: "TABLET",
    releaseType: "EXTENDED",
    packSize: 30,
    packUnit: "tablets",
    priceAmount: 78,
    currency: "EGP",
    pricePerUnit: 2.6,
    source: "EDA Public Reference Price",
    observedAt: "2026-09-15",
  },
  {
    priceId: "pr_cidophage_500",
    catalogId: "cat_cidophage_500",
    brandName: "Cidophage",
    arabicBrandName: "سيدوفاج",
    activeIngredient: "Metformin",
    strength: "500mg",
    form: "TABLET",
    releaseType: "IMMEDIATE",
    packSize: 60,
    packUnit: "tablets",
    priceAmount: 36,
    currency: "EGP",
    pricePerUnit: 0.6,
    source: "EDA Public Reference Price",
    observedAt: "2026-09-15",
  },
  {
    priceId: "pr_glucophage_1000",
    catalogId: "cat_glucophage_1000",
    brandName: "Glucophage",
    arabicBrandName: "جلوكوفاج",
    activeIngredient: "Metformin",
    strength: "1000mg",
    form: "TABLET",
    packSize: 30,
    packUnit: "tablets",
    priceAmount: 96,
    currency: "EGP",
    pricePerUnit: 3.2,
    source: "EDA Public Reference Price",
    observedAt: "2026-09-15",
  },
  {
    priceId: "pr_lipitor_20",
    catalogId: "cat_lipitor_20",
    brandName: "Lipitor",
    arabicBrandName: "ليبيتور",
    activeIngredient: "Atorvastatin",
    strength: "20mg",
    form: "TABLET",
    packSize: 28,
    packUnit: "tablets",
    priceAmount: 294,
    currency: "EGP",
    pricePerUnit: 10.5,
    source: "EDA Public Reference Price",
    observedAt: "2026-09-15",
  },
  {
    priceId: "pr_ator_20",
    catalogId: "cat_ator_20",
    brandName: "Ator",
    arabicBrandName: "أتور",
    activeIngredient: "Atorvastatin",
    strength: "20mg",
    form: "TABLET",
    packSize: 30,
    packUnit: "tablets",
    priceAmount: 135,
    currency: "EGP",
    pricePerUnit: 4.5,
    source: "EDA Public Reference Price",
    observedAt: "2026-09-15",
  },
  {
    priceId: "pr_ator_20_legacy",
    catalogId: "cat_ator_20",
    brandName: "Atorvast (EIPICO)",
    arabicBrandName: "أتورفاست",
    activeIngredient: "Atorvastatin",
    strength: "20mg",
    form: "TABLET",
    packSize: 20,
    packUnit: "tablets",
    priceAmount: 64,
    currency: "EGP",
    pricePerUnit: 3.2,
    source: "Archived Retail Snapshot",
    observedAt: "2025-11-10",
  },
  {
    priceId: "pr_zestril_10",
    catalogId: "cat_zestril_10",
    brandName: "Zestril",
    arabicBrandName: "زيستريل",
    activeIngredient: "Lisinopril",
    strength: "10mg",
    form: "TABLET",
    packSize: 28,
    packUnit: "tablets",
    priceAmount: 112,
    currency: "EGP",
    pricePerUnit: 4.0,
    source: "EDA Public Reference Price",
    observedAt: "2026-09-15",
  },
  {
    priceId: "pr_sinopril_10",
    catalogId: "cat_sinopril_10",
    brandName: "Sinopril",
    arabicBrandName: "سينوبريل",
    activeIngredient: "Lisinopril",
    strength: "10mg",
    form: "TABLET",
    packSize: 20,
    packUnit: "tablets",
    priceAmount: 38,
    currency: "EGP",
    pricePerUnit: 1.9,
    source: "EDA Public Reference Price",
    observedAt: "2026-09-15",
  },
  {
    priceId: "pr_concor_5",
    catalogId: "cat_concor_5",
    brandName: "Concor",
    arabicBrandName: "كونكور",
    activeIngredient: "Bisoprolol",
    strength: "5mg",
    form: "TABLET",
    packSize: 30,
    packUnit: "tablets",
    priceAmount: 99,
    currency: "EGP",
    pricePerUnit: 3.3,
    source: "EDA Public Reference Price",
    observedAt: "2026-09-15",
  },
  {
    priceId: "pr_plavix_75",
    catalogId: "cat_plavix_75",
    brandName: "Plavix",
    arabicBrandName: "بلافيكس",
    activeIngredient: "Clopidogrel",
    strength: "75mg",
    form: "TABLET",
    packSize: 28,
    packUnit: "tablets",
    priceAmount: 364,
    currency: "EGP",
    pricePerUnit: 13.0,
    source: "EDA Public Reference Price",
    observedAt: "2026-09-15",
  },
  {
    priceId: "pr_norvasc_5",
    catalogId: "cat_norvasc_5",
    brandName: "Norvasc",
    arabicBrandName: "نورفاسك",
    activeIngredient: "Amlodipine",
    strength: "5mg",
    form: "TABLET",
    packSize: 30,
    packUnit: "tablets",
    priceAmount: 132,
    currency: "EGP",
    pricePerUnit: 4.4,
    source: "EDA Public Reference Price",
    observedAt: "2026-09-15",
  },
];

export const INTERACTION_REFERENCES: InteractionReference[] = [
  {
    interactionId: "int_warfarin_aspirin",
    ingredientA: "Warfarin",
    ingredientB: "Aspirin",
    severity: "HIGH",
    mechanism: "Additive anticoagulant and antiplatelet bleeding effect",
    clinicalSummary: "Combined use significantly increases major gastrointestinal and systemic bleeding risk.",
    arabicSummary: "يزيد الاستخدام المتزامن للوارفارين مع الأسبرين من خطر النزيف المعدي والمعوي والداخلي بشكل ملحوظ.",
    recommendation: "Confirm with prescribing cardiologist or physician before combining; monitor INR and bleeding signs.",
    source: "OpenFDA / NIH MedlinePlus Clinical Reference",
    versionDate: "2026-08-01",
  },
  {
    interactionId: "int_warfarin_ibuprofen",
    ingredientA: "Warfarin",
    ingredientB: "Ibuprofen",
    severity: "HIGH",
    mechanism: "NSAID-induced gastric mucosal injury + platelet inhibition",
    clinicalSummary: "Concurrent NSAID use with warfarin elevates serious GI bleeding risk.",
    arabicSummary: "يؤدي استخدام الإيبوبروفين مع الوارفارين إلى ارتفاع خطر النزيف الهضمي الشديد.",
    recommendation: "Avoid OTC NSAIDs while taking warfarin unless specifically directed by your physician.",
    source: "OpenFDA / NIH MedlinePlus Clinical Reference",
    versionDate: "2026-08-01",
  },
  {
    interactionId: "int_lisinopril_ibuprofen",
    ingredientA: "Lisinopril",
    ingredientB: "Ibuprofen",
    severity: "MODERATE",
    mechanism: "NSAID prostaglandin inhibition reduces renal blood flow and antihypertensive effect",
    clinicalSummary: "Regular ibuprofen use can blunt blood pressure control and strain kidney function alongside ACE inhibitors.",
    arabicSummary: "قد يقلل الإيبوبروفين من فعالية أدوية الضغط (ليزينوبريل) ويزيد الضغط على وظائف الكلى.",
    recommendation: "Use caution with NSAIDs; discuss alternative pain relief and renal monitoring with your clinician.",
    source: "NIH DailyMed / BNF Reference",
    versionDate: "2026-08-01",
  },
  {
    interactionId: "int_clopidogrel_omeprazole",
    ingredientA: "Clopidogrel",
    ingredientB: "Omeprazole",
    severity: "HIGH",
    mechanism: "CYP2C19 enzyme inhibition lowers clopidogrel active metabolite conversion",
    clinicalSummary: "Omeprazole may reduce clopidogrel antiplatelet protection against cardiovascular events.",
    arabicSummary: "قد يقلل الأوميبرازول من فعالية الكلوبيدوجريل في الوقاية من التجلطات عبر تثبيط إنزيم CYP2C19.",
    recommendation: "Consult your cardiologist about stomach-protection alternatives that do not inhibit CYP2C19.",
    source: "FDA Drug Safety Communication Reference",
    versionDate: "2026-08-01",
  },
  {
    interactionId: "int_metformin_glimepiride",
    ingredientA: "Metformin",
    ingredientB: "Glimepiride",
    severity: "MODERATE",
    mechanism: "Additive blood glucose-lowering pharmacology",
    clinicalSummary: "Often co-prescribed intentionally, but increases risk of low blood sugar (hypoglycemia) if meals are missed.",
    arabicSummary: "غالباً ما يوصفان معاً للتحكم بالسكر، لكن قد يزيدان خطر انخفاض السكر المفاجئ عند تفويت الوجبات.",
    recommendation: "Verify both were intentionally co-prescribed and follow meal timing guidance carefully.",
    source: "ADA Clinical Pharmacology Reference",
    versionDate: "2026-08-01",
  },
  {
    interactionId: "int_lisinopril_losartan",
    ingredientA: "Lisinopril",
    ingredientB: "Losartan",
    severity: "HIGH",
    mechanism: "Dual RAAS blockade increases hyperkalemia, hypotension, and renal impairment risk",
    clinicalSummary: "Combining an ACE inhibitor and an ARB is generally discouraged due to adverse renal and potassium events.",
    arabicSummary: "الجمع بين مثبط الإنزيم المحول للأنجيوتنسين وحاصر مستقبلات الأنجيوتنسين يرفع خطر ارتفاع البوتاسيوم وإجهاد الكلى.",
    recommendation: "Do not start both simultaneously without direct physician verification.",
    source: "KDIGO / ESC Clinical Reference",
    versionDate: "2026-08-01",
  },
  {
    interactionId: "int_aspirin_ibuprofen",
    ingredientA: "Aspirin",
    ingredientB: "Ibuprofen",
    severity: "MODERATE",
    mechanism: "Competitive COX-1 binding & additive GI mucosal irritation",
    clinicalSummary: "Ibuprofen can interfere with low-dose aspirin antiplatelet cardioprotection and raise stomach irritation risk.",
    arabicSummary: "قد يتداخل الإيبوبروفين مع الفائدة الوقائية للأسبرين منخفض الجرعة ويزيد تهيج المعدة.",
    recommendation: "Check dose timing or safer analgesic options with your pharmacist or physician.",
    source: "FDA Cardioprotective Aspirin Advisory",
    versionDate: "2026-08-01",
  },
];

const INGREDIENT_SYNONYMS: Record<string, string> = {
  "metformin hcl": "metformin",
  "metformin hydrochloride": "metformin",
  "glucophage": "metformin",
  "glucophage xr": "metformin",
  "cidophage": "metformin",
  "atorvastatin calcium": "atorvastatin",
  "lipitor": "atorvastatin",
  "ator": "atorvastatin",
  "lisinopril": "lisinopril",
  "zestril": "lisinopril",
  "sinopril": "lisinopril",
  "amlodipine besylate": "amlodipine",
  "norvasc": "amlodipine",
  "bisoprolol fumarate": "bisoprolol",
  "concor": "bisoprolol",
  "clopidogrel bisulfate": "clopidogrel",
  "plavix": "clopidogrel",
  "omeprazole magnesium": "omeprazole",
  "losec": "omeprazole",
  "losec mups": "omeprazole",
  "warfarin sodium": "warfarin",
  "marevan": "warfarin",
  "acetylsalicylic acid": "aspirin",
  "aspocid": "aspirin",
  "ibuprofen": "ibuprofen",
  "brufen": "ibuprofen",
  "acetaminophen": "paracetamol",
  "panadol": "paracetamol",
  "panadol advance": "paracetamol",
  "levothyroxine sodium": "levothyroxine",
  "eltroxin": "levothyroxine",
  "losartan potassium": "losartan",
  "cozaar": "losartan",
  "glimepiride": "glimepiride",
  "amaryl": "glimepiride",
};

export function normalizeIngredient(raw?: string | null): string {
  if (!raw) return "";
  const cleaned = raw
    .toLowerCase()
    .replace(/\([^)]*\)/g, " ")
    .replace(/\b\d+(\.\d+)?\s*(mg|mcg|g|ml|iu|units|%)\b/gi, " ")
    .replace(/\b(xr|er|sr|cr|dr|mups|advance|plus|tablet|tablets|capsule|capsules)\b/gi, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (INGREDIENT_SYNONYMS[cleaned]) {
    return INGREDIENT_SYNONYMS[cleaned];
  }

  for (const [alias, canonical] of Object.entries(INGREDIENT_SYNONYMS)) {
    if (cleaned === alias || cleaned.includes(alias)) {
      return canonical;
    }
  }
  return cleaned;
}

export function inferActiveIngredientFromName(name: string, explicitIngredient?: string): string {
  if (explicitIngredient && explicitIngredient.trim()) {
    return normalizeIngredient(explicitIngredient);
  }
  const byCatalog = MEDICATION_CATALOG.find(
    (item) =>
      item.brandName.toLowerCase() === name.trim().toLowerCase() ||
      item.genericName.toLowerCase() === name.trim().toLowerCase() ||
      name.toLowerCase().includes(item.brandName.toLowerCase()) ||
      name.toLowerCase().includes(item.activeIngredient.toLowerCase())
  );
  if (byCatalog) return normalizeIngredient(byCatalog.activeIngredient);
  return normalizeIngredient(name);
}

export function searchMedicineCatalog(
  queryText: string,
  catalogList: MedicationCatalogItem[] = MEDICATION_CATALOG
): MedicationCatalogItem[] {
  const q = queryText.trim().toLowerCase();
  if (!q) return catalogList;
  return catalogList.filter(
    (item) =>
      item.brandName.toLowerCase().includes(q) ||
      (item.arabicBrandName && item.arabicBrandName.includes(queryText.trim())) ||
      item.genericName.toLowerCase().includes(q) ||
      item.activeIngredient.toLowerCase().includes(q) ||
      item.therapeuticClass.toLowerCase().includes(q) ||
      (item.barcodes && item.barcodes.some((code) => code.includes(q)))
  );
}

export function lookupByBarcode(barcode: string): MedicationCatalogItem | null {
  const normalized = barcode.replace(/[\s-]/g, "").trim();
  if (!normalized) return null;
  return (
    MEDICATION_CATALOG.find((item) => item.barcodes?.includes(normalized)) || null
  );
}

export function matchMedicationTextCandidates(
  ocrText: string
): Array<{ item: MedicationCatalogItem; confidence: number; matchedTerms: string[] }> {
  const lower = ocrText.toLowerCase();
  const scored: Array<{ item: MedicationCatalogItem; confidence: number; matchedTerms: string[] }> = [];

  for (const item of MEDICATION_CATALOG) {
    let score = 0;
    const matchedTerms: string[] = [];

    if (lower.includes(item.brandName.toLowerCase())) {
      score += 0.55;
      matchedTerms.push(item.brandName);
    }
    if (lower.includes(item.activeIngredient.toLowerCase())) {
      score += 0.3;
      matchedTerms.push(item.activeIngredient);
    }
    if (lower.includes(item.strength.toLowerCase())) {
      score += 0.15;
      matchedTerms.push(item.strength);
    }
    if (item.barcodes?.some((b) => lower.includes(b))) {
      score = 0.99;
      matchedTerms.push("Barcode");
    }

    if (score > 0.2) {
      scored.push({
        item,
        confidence: Math.min(0.99, Number(score.toFixed(2))),
        matchedTerms,
      });
    }
  }

  return scored.sort((a, b) => b.confidence - a.confidence).slice(0, 5);
}

export function extractPackageDraftFromOcr(ocrText: string): {
  name?: string;
  activeIngredient?: string;
  strength?: string;
  form?: MedicationForm;
  releaseType?: string;
  catalogMatch?: MedicationCatalogItem;
  candidates: Array<{ item: MedicationCatalogItem; confidence: number; matchedTerms: string[] }>;
  confidence: number;
  ambiguities: string[];
} {
  const clean = ocrText.trim();
  const barcodeMatch = clean.match(/\b\d{12,14}\b/);
  if (barcodeMatch) {
    const byBarcode = lookupByBarcode(barcodeMatch[0]);
    if (byBarcode) {
      return {
        name: byBarcode.brandName,
        activeIngredient: byBarcode.activeIngredient,
        strength: byBarcode.strength,
        form: byBarcode.form,
        releaseType: byBarcode.releaseType,
        catalogMatch: byBarcode,
        candidates: [{ item: byBarcode, confidence: 0.98, matchedTerms: ["Barcode", byBarcode.brandName] }],
        confidence: 0.98,
        ambiguities: [],
      };
    }
  }

  const candidates = matchMedicationTextCandidates(clean);
  const strengthMatch = clean.match(/\b(\d+(?:\.\d+)?)\s*(mg|mcg|g|ml|iu)\b/i);
  const detectedStrength = strengthMatch ? `${strengthMatch[1]}${strengthMatch[2].toLowerCase()}` : undefined;

  let detectedForm: MedicationForm | undefined;
  if (/\b(cap|capsule|capsules)\b/i.test(clean)) detectedForm = "CAPSULE";
  else if (/\b(syrup|solution|liquid|suspension)\b/i.test(clean)) detectedForm = "LIQUID";
  else if (/\b(inhaler|puff)\b/i.test(clean)) detectedForm = "INHALER";
  else if (/\b(drop|drops)\b/i.test(clean)) detectedForm = "DROPS";
  else if (/\b(patch|patches)\b/i.test(clean)) detectedForm = "PATCH";
  else if (/\b(inj|injection|vial|pen)\b/i.test(clean)) detectedForm = "INJECTION";
  else if (/\b(tab|tablet|tablets|caplet|film[- ]coated)\b/i.test(clean)) detectedForm = "TABLET";

  const ambiguities: string[] = [];
  if (candidates.length > 0) {
    const top = candidates[0];
    if (top.confidence < 0.7) {
      ambiguities.push("Moderate match confidence — verify brand name and strength on the physical pack.");
    }
    if (detectedStrength && detectedStrength.toLowerCase() !== top.item.strength.toLowerCase()) {
      ambiguities.push(
        `Detected strength (${detectedStrength}) differs from catalog strength (${top.item.strength}). Confirm exact strength.`
      );
    }
    return {
      name: top.item.brandName,
      activeIngredient: top.item.activeIngredient,
      strength: detectedStrength || top.item.strength,
      form: detectedForm || top.item.form,
      releaseType: top.item.releaseType,
      catalogMatch: top.item,
      candidates,
      confidence: top.confidence,
      ambiguities,
    };
  }

  // Fallback raw line heuristic
  const firstLine = clean
    .split(/\r?\n/)
    .map((l) => l.trim())
    .find((l) => l.length >= 3);

  ambiguities.push("Medication was not found in the local catalog. Confirm active ingredient and strength manually.");

  return {
    name: firstLine ? firstLine.slice(0, 60) : undefined,
    strength: detectedStrength,
    form: detectedForm || "TABLET",
    candidates: [],
    confidence: firstLine && detectedStrength ? 0.45 : 0.25,
    ambiguities,
  };
}

export function evaluateMedicationSafety(
  candidate: {
    id?: string;
    name: string;
    activeIngredient?: string;
    strength?: string;
    releaseType?: string;
  },
  existingMedications: Medication[],
  lang: "en" | "ar" = "en",
  interactionOverrides?: InteractionReference[]
): SafetyWarning[] {
  const warnings: SafetyWarning[] = [];
  const activeExisting = existingMedications.filter(
    (m) => m.status === "ACTIVE" && (!candidate.id || m.id !== candidate.id)
  );

  const candidateIngredient = inferActiveIngredientFromName(
    candidate.name,
    candidate.activeIngredient
  );

  if (!candidateIngredient) return warnings;

  // 1. Duplicate Active Ingredient Check
  const sameIngredientMeds = activeExisting.filter(
    (m) => inferActiveIngredientFromName(m.name, m.activeIngredient) === candidateIngredient
  );

  if (sameIngredientMeds.length > 0) {
    const names = sameIngredientMeds.map((m) => `${m.name} (${m.strength})`);
    warnings.push({
      id: `dup_${candidateIngredient}`,
      type: "DUPLICATE_INGREDIENT",
      severity: "HIGH",
      title:
        lang === "ar"
          ? `تكرار المادة الفعالة: ${candidateIngredient}`
          : `Duplicate Active Ingredient: ${candidateIngredient.toUpperCase()}`,
      description:
        lang === "ar"
          ? `لديك بالفعل دواء نشط يحتوي على نفس المادة الفعالة (${names.join("، ")}). تناول علامتين تجاريتين لنفس المادة قد يؤدي إلى جرعة زائدة.`
          : `You already have active regimen entry (${names.join(", ")}) containing the same active ingredient (${candidateIngredient}). Taking multiple brands or overlapping strengths can cause unintentional double dosing.`,
      conflictingMedicationIds: sameIngredientMeds.map((m) => m.id),
      conflictingMedicationNames: sameIngredientMeds.map((m) => m.name),
      activeIngredient: candidateIngredient,
      source: "Active Ingredient Equivalency Engine",
      recommendation:
        lang === "ar"
          ? "استشر الطبيب أو الصيدلي للتأكد مما إذا كانت هذه الخطة تبديلاً لدواء حالي أم إضافة مقصودة لجرعة مقسمة."
          : "Verify with your prescribing doctor or pharmacist whether this replaces an existing medication or is an intentional split dose.",
    });
  }

  // 2. Curated Drug-Drug Interaction Checks
  for (const existing of activeExisting) {
    const existingIngredient = inferActiveIngredientFromName(
      existing.name,
      existing.activeIngredient
    );
    if (!existingIngredient || existingIngredient === candidateIngredient) continue;

    const interactionCatalog = interactionOverrides || INTERACTION_REFERENCES;
    const ref = interactionCatalog.find((item) => {
      const a = normalizeIngredient(item.ingredientA);
      const b = normalizeIngredient(item.ingredientB);
      return (
        (a === candidateIngredient && b === existingIngredient) ||
        (b === candidateIngredient && a === existingIngredient)
      );
    });

    if (ref) {
      warnings.push({
        id: ref.interactionId,
        type: "DRUG_INTERACTION",
        severity: ref.severity,
        title:
          lang === "ar"
            ? `تداخل دوائي (${ref.severity === "HIGH" ? "مرتفع" : "متوسط"}): ${candidate.name} + ${existing.name}`
            : `Potential Interaction (${ref.severity}): ${candidate.name} + ${existing.name}`,
        description:
          lang === "ar"
            ? `${ref.arabicSummary || ref.clinicalSummary}`
            : `${ref.clinicalSummary} (${ref.mechanism}).`,
        conflictingMedicationIds: [existing.id],
        conflictingMedicationNames: [existing.name],
        activeIngredient: `${candidateIngredient} + ${existingIngredient}`,
        source: `${ref.source} (${ref.versionDate})`,
        recommendation: ref.recommendation,
      });
    }
  }

  return warnings;
}

export function findMedicineCostAlternatives(
  params: {
    name: string;
    activeIngredient?: string;
    strength?: string;
    form?: MedicationForm;
    releaseType?: string;
    catalogId?: string;
  },
  referenceDate = new Date(),
  overrides?: {
    catalog?: MedicationCatalogItem[];
    prices?: MedicinePrice[];
  }
): {
  matchedIngredient: string;
  directOptions: Array<
    MedicinePrice & {
      isStalePrice: boolean;
      estimated30DayCost: number;
    }
  >;
  otherStrengthOptions: MedicinePrice[];
  disclaimer: string;
} {
  const activeCatalog = overrides?.catalog || MEDICATION_CATALOG;
  const activePrices = overrides?.prices || MEDICINE_PRICES;
  const ingredient = inferActiveIngredientFromName(params.name, params.activeIngredient);
  const normalizedTargetStrength = (params.strength || "").toLowerCase().replace(/\s+/g, "");
  const cutoffMs = 120 * 24 * 60 * 60 * 1000; // >120 days considered stale price snapshot

  const matchedCat =
    (params.catalogId && activeCatalog.find((c) => c.catalogId === params.catalogId)) ||
    activeCatalog.find(
      (c) =>
        normalizeIngredient(c.activeIngredient) === ingredient &&
        c.brandName.toLowerCase() === params.name.trim().toLowerCase()
    );
  const inferredReleaseFromName = /\b(xr|er|sr|cr|extended)\b/i.test(params.name)
    ? "EXTENDED"
    : undefined;
  const targetRelease = (
    params.releaseType ||
    matchedCat?.releaseType ||
    inferredReleaseFromName ||
    ""
  )
    .toUpperCase()
    .trim();

  const sameIngredient = activePrices.filter(
    (p) => normalizeIngredient(p.activeIngredient) === ingredient
  );

  const directRaw = sameIngredient.filter((p) => {
    const strengthMatches =
      !normalizedTargetStrength ||
      p.strength.toLowerCase().replace(/\s+/g, "") === normalizedTargetStrength;
    const formMatches = !params.form || p.form === params.form;
    const candidateRelease = (
      p.releaseType ||
      activeCatalog.find((c) => c.catalogId === p.catalogId)?.releaseType ||
      (/\b(xr|er|sr|cr|extended)\b/i.test(p.brandName) ? "EXTENDED" : "")
    )
      .toUpperCase()
      .trim();
    const releaseMatches =
      !targetRelease || !candidateRelease || candidateRelease === targetRelease;
    return strengthMatches && formMatches && releaseMatches;
  });

  const otherStrengthOptions = sameIngredient.filter(
    (p) => !directRaw.some((d) => d.priceId === p.priceId)
  );

  const directOptions = directRaw
    .map((p) => {
      const observedMs = Date.parse(p.observedAt);
      const isStalePrice = !Number.isNaN(observedMs) && referenceDate.getTime() - observedMs > cutoffMs;
      return {
        ...p,
        isStalePrice,
        estimated30DayCost: Number((p.pricePerUnit * 30).toFixed(2)),
      };
    })
    .sort((a, b) => a.pricePerUnit - b.pricePerUnit);

  return {
    matchedIngredient: ingredient,
    directOptions,
    otherStrengthOptions,
    disclaimer:
      "Reference prices shown include source and observation date. Formulations (e.g., Immediate vs Extended Release) are not interchangeable without pharmacist or physician approval.",
  };
}
