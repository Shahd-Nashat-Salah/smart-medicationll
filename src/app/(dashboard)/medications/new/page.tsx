"use client";

import React, { Suspense, useEffect, useId, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/lib/firebase/auth-context";
import { useCaregiverContext } from "@/lib/caregivers/caregiver-context";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { SkeletonCard } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/toast";
import {
  Pill,
  ArrowLeft,
  Plus,
  Trash2,
  Check,
  Clock,
  Barcode,
  Camera,
  Search,
  ShieldAlert,
  ScanLine,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import {
  CreateMedicationSchema,
  UpdateMedicationSchema,
} from "@/lib/validation/schemas";
import {
  createMedication,
  getMedicationById,
  getMedications,
  getSchedules,
  updateMedication,
} from "@/features/medications/actions";
import { getClientAuthHeaders } from "@/lib/firebase/auth-headers";
import { fetchRepositoryCatalogBundle } from "@/features/catalog/actions";
import {
  evaluateMedicationSafety,
  searchMedicineCatalog,
} from "@/lib/catalog/medicine-catalog";
import { useLanguage } from "@/lib/i18n/language-context";
import type {
  FrequencyType,
  InteractionReference,
  Medication,
  MedicationCatalogItem,
  MedicationEntrySource,
  MedicationForm,
} from "@/types";

const FORM_OPTIONS: MedicationForm[] = [
  "TABLET",
  "CAPSULE",
  "LIQUID",
  "INJECTION",
  "INHALER",
  "DROPS",
  "PATCH",
  "OTHER",
];

const COLOR_OPTIONS = [
  { hex: "#0f766e", en: "Clinical Teal", ar: "فيروزي سريري" },
  { hex: "#1d4ed8", en: "Cobalt Blue", ar: "أزرق كوبالت" },
  { hex: "#4f46e5", en: "Royal Indigo", ar: "نيلي ملكي" },
  { hex: "#7e22ce", en: "Deep Plum", ar: "بنفسجي داكن" },
  { hex: "#be123c", en: "Rose Crimson", ar: "قرمزي" },
  { hex: "#b45309", en: "Warm Amber", ar: "كهرماني دافئ" },
  { hex: "#047857", en: "Forest Green", ar: "أخضر غامق" },
  { hex: "#334155", en: "Graphite Slate", ar: "رمادي داكن" },
];

const WEEKDAYS = [
  { val: 0, en: "Sun", ar: "الأحد" },
  { val: 1, en: "Mon", ar: "الاثنين" },
  { val: 2, en: "Tue", ar: "الثلاثاء" },
  { val: 3, en: "Wed", ar: "الأربعاء" },
  { val: 4, en: "Thu", ar: "الخميس" },
  { val: 5, en: "Fri", ar: "الجمعة" },
  { val: 6, en: "Sat", ar: "السبت" },
];

function MedicationFormInner() {
  const { profile } = useAuth();
  const { isCaregiverView } = useCaregiverContext();
  const { t, language, isRTL } = useLanguage();
  const { showToast } = useToast();
  const router = useRouter();
  const searchParams = useSearchParams();
  const editMedId = searchParams.get("edit");

  const instructionsId = useId();
  const colorGroupId = useId();
  const scanFileId = useId();

  const [existingMedications, setExistingMedications] = useState<Medication[]>([]);
  const [customCatalog, setCustomCatalog] = useState<MedicationCatalogItem[] | undefined>(undefined);
  const [customInteractions, setCustomInteractions] = useState<InteractionReference[] | undefined>(
    undefined
  );
  const [name, setName] = useState("");
  const [activeIngredient, setActiveIngredient] = useState("");
  const [catalogId, setCatalogId] = useState<string | undefined>(undefined);
  const [releaseType, setReleaseType] = useState<string>("");
  const [strength, setStrength] = useState("");
  const [form, setForm] = useState<MedicationForm>("TABLET");
  const [instructions, setInstructions] = useState("");
  const [prescribedBy, setPrescribedBy] = useState("");
  const [rxNumber, setRxNumber] = useState("");
  const [colorTag, setColorTag] = useState("#0f766e");
  const [sourceOfEntry, setSourceOfEntry] = useState<MedicationEntrySource>("MANUAL");
  const [startDate, setStartDate] = useState(new Date().toISOString().split("T")[0]);
  const [endDate, setEndDate] = useState("");

  // Schedule fields
  const [frequencyType, setFrequencyType] = useState<FrequencyType>("DAILY");
  const [daysOfWeek, setDaysOfWeek] = useState<number[]>([1, 3, 5]);
  const [intervalDays, setIntervalDays] = useState<number>(2);
  const [dosageQuantity, setDosageQuantity] = useState("1 tablet");
  const [doseTimes, setDoseTimes] = useState<string[]>(["08:00"]);

  // Collapsible disclosure sections
  const [showLookup, setShowLookup] = useState(!editMedId);
  const [showPrescriber, setShowPrescriber] = useState(Boolean(editMedId));

  // Scanner & Catalog State
  const [catalogQuery, setCatalogQuery] = useState("");
  const [barcodeInput, setBarcodeInput] = useState("");
  const [scannerBusy, setScannerBusy] = useState(false);
  const [scanFeedback, setScanFeedback] = useState<{
    confidence: number;
    ambiguities: string[];
    source: string;
  } | null>(null);

  const [isLoadingEdit, setIsLoadingEdit] = useState(Boolean(editMedId));
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!profile?.uid) return;
    getMedications(profile.uid).then(setExistingMedications);
    fetchRepositoryCatalogBundle(profile.uid.startsWith("demo_"))
      .then((bundle) => {
        setCustomCatalog(bundle.catalog);
        setCustomInteractions(bundle.interactions);
      })
      .catch(() => {});

    if (editMedId) {
      setIsLoadingEdit(true);
      Promise.all([getMedicationById(profile.uid, editMedId), getSchedules(profile.uid)])
        .then(([med, scheds]) => {
          if (med) {
            setName(med.name);
            setActiveIngredient(med.activeIngredient || "");
            setCatalogId(med.catalogId);
            setReleaseType(med.releaseType || "");
            setStrength(med.strength);
            setForm(med.form);
            setInstructions(med.instructions || "");
            setPrescribedBy(med.prescribedBy || "");
            setRxNumber(med.rxNumber || "");
            setColorTag(med.colorTag || "#0f766e");
            setSourceOfEntry(med.sourceOfEntry || "MANUAL");
            setStartDate(med.startDate);
            setEndDate(med.endDate || "");
            if (med.prescribedBy || med.rxNumber || med.endDate) {
              setShowPrescriber(true);
            }
          }
          const linked = scheds.find((s) => s.medicationId === editMedId);
          if (linked) {
            setFrequencyType(linked.frequencyType);
            if (linked.daysOfWeek?.length) setDaysOfWeek(linked.daysOfWeek);
            if (linked.intervalDays) setIntervalDays(linked.intervalDays);
            setDosageQuantity(linked.dosageQuantity);
            if (linked.doseTimes?.length) setDoseTimes(linked.doseTimes);
          }
        })
        .finally(() => setIsLoadingEdit(false));
    }
  }, [profile?.uid, editMedId]);

  const catalogSuggestions = useMemo(() => {
    if (!catalogQuery.trim()) return [];
    return searchMedicineCatalog(catalogQuery, customCatalog).slice(0, 6);
  }, [catalogQuery, customCatalog]);

  const liveSafetyWarnings = useMemo(() => {
    if (!name.trim() && !activeIngredient.trim()) return [];
    return evaluateMedicationSafety(
      {
        id: editMedId || undefined,
        name: name.trim(),
        activeIngredient: activeIngredient.trim() || undefined,
        strength: strength.trim() || undefined,
        releaseType: releaseType.trim() || undefined,
      },
      existingMedications,
      language,
      customInteractions
    );
  }, [
    editMedId,
    name,
    activeIngredient,
    strength,
    releaseType,
    existingMedications,
    language,
    customInteractions,
  ]);

  const applyCatalogSelection = (
    item: MedicationCatalogItem,
    entrySource: MedicationEntrySource = "CATALOG"
  ) => {
    setName(item.brandName);
    setActiveIngredient(item.activeIngredient);
    setCatalogId(item.catalogId);
    setReleaseType(item.releaseType || "");
    setStrength(item.strength);
    setForm(item.form);
    setSourceOfEntry(entrySource);
    setCatalogQuery("");
    setScanFeedback({
      confidence: entrySource === "BARCODE" ? 0.99 : 0.95,
      ambiguities: [],
      source: `${entrySource} — ${item.brandName} (${item.activeIngredient})`,
    });
  };

  const handleBarcodeLookup = async (codeOverride?: string) => {
    const targetCode = (codeOverride ?? barcodeInput).trim();
    if (!targetCode) return;
    setScannerBusy(true);
    setError(null);
    try {
      const headers = await getClientAuthHeaders({ "Content-Type": "application/json" });
      const res = await fetch("/api/recognize/medication", {
        method: "POST",
        headers,
        body: JSON.stringify({ barcode: targetCode }),
      });
      const data = await res.json();
      if (res.ok && data.name) {
        setName(data.name);
        if (data.activeIngredient) setActiveIngredient(data.activeIngredient);
        if (data.catalogId) setCatalogId(data.catalogId);
        if (data.releaseType) setReleaseType(data.releaseType);
        if (data.strength) setStrength(data.strength);
        if (data.form) setForm(data.form as MedicationForm);
        setSourceOfEntry("BARCODE");
        setScanFeedback({
          confidence: data.confidence || 0.99,
          ambiguities: data.ambiguities || [],
          source: isRTL ? `باركود ${targetCode}` : `Barcode ${targetCode}`,
        });
      } else {
        setScanFeedback({
          confidence: 0,
          ambiguities: [
            isRTL
              ? `لم يتم العثور على باركود مطابق (${targetCode}). أدخل البيانات يدوياً أدناه.`
              : `No catalog entry mapped to barcode ${targetCode}. Enter details manually below.`,
          ],
          source: isRTL ? `باركود ${targetCode}` : `Barcode ${targetCode}`,
        });
      }
    } catch {
      setError(
        isRTL
          ? "تعذر البحث عن الباركود. يرجى إدخال البيانات يدوياً."
          : "Failed looking up barcode. Check connection or enter manually."
      );
    } finally {
      setScannerBusy(false);
    }
  };

  const handlePackageImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setScannerBusy(true);
    setError(null);
    const objectUrl = URL.createObjectURL(file);

    try {
      let decodedBarcode = "";
      try {
        const { BrowserMultiFormatReader } = await import("@zxing/browser");
        const reader = new BrowserMultiFormatReader();
        const barcodeResult = await reader.decodeFromImageUrl(objectUrl);
        decodedBarcode = barcodeResult.getText();
      } catch {
        // Fallback to text OCR when image has no crisp barcode
      }

      if (decodedBarcode) {
        setBarcodeInput(decodedBarcode);
        await handleBarcodeLookup(decodedBarcode);
        return;
      }

      const Tesseract = await import("tesseract.js");
      const ocrOut = await Tesseract.recognize(file, "eng");
      const recognizedText = ocrOut?.data?.text || "";

      const headers = await getClientAuthHeaders({ "Content-Type": "application/json" });
      const res = await fetch("/api/recognize/medication", {
        method: "POST",
        headers,
        body: JSON.stringify({ ocrText: recognizedText }),
      });
      const data = await res.json();
      if (data.name) setName(data.name);
      if (data.activeIngredient) setActiveIngredient(data.activeIngredient);
      if (data.catalogId) setCatalogId(data.catalogId);
      if (data.releaseType) setReleaseType(data.releaseType);
      if (data.strength) setStrength(data.strength);
      if (data.form) setForm(data.form as MedicationForm);
      setSourceOfEntry("OCR");
      setScanFeedback({
        confidence: typeof data.confidence === "number" ? data.confidence : 0.4,
        ambiguities: Array.isArray(data.ambiguities) ? data.ambiguities : [],
        source: isRTL ? `صورة العبوة (${file.name})` : `Package Photo OCR (${file.name})`,
      });
    } catch (err) {
      console.warn("[scanner] Image recognition error:", err);
      setError(
        isRTL
          ? "تعذرت قراءة صورة العبوة بوضوح. يرجى إدخال الاسم والتركيز يدوياً."
          : "Could not clearly read package photo. Please enter drug name and strength manually."
      );
    } finally {
      URL.revokeObjectURL(objectUrl);
      setScannerBusy(false);
    }
  };

  const handleAddDoseTime = () => setDoseTimes([...doseTimes, "12:00"]);
  const handleRemoveDoseTime = (idx: number) => {
    if (doseTimes.length <= 1) return;
    setDoseTimes(doseTimes.filter((_, i) => i !== idx));
  };
  const handleUpdateDoseTime = (idx: number, val: string) => {
    const next = [...doseTimes];
    next[idx] = val;
    setDoseTimes(next);
  };

  const handleToggleDay = (dayVal: number) => {
    if (daysOfWeek.includes(dayVal)) {
      if (daysOfWeek.length <= 1) return;
      setDaysOfWeek(daysOfWeek.filter((d) => d !== dayVal));
    } else {
      setDaysOfWeek([...daysOfWeek, dayVal].sort((a, b) => a - b));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!profile?.uid || isCaregiverView) return;

    const basePayload = {
      name,
      activeIngredient: activeIngredient || undefined,
      catalogId,
      releaseType: releaseType || undefined,
      form,
      strength,
      instructions,
      prescribedBy,
      rxNumber,
      colorTag,
      sourceOfEntry,
      startDate,
      endDate: endDate || null,
      schedule: {
        frequencyType,
        daysOfWeek: frequencyType === "SPECIFIC_DAYS" ? daysOfWeek : undefined,
        intervalDays: frequencyType === "INTERVAL_DAYS" ? intervalDays : undefined,
        doseTimes,
        dosageQuantity,
      },
    };

    setIsSubmitting(true);
    try {
      if (editMedId) {
        const parsedEdit = UpdateMedicationSchema.safeParse({
          id: editMedId,
          ...basePayload,
        });
        if (!parsedEdit.success) {
          setError(parsedEdit.error.issues[0].message);
          setIsSubmitting(false);
          return;
        }
        await updateMedication(profile.uid, parsedEdit.data);
        showToast({
          message: isRTL ? "تم حفظ تعديلات الدواء بنجاح." : "Medication details updated.",
          variant: "success",
        });
        router.push(`/medications/${editMedId}`);
      } else {
        const parsedCreate = CreateMedicationSchema.safeParse(basePayload);
        if (!parsedCreate.success) {
          setError(parsedCreate.error.issues[0].message);
          setIsSubmitting(false);
          return;
        }
        await createMedication(profile.uid, parsedCreate.data);
        showToast({
          message: isRTL ? "تمت إضافة الدواء وجدولته بنجاح." : "Medication and dosing schedule saved.",
          variant: "success",
        });
        router.push("/medications");
      }
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : isRTL
          ? "تعذر حفظ بيانات الدواء."
          : "Failed to save medication."
      );
      setIsSubmitting(false);
    }
  };

  const formOptionLabel = (f: MedicationForm) => {
    if (!isRTL) return f.charAt(0) + f.slice(1).toLowerCase();
    const map: Record<MedicationForm, string> = {
      TABLET: "أقراص",
      CAPSULE: "كبسولات",
      LIQUID: "شراب سائل",
      INJECTION: "حقن",
      INHALER: "بخاخ",
      DROPS: "قطرة",
      PATCH: "لاصقة",
      OTHER: "أخرى",
    };
    return map[f];
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6 w-full min-w-0">
      <div className="space-y-2 pb-2 border-b border-hairline">
        <div className="flex items-center justify-between gap-3">
          <Link
            href={editMedId ? `/medications/${editMedId}` : "/medications"}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-label-secondary hover:text-label-primary min-h-[24px] py-1"
          >
            <ArrowLeft className="w-4 h-4 rtl:rotate-180" aria-hidden="true" />
            <span>
              {editMedId
                ? isRTL
                  ? "العودة لملف الدواء"
                  : "Back to Medication Profile"
                : t("costComparison.backToMeds")}
            </span>
          </Link>
          {sourceOfEntry !== "MANUAL" && (
            <Badge variant="info">
              {isRTL ? `المصدر: ${sourceOfEntry}` : `Source: ${sourceOfEntry}`}
            </Badge>
          )}
        </div>

        <h1 className="text-xl sm:text-2xl font-semibold text-label-primary tracking-tight">
          {editMedId
            ? isRTL
              ? "تعديل الدواء وجدول الجرعات"
              : "Edit Medication & Schedule"
            : t("medications.addNew")}
        </h1>
        <p className="text-xs sm:text-sm text-label-secondary">
          {isRTL
            ? "أدخل مواصفات الوصفة وحدد أوقات التذكير ليصلك التنبيه في الموعد المحدد."
            : "Configure prescription specifications and dosing cadence with automated safety checks."}
        </p>
      </div>

      {isCaregiverView && (
        <Alert
          variant="warning"
          title={isRTL ? "وضع مقدم الرعاية للقراءة فقط" : "Caregiver Read-Only Mode"}
        >
          {isRTL
            ? "إضافة أو تعديل الأدوية متاح لصاحب الحساب فقط."
            : "Adding or editing prescriptions is restricted to the patient account owner."}
        </Alert>
      )}

      {/* Collapsible Scanner & Formulary Lookup */}
      {!editMedId && !isCaregiverView && (
        <Card>
          <CardHeader className="pb-3 border-b border-hairline flex flex-row items-center justify-between gap-2">
            <CardTitle as="h2" className="text-sm sm:text-base font-bold flex items-center gap-2">
              <ScanLine className="w-4 h-4 text-accent-primary flex-shrink-0" aria-hidden="true" />
              <span>
                {isRTL ? "مسح العبوة أو البحث السريع في الدليل (اختياري)" : "Package Scanner & Formulary Lookup (Optional)"}
              </span>
            </CardTitle>
            <button
              type="button"
              onClick={() => setShowLookup((p) => !p)}
              aria-expanded={showLookup}
              className="inline-flex items-center gap-1 min-h-[24px] text-xs font-semibold text-accent-primary px-2.5 rounded-md hover:bg-surface-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary"
            >
              <span>{showLookup ? (isRTL ? "إخفاء" : "Collapse") : isRTL ? "توسيع" : "Expand"}</span>
              {showLookup ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
          </CardHeader>

          {showLookup && (
            <CardContent className="pt-4 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Catalog Search */}
                <div className="space-y-1.5">
                  <Input
                    label={isRTL ? "البحث في دليل الأدوية" : "Search Formulary Catalog"}
                    value={catalogQuery}
                    onChange={(e) => setCatalogQuery(e.target.value)}
                    placeholder={
                      isRTL
                        ? "اكتب الاسم التجاري أو العلمي (مثل Metformin)..."
                        : "Brand or ingredient (e.g. Cidophage, Lipitor)..."
                    }
                    leadingIcon={<Search className="w-4 h-4" aria-hidden="true" />}
                  />
                  {catalogSuggestions.length > 0 && (
                    <div className="border border-hairline rounded-md divide-y divide-hairline bg-surface-card shadow-card max-h-48 overflow-y-auto">
                      {catalogSuggestions.map((item) => (
                        <button
                          key={item.catalogId}
                          type="button"
                          onClick={() => applyCatalogSelection(item, "CATALOG")}
                          className="w-full text-start px-3 py-2 text-xs hover:bg-accent-tint flex items-center justify-between gap-2"
                        >
                          <div>
                            <span className="font-bold text-label-primary">{item.brandName}</span>{" "}
                            <span className="text-label-tertiary">({item.activeIngredient})</span>
                          </div>
                          <Badge variant="default">
                            <bdi dir="ltr">{item.strength}</bdi>
                          </Badge>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Barcode / Package Photo */}
                <div className="space-y-2">
                  <div className="flex items-end gap-2">
                    <div className="flex-1 min-w-0">
                      <Input
                        label={isRTL ? "رقم الباركود أو صورة العبوة" : "Barcode or Package Photo"}
                        value={barcodeInput}
                        onChange={(e) => setBarcodeInput(e.target.value)}
                        placeholder={isRTL ? "أدخل رمز EAN (مثل 6221000100035)" : "EAN code (e.g. 6221000100035)"}
                        leadingIcon={<Barcode className="w-4 h-4" aria-hidden="true" />}
                      />
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      isLoading={scannerBusy}
                      onClick={() => handleBarcodeLookup()}
                      className=" flex-shrink-0"
                    >
                      {isRTL ? "بحث" : "Lookup"}
                    </Button>
                    <label
                      htmlFor={scanFileId}
                      className="cursor-pointer inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md border border-control bg-surface-elevated hover:bg-surface-card text-xs font-semibold text-label-primary flex-shrink-0 focus-within:ring-2 focus-within:ring-accent-primary"
                    >
                      <Camera className="w-4 h-4 text-accent-primary" aria-hidden="true" />
                      <span className="hidden sm:inline">{isRTL ? "مسح صورة" : "Scan Photo"}</span>
                      <input
                        id={scanFileId}
                        type="file"
                        accept="image/*"
                        capture="environment"
                        onChange={handlePackageImageUpload}
                        className="sr-only"
                      />
                    </label>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 text-xs text-label-tertiary">
                    <span>{isRTL ? "تجربة باركود سريعة:" : "Quick barcode samples:"}</span>
                    {[
                      { code: "6221000100035", label: "Cidophage 500mg" },
                      { code: "6221000100141", label: "Aspocid 75mg" },
                      { code: "6221000100158", label: "Brufen 400mg" },
                    ].map((sample) => (
                      <button
                        key={sample.code}
                        type="button"
                        onClick={() => {
                          setBarcodeInput(sample.code);
                          handleBarcodeLookup(sample.code);
                        }}
                        className="px-3 py-2 rounded-md bg-surface-elevated hover:bg-accent-tint text-label-secondary hover:text-accent-primary font-semibold"
                      >
                        <bdi dir="ltr">{sample.label}</bdi>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {scanFeedback && (
                <div className="p-3 rounded-md bg-surface-elevated border border-hairline text-xs space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-label-primary">{scanFeedback.source}</span>
                    <Badge variant={scanFeedback.confidence >= 0.8 ? "success" : "warning"}>
                      {isRTL
                        ? `الثقة: ${Math.round(scanFeedback.confidence * 100)}%`
                        : `Confidence: ${Math.round(scanFeedback.confidence * 100)}%`}
                    </Badge>
                  </div>
                  {scanFeedback.ambiguities.map((amb, i) => (
                    <p key={i} className="text-clinical-warning">
                      &bull; {amb}
                    </p>
                  ))}
                </div>
              )}
            </CardContent>
          )}
        </Card>
      )}

      {/* Real-time Safety & Interaction Warning Banner */}
      {liveSafetyWarnings.length > 0 && (
        <div className="space-y-3">
          {liveSafetyWarnings.map((w) => (
            <Alert
              key={w.id}
              variant={w.severity === "HIGH" ? "danger" : "warning"}
              title={w.title}
            >
              <div className="space-y-1.5">
                <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider">
                  <ShieldAlert className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
                  <span>
                    {w.type === "DUPLICATE_INGREDIENT"
                      ? isRTL
                        ? "تنبيه تكرار المادة الفعالة"
                        : "Duplicate Ingredient Check"
                      : isRTL
                      ? "تنبيه تداخل دوائي محتمل"
                      : "Drug Interaction Check"}
                  </span>
                </div>
                <p>{w.description}</p>
                <p className="font-semibold">{w.recommendation}</p>
                {w.source && <p className="text-xs opacity-80">{isRTL ? "المصدر:" : "Source:"} {w.source}</p>}
                <p className="text-xs opacity-80 italic">
                  {isRTL
                    ? "هذا التنبيه لأغراض السلامة الدوائية فقط ولا يغني عن تقييم الطبيب أو الصيدلي المختص."
                    : "Safety notice only — confirm any duplicate therapy or interaction risk with your prescribing physician or pharmacist before altering doses."}
                </p>
              </div>
            </Alert>
          ))}
        </div>
      )}

      <Card>
        <CardHeader className="border-b border-hairline">
          <CardTitle as="h2" className="flex items-center gap-2 text-lg font-bold">
            <Pill className="w-5 h-5 text-accent-primary" aria-hidden="true" />
            <span>
              {editMedId
                ? isRTL
                  ? "تفاصيل الدواء والجدول"
                  : "Prescription Specifications"
                : isRTL
                ? "إعداد الوصفة الدوائية الجديدة"
                : "New Prescription Form"}
            </span>
          </CardTitle>
        </CardHeader>

        <CardContent className="pt-6">
          {error && (
            <Alert variant="danger" className="mb-6">
              {error}
            </Alert>
          )}

          {isLoadingEdit ? (
            <SkeletonCard rows={6} />
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Section 1: Drug Specifications */}
              <div className="space-y-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-label-tertiary">
                  {isRTL ? "1. مواصفات الدواء والمادة الفعالة" : "1. Drug Specifications & Active Ingredient"}
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input
                    label={isRTL ? "اسم الدواء / الاسم التجاري" : "Medication Name / Brand"}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={isRTL ? "مثال: Glucophage XR" : "e.g. Glucophage XR, Lipitor, Metformin"}
                    required
                  />

                  <Input
                    label={isRTL ? "المادة الفعالة (لفحص التداخلات)" : "Active Ingredient (For Safety Checks)"}
                    value={activeIngredient}
                    onChange={(e) => setActiveIngredient(e.target.value)}
                    placeholder={isRTL ? "مثال: Metformin" : "e.g. Metformin, Atorvastatin"}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input
                    label={t("medications.strength")}
                    value={strength}
                    onChange={(e) => setStrength(e.target.value)}
                    placeholder="e.g. 500 mg, 10 mcg, 5 ml"
                    required
                  />

                  <Select
                    label={t("medications.form")}
                    value={form}
                    onChange={(e) => setForm(e.target.value as MedicationForm)}
                  >
                    {FORM_OPTIONS.map((f) => (
                      <option key={f} value={f}>
                        {formOptionLabel(f)}
                      </option>
                    ))}
                  </Select>
                </div>

                {/* Accessible 44px Named Color Swatches */}
                <div className="space-y-1.5">
                  <span id={colorGroupId} className="block text-xs font-semibold text-label-secondary">
                    {isRTL ? "لون بطاقة التمييز" : "Color Identifier Tag"}
                  </span>
                  <div
                    role="group"
                    aria-labelledby={colorGroupId}
                    className="flex flex-wrap items-center gap-1.5 pt-1"
                  >
                    {COLOR_OPTIONS.map((c) => {
                      const selected = colorTag === c.hex;
                      const label = isRTL ? c.ar : c.en;
                      return (
                        <button
                          key={c.hex}
                          type="button"
                          onClick={() => setColorTag(c.hex)}
                          aria-label={label}
                          aria-pressed={selected}
                          title={label}
                          className="w-11 h-11 rounded-md flex items-center justify-center hover:bg-surface-elevated transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary"
                        >
                          <span
                            className={`w-7 h-7 rounded-full flex items-center justify-center text-white transition-transform ${
                              selected ? "ring-2 ring-offset-2 ring-[color:var(--text-primary)] scale-110" : ""
                            }`}
                            style={{ backgroundColor: c.hex }}
                          >
                            {selected && <Check className="w-3.5 h-3.5 stroke-[3]" aria-hidden="true" />}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor={instructionsId} className="block text-xs font-semibold text-label-secondary">
                    {isRTL ? "تعليمات الاستخدام (اختياري)" : "Prescribed Instructions (Optional)"}
                  </label>
                  <textarea
                    id={instructionsId}
                    value={instructions}
                    onChange={(e) => setInstructions(e.target.value)}
                    placeholder={
                      isRTL
                        ? "مثال: قرص واحد مع وجبتي الإفطار والعشاء"
                        : "e.g. Take 1 tablet twice daily with morning and evening meals"
                    }
                    rows={2}
                    className="w-full rounded-md border border-control bg-surface-card p-3 text-sm text-label-primary placeholder:text-label-tertiary focus:border-accent-primary focus:ring-1 focus:ring-accent-primary focus:outline-none transition-colors"
                  />
                </div>

                {/* Collapsible Prescriber / Rx Metadata */}
                <div className="rounded-md border border-hairline bg-surface-elevated/40 p-3">
                  <button
                    type="button"
                    onClick={() => setShowPrescriber((p) => !p)}
                    aria-expanded={showPrescriber}
                    className="w-full flex items-center justify-between min-h-[24px] text-xs font-semibold text-label-primary px-1"
                  >
                    <span>
                      {isRTL
                        ? "بيانات الطبيب ورقم الوصفة وتاريخ الانتهاء (اختياري)"
                        : "Prescriber, Rx Number & End Date (Optional)"}
                    </span>
                    {showPrescriber ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </button>

                  {showPrescriber && (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-3 mt-2 border-t border-hairline">
                      <Input
                        label={isRTL ? "الطبيب / العيادة" : "Prescribed By"}
                        value={prescribedBy}
                        onChange={(e) => setPrescribedBy(e.target.value)}
                        placeholder={isRTL ? "د. أحمد..." : "e.g. Dr. Evelyn Reed"}
                      />
                      <Input
                        label={isRTL ? "رقم الوصفة" : "Rx Number"}
                        value={rxNumber}
                        onChange={(e) => setRxNumber(e.target.value)}
                        placeholder="e.g. RX-992014"
                      />
                      <Input
                        label={isRTL ? "تاريخ انتهاء الدورة" : "Course End Date"}
                        type="date"
                        value={endDate}
                        onChange={(e) => setEndDate(e.target.value)}
                      />
                    </div>
                  )}
                </div>
              </div>

              <hr className="border-hairline" />

              {/* Section 2: Scheduling Engine */}
              <div className="space-y-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-label-tertiary">
                  {isRTL ? "2. جدول الجرعات ومواعيد التذكير" : "2. Scheduling & Dosage Timing"}
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <Select
                    label={t("schedules.frequency")}
                    value={frequencyType}
                    onChange={(e) => setFrequencyType(e.target.value as FrequencyType)}
                  >
                    <option value="DAILY">{isRTL ? "يومياً" : "Every Day (Daily)"}</option>
                    <option value="SPECIFIC_DAYS">{isRTL ? "أيام محددة من الأسبوع" : "Specific Days of Week"}</option>
                    <option value="INTERVAL_DAYS">{isRTL ? "كل عدة أيام" : "Interval (Every N Days)"}</option>
                    <option value="AS_NEEDED">{isRTL ? "عند اللزوم" : "As Needed (PRN)"}</option>
                  </Select>

                  <Input
                    label={isRTL ? "الكمية في كل مرة" : "Dosage Amount per Intake"}
                    value={dosageQuantity}
                    onChange={(e) => setDosageQuantity(e.target.value)}
                    placeholder={isRTL ? "مثال: قرص واحد" : "e.g. 1 tablet, 5 ml"}
                    required
                  />

                  <Input
                    label={t("medications.startDate")}
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    required
                  />
                </div>

                {frequencyType === "SPECIFIC_DAYS" && (
                  <div className="p-3 rounded-md bg-surface-elevated border border-hairline space-y-2">
                    <span className="text-xs font-semibold text-label-secondary block">
                      {isRTL ? "اختر أيام التناول" : "Select Active Weekdays"}
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {WEEKDAYS.map((day) => {
                        const active = daysOfWeek.includes(day.val);
                        return (
                          <button
                            key={day.val}
                            type="button"
                            aria-pressed={active}
                            onClick={() => handleToggleDay(day.val)}
                            className={`px-3 py-2 rounded-md text-xs font-semibold border transition-colors ${
                              active
                                ? "bg-accent-primary text-[color:var(--accent-on-primary)] border-accent-primary"
                                : "bg-surface-card text-label-secondary border-control hover:text-label-primary"
                            }`}
                          >
                            {isRTL ? day.ar : day.en}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {frequencyType === "INTERVAL_DAYS" && (
                  <div className="max-w-xs">
                    <Input
                      label={isRTL ? "يتكرر كل (أيام)" : "Repeat Every (Days)"}
                      type="number"
                      min={1}
                      max={90}
                      value={intervalDays}
                      onChange={(e) => setIntervalDays(Math.max(1, parseInt(e.target.value, 10) || 1))}
                    />
                  </div>
                )}

                <div className="space-y-3 pt-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-label-secondary">
                      {isRTL ? "أوقات الجرعة اليومية (نظام 24 ساعة)" : "Daily Scheduled Times (24h format)"}
                    </span>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleAddDoseTime}
                      className="text-xs gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{isRTL ? "إضافة وقت" : "Add Time"}</span>
                    </Button>
                  </div>

                  <div className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-3 gap-3">
                    {doseTimes.map((time, idx) => (
                      <div key={idx} className="flex items-end gap-2">
                        <div className="flex-1 min-w-0">
                          <Input
                            srOnlyLabel={isRTL ? `وقت الجرعة ${idx + 1}` : `Dose time ${idx + 1}`}
                            type="time"
                            value={time}
                            onChange={(e) => handleUpdateDoseTime(idx, e.target.value)}
                            leadingIcon={<Clock className="w-3.5 h-3.5" aria-hidden="true" />}
                            required
                          />
                        </div>
                        {doseTimes.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveDoseTime(idx)}
                            className="p-2 text-label-tertiary hover:text-clinical-danger rounded-md hover:bg-rose-50 dark:hover:bg-rose-950/40 inline-flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary"
                            aria-label={isRTL ? `حذف وقت الجرعة ${idx + 1}` : `Remove dose time ${idx + 1}`}
                          >
                            <Trash2 className="w-4 h-4" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-3 pt-4 border-t border-hairline">
                <Link href={editMedId ? `/medications/${editMedId}` : "/medications"} className="w-full sm:w-auto">
                  <Button type="button" variant="outline" className="w-full sm:w-auto">
                    {t("common.cancel")}
                  </Button>
                </Link>
                <Button
                  type="submit"
                  variant="primary"
                  disabled={isCaregiverView}
                  isLoading={isSubmitting}
                  className="px-6 w-full sm:w-auto"
                >
                  {editMedId
                    ? t("common.save")
                    : isRTL
                    ? "حفظ الدواء وجدول الجرعات"
                    : "Save Medication & Schedule"}
                </Button>
              </div>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default function NewMedicationPage() {
  return (
    <DashboardLayout>
      <Suspense fallback={<div className="max-w-3xl mx-auto"><SkeletonCard rows={6} /></div>}>
        <MedicationFormInner />
      </Suspense>
    </DashboardLayout>
  );
}
