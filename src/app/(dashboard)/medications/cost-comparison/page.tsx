"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/lib/firebase/auth-context";
import { useCaregiverContext } from "@/lib/caregivers/caregiver-context";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { SkeletonCard } from "@/components/ui/skeleton";
import { useLanguage } from "@/lib/i18n/language-context";
import { translateMedicationName } from "@/lib/i18n/translations";
import {
  Search,
  Coins,
  ShieldAlert,
  ArrowLeft,
  Clock,
  ExternalLink,
  AlertTriangle,
} from "lucide-react";
import { getMedications } from "@/features/medications/actions";
import { fetchRepositoryCatalogBundle } from "@/features/catalog/actions";
import {
  MEDICATION_CATALOG,
  MEDICINE_PRICES,
  findMedicineCostAlternatives,
  searchMedicineCatalog,
} from "@/lib/catalog/medicine-catalog";
import type { Medication, MedicationCatalogItem, MedicationForm, MedicinePrice } from "@/types";

function CostComparisonContent() {
  const { profile, isDemoUser } = useAuth();
  const { activePatientId } = useCaregiverContext();
  const { t, language, isRTL } = useLanguage();
  const searchParams = useSearchParams();
  const medIdParam = searchParams.get("medId");

  const [medications, setMedications] = useState<Medication[]>([]);
  const [selectedName, setSelectedName] = useState("Metformin HCl");
  const [selectedIngredient, setSelectedIngredient] = useState("Metformin");
  const [selectedStrength, setSelectedStrength] = useState("500mg");
  const [selectedForm, setSelectedForm] = useState<MedicationForm>("TABLET");
  const [selectedReleaseType, setSelectedReleaseType] = useState<string>("");
  const [catalogList, setCatalogList] = useState<MedicationCatalogItem[]>(MEDICATION_CATALOG);
  const [priceList, setPriceList] = useState<MedicinePrice[]>(MEDICINE_PRICES);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    fetchRepositoryCatalogBundle(isDemoUser).then((bundle) => {
      setCatalogList(bundle.catalog);
      setPriceList(bundle.prices);
    });
  }, [isDemoUser]);

  useEffect(() => {
    const uid = activePatientId || profile?.uid;
    if (!uid) return;
    getMedications(uid).then((meds) => {
      setMedications(meds);
      if (medIdParam) {
        const target = meds.find((m) => m.id === medIdParam);
        if (target) {
          setSelectedName(target.name);
          setSelectedIngredient(target.activeIngredient || target.name);
          setSelectedStrength(target.strength);
          setSelectedForm(target.form);
          setSelectedReleaseType(target.releaseType || "");
        }
      }
    });
  }, [activePatientId, profile?.uid, medIdParam]);

  const catalogMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return catalogList.slice(0, 8);
    return catalogList.filter(
      (item) =>
        item.brandName.toLowerCase().includes(q) ||
        item.genericName.toLowerCase().includes(q) ||
        item.activeIngredient.toLowerCase().includes(q) ||
        (item.arabicBrandName || "").includes(q)
    );
  }, [searchQuery, catalogList]);

  const comparison = useMemo(
    () =>
      findMedicineCostAlternatives(
        {
          name: selectedName,
          activeIngredient: selectedIngredient,
          strength: selectedStrength,
          form: selectedForm,
          releaseType: selectedReleaseType || undefined,
        },
        new Date(),
        { catalog: catalogList, prices: priceList }
      ),
    [selectedName, selectedIngredient, selectedStrength, selectedForm, selectedReleaseType, catalogList, priceList]
  );

  const selectPatientMed = (med: Medication) => {
    setSelectedName(med.name);
    setSelectedIngredient(med.activeIngredient || med.name);
    setSelectedStrength(med.strength);
    setSelectedForm(med.form);
    setSelectedReleaseType(med.releaseType || "");
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 w-full min-w-0">
      <div className="space-y-1.5 pb-2 border-b border-hairline">
        <Link
          href="/medications"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-label-secondary hover:text-label-primary min-h-[24px] py-1"
        >
          <ArrowLeft className="w-3.5 h-3.5 rtl:rotate-180" aria-hidden="true" />
          <span>{t("costComparison.backToMeds")}</span>
        </Link>
        <h1 className="text-lg sm:text-xl font-semibold text-label-primary flex items-center gap-2 tracking-tight">
          <Coins className="w-5 h-5 text-accent-primary flex-shrink-0" aria-hidden="true" />
          <span>{t("costComparison.title")}</span>
        </h1>
        <p className="text-xs sm:text-sm text-label-secondary">
          {t("costComparison.subtitle")}
        </p>
      </div>

      {/* Mobile horizontal prescription strip (< lg) */}
      {medications.length > 0 && (
        <div className="lg:hidden space-y-2">
          <span className="text-xs font-bold uppercase tracking-wider text-label-tertiary block">
            {t("costComparison.yourPrescriptions")}
          </span>
          <div className="flex gap-2 overflow-x-auto pb-1.5">
            {medications.map((m) => {
              const active = selectedName === m.name && selectedStrength === m.strength;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => selectPatientMed(m)}
                  aria-pressed={active}
                  className={`flex-shrink-0 inline-flex items-center gap-2 px-3.5 py-2 rounded-md border text-xs font-semibold transition-colors ${
                    active
                      ? "border-accent-primary bg-accent-tint text-accent-primary"
                      : "border-control bg-surface-card text-label-secondary"
                  }`}
                >
                  <span>{translateMedicationName(m.name, language)}</span>
                  <Badge variant="default">
                    <bdi dir="ltr">{m.strength}</bdi>
                  </Badge>
                </button>
              );
            })}
          </div>
        </div>
      )}

      <Alert variant="warning" title={isRTL ? "تنبيه سريري مهم" : "Pharmacist & Physician Confirmation Required"}>
        {isRTL ? t("costComparison.clinicalNote") : comparison.disclaimer}
      </Alert>

      {/* Active Medications Selector + Catalog Search + Direct Results */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <Card className="h-fit">
          <CardHeader className="pb-3 border-b border-hairline">
            <CardTitle as="h2" className="text-sm font-bold">
              {t("costComparison.yourPrescriptions")}
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-4 space-y-3">
            <div className="hidden lg:block space-y-2">
              {medications.length === 0 ? (
                <p className="text-xs text-label-tertiary">
                  {isRTL ? "لا توجد وصفات محفوظة حالياً." : "No saved prescriptions found yet."}
                </p>
              ) : (
                medications.map((m) => {
                  const active = selectedName === m.name && selectedStrength === m.strength;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => selectPatientMed(m)}
                      className={`w-full text-start p-3 rounded-md border text-xs transition-colors ${
                        active
                          ? "border-accent-primary bg-accent-tint text-label-primary"
                          : "border-hairline hover:bg-surface-elevated text-label-secondary"
                      }`}
                    >
                      <div className="font-bold flex items-center justify-between gap-2 text-label-primary">
                        <span className="truncate">{translateMedicationName(m.name, language)}</span>
                        <Badge variant="default">
                          <bdi dir="ltr">{m.strength}</bdi>
                        </Badge>
                      </div>
                      <div className="text-[11px] text-label-tertiary mt-0.5">
                        {m.activeIngredient || (isRTL ? "مستنتج من الاسم" : "Inferred from brand")} &bull; {m.form}
                      </div>
                    </button>
                  );
                })
              )}
            </div>

            <div className="lg:pt-3 lg:border-t lg:border-hairline space-y-2">
              <Input
                label={t("costComparison.searchLabel")}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={isRTL ? "ابحث باسم الدواء أو المادة..." : "Search brand or ingredient..."}
                leadingIcon={<Search className="w-3.5 h-3.5" aria-hidden="true" />}
              />
              {searchQuery.trim() && (
                <div className="max-h-48 overflow-y-auto space-y-1">
                  {catalogMatches.slice(0, 6).map((item) => (
                    <button
                      key={item.catalogId}
                      type="button"
                      onClick={() => {
                        setSelectedName(item.brandName);
                        setSelectedIngredient(item.activeIngredient);
                        setSelectedStrength(item.strength);
                        setSelectedForm(item.form);
                      }}
                      className="w-full text-start px-3 py-2 rounded-md border border-hairline text-xs hover:bg-surface-elevated"
                    >
                      <span className="font-semibold text-label-primary">{item.brandName}</span>{" "}
                      <span className="text-label-tertiary">
                        ({item.activeIngredient} <bdi dir="ltr">{item.strength}</bdi>)
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Direct Comparison Results */}
        <div className="lg:col-span-2 space-y-5">
          <Card>
            <CardHeader className="pb-4 border-b border-hairline space-y-3">
              <div>
                <CardTitle as="h2" className="text-base font-bold">
                  {t("costComparison.directMatches")}
                </CardTitle>
                <p className="text-xs text-label-secondary mt-0.5">
                  {isRTL ? "الدواء المستهدف:" : "Target:"}{" "}
                  <span className="font-semibold text-label-primary">{translateMedicationName(selectedName, language)}</span> &bull;{" "}
                  {isRTL ? "المادة الفعالة:" : "Ingredient:"}{" "}
                  <span className="font-semibold capitalize">{comparison.matchedIngredient || "—"}</span> &bull;{" "}
                  <bdi dir="ltr">{selectedStrength}</bdi> {selectedForm}
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input
                  label={t("costComparison.strengthLabel")}
                  value={selectedStrength}
                  onChange={(e) => setSelectedStrength(e.target.value)}
                  placeholder="e.g. 500mg"
                />
                <Select
                  label={t("costComparison.formLabel")}
                  value={selectedForm}
                  onChange={(e) => setSelectedForm(e.target.value as MedicationForm)}
                >
                  <option value="TABLET">TABLET</option>
                  <option value="CAPSULE">CAPSULE</option>
                  <option value="LIQUID">LIQUID</option>
                  <option value="INJECTION">INJECTION</option>
                  <option value="PATCH">PATCH</option>
                </Select>
              </div>
            </CardHeader>

            <CardContent className="pt-4">
              {comparison.directOptions.length === 0 ? (
                <div className="p-6 text-center rounded-md bg-surface-elevated border border-dashed border-hairline space-y-2.5">
                  <AlertTriangle className="w-6 h-6 text-clinical-warning mx-auto" aria-hidden="true" />
                  <p className="text-sm font-semibold text-label-primary">
                    {isRTL
                      ? "لا توجد سجلات أسعار مطابقة لهذا التركيز تماماً"
                      : "No exact-strength price records found in local catalog"}
                  </p>
                  <p className="text-xs text-label-secondary max-w-md mx-auto">
                    {isRTL
                      ? "تشمل التركيبات المتاحة: Metformin 500mg و Atorvastatin 20mg و Lisinopril 10mg."
                      : "Seeded formulations include Metformin (500mg), Atorvastatin (20mg), Lisinopril (10mg), and Bisoprolol (5mg)."}
                  </p>
                  <div className="flex flex-wrap justify-center gap-2 pt-2">
                    {MEDICATION_CATALOG.slice(0, 4).map((item) => (
                      <Button
                        key={item.catalogId}
                        variant="outline"
                        size="sm"
                        className=""
                        onClick={() => {
                          setSelectedName(item.brandName);
                          setSelectedIngredient(item.activeIngredient);
                          setSelectedStrength(item.strength);
                          setSelectedForm(item.form);
                        }}
                      >
                        <bdi dir="ltr">
                          {item.activeIngredient} {item.strength}
                        </bdi>
                      </Button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  {comparison.directOptions.map((opt, idx) => (
                    <div
                      key={opt.priceId}
                      className={`p-4 rounded-lg border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                        idx === 0
                          ? "border-emerald-300 dark:border-emerald-800 bg-emerald-50/40 dark:bg-emerald-950/20"
                          : "border-hairline bg-surface-card"
                      }`}
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-label-primary text-sm">
                            {opt.brandName}
                          </span>
                          {opt.arabicBrandName && (
                            <span className="text-xs text-label-tertiary">({opt.arabicBrandName})</span>
                          )}
                          {idx === 0 && (
                            <Badge variant="success">
                              {isRTL ? "أقل سعر للوحدة" : "Lowest Unit Price"}
                            </Badge>
                          )}
                          {opt.isStalePrice && (
                            <Badge variant="warning" className="gap-1">
                              <Clock className="w-3 h-3" aria-hidden="true" />
                              <span>{isRTL ? "سعر مرجعي قديم" : "Older Snapshot"}</span>
                            </Badge>
                          )}
                        </div>
                        <p className="text-xs text-label-secondary">
                          {opt.activeIngredient} <bdi dir="ltr">{opt.strength}</bdi> &bull;{" "}
                          {isRTL ? "عبوة" : "Pack"} <bdi dir="ltr">{opt.packSize}</bdi> {opt.packUnit} &bull;{" "}
                          <bdi dir="ltr" className="font-semibold text-label-primary">
                            {opt.priceAmount} {opt.currency}
                          </bdi>
                        </p>
                        <p className="text-xs text-label-tertiary flex items-center gap-1.5">
                          <ExternalLink className="w-3 h-3 flex-shrink-0" aria-hidden="true" />
                          <span>
                            {opt.source} &bull; <bdi dir="ltr">{opt.observedAt}</bdi>
                          </span>
                        </p>
                      </div>

                      <div className="sm:text-end tabular-numbers">
                        <div className="text-lg font-semibold text-accent-primary">
                          <bdi dir="ltr">
                            {opt.pricePerUnit.toFixed(2)} {opt.currency}
                          </bdi>
                          <span className="text-xs font-normal text-label-tertiary"> / unit</span>
                        </div>
                        <div className="text-xs text-label-secondary">
                          {isRTL ? "التقدير الشهري (1/يوم):" : "Est. 30-day supply:"}{" "}
                          <bdi dir="ltr" className="font-semibold text-label-primary">
                            {opt.estimated30DayCost.toFixed(0)} {opt.currency}
                          </bdi>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {comparison.otherStrengthOptions.length > 0 && (
                <div className="mt-5 pt-4 border-t border-hairline space-y-2">
                  <h3 className="text-xs font-bold text-label-primary flex items-center gap-1.5">
                    <ShieldAlert className="w-4 h-4 text-clinical-warning" aria-hidden="true" />
                    <span>{t("costComparison.otherStrengths")}</span>
                  </h3>
                  <p className="text-xs text-label-secondary">
                    {isRTL
                      ? `تحتوي هذه البدائل على ${comparison.matchedIngredient} بتركيز مختلف ولا يُستبدل بها تلقائياً.`
                      : `These contain ${comparison.matchedIngredient} in another strength and are separated so unequal doses are not compared directly.`}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {comparison.otherStrengthOptions.map((alt) => (
                      <div
                        key={alt.priceId}
                        className="p-2.5 rounded border border-hairline bg-surface-elevated text-xs flex items-center justify-between gap-2"
                      >
                        <div>
                          <span className="font-semibold text-label-primary">{alt.brandName}</span>{" "}
                          <span className="text-clinical-warning font-semibold">
                            <bdi dir="ltr">{alt.strength}</bdi>
                          </span>
                        </div>
                        <span className="tabular-numbers font-semibold text-label-primary">
                          <bdi dir="ltr">
                            {alt.pricePerUnit.toFixed(2)} {alt.currency}/unit
                          </bdi>
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

export default function CostComparisonPage() {
  return (
    <DashboardLayout>
      <Suspense fallback={<div className="max-w-5xl mx-auto"><SkeletonCard rows={6} /></div>}>
        <CostComparisonContent />
      </Suspense>
    </DashboardLayout>
  );
}
