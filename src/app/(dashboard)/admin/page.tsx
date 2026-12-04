"use client";

import React, { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/toast";
import { useAuth } from "@/lib/firebase/auth-context";
import { useLanguage } from "@/lib/i18n/language-context";
import { getClientAuthHeaders } from "@/lib/firebase/auth-headers";
import { fetchRepositoryCatalogBundle } from "@/features/catalog/actions";
import { Database, ShieldAlert, ShieldCheck, Coins, Plus } from "lucide-react";

type AdminStats = {
  catalogCount: number;
  priceCount: number;
  interactionCount: number;
  source: string;
};

export default function AdminCatalogPage() {
  const { profile } = useAuth();
  const { isRTL } = useLanguage();
  const { showToast } = useToast();

  const isAdmin = profile?.role === "ADMIN";
  const isDemo = Boolean(profile?.uid?.startsWith("demo_"));

  const [stats, setStats] = useState<AdminStats>({
    catalogCount: 0,
    priceCount: 0,
    interactionCount: 0,
    source: "LOADING",
  });
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Catalog form state
  const [catalogId, setCatalogId] = useState("");
  const [brandName, setBrandName] = useState("");
  const [genericName, setGenericName] = useState("");
  const [activeIngredient, setActiveIngredient] = useState("");
  const [strength, setStrength] = useState("");
  const [formType, setFormType] = useState("TABLET");
  const [releaseType, setReleaseType] = useState("IMMEDIATE");
  const [barcodes, setBarcodes] = useState("");

  // Price snapshot form state
  const [priceId, setPriceId] = useState("");
  const [priceCatalogId, setPriceCatalogId] = useState("");
  const [priceBrandName, setPriceBrandName] = useState("");
  const [priceIngredient, setPriceIngredient] = useState("");
  const [priceStrength, setPriceStrength] = useState("");
  const [pricePackSize, setPricePackSize] = useState("30");
  const [priceAmount, setPriceAmount] = useState("100");
  const [priceSource, setPriceSource] = useState("EDA Public Reference Price");

  // Interaction rule form state
  const [interactionId, setInteractionId] = useState("");
  const [ingredientA, setIngredientA] = useState("");
  const [ingredientB, setIngredientB] = useState("");
  const [severity, setSeverity] = useState("MEDIUM");
  const [mechanism, setMechanism] = useState("");
  const [clinicalSummary, setClinicalSummary] = useState("");
  const [recommendation, setRecommendation] = useState("");

  const refreshStats = async () => {
    const bundle = await fetchRepositoryCatalogBundle(isDemo);
    setStats({
      catalogCount: bundle.catalog.length,
      priceCount: bundle.prices.length,
      interactionCount: bundle.interactions.length,
      source: bundle.source,
    });
  };

  useEffect(() => {
    refreshStats().catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isDemo]);

  const submitMutation = async (actionKey: string, payload: Record<string, unknown>, successMsg: string) => {
    setError(null);
    setBusyAction(actionKey);
    try {
      const authHeaders = await getClientAuthHeaders();
      const res = await fetch("/api/admin/catalog", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...authHeaders,
        },
        body: JSON.stringify(payload),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(json.error || `HTTP ${res.status}`);
      }
      showToast({ message: successMsg, variant: "success" });
      await refreshStats();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Catalog update failed.");
    } finally {
      setBusyAction(null);
    }
  };

  return (
    <DashboardLayout>
      <div className="max-w-5xl mx-auto space-y-6 w-full min-w-0">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-hairline">
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl font-semibold text-label-primary tracking-tight flex items-center gap-2">
              <Database className="w-5 h-5 text-accent-primary flex-shrink-0" aria-hidden="true" />
              <span>{isRTL ? "إدارة كتالوج الأدوية والأسعار" : "Formulary & Pricing Administration"}</span>
            </h1>
            <p className="text-xs sm:text-sm text-label-secondary mt-0.5 leading-relaxed">
              {isRTL
                ? "إدارة الأدوية المعتمدة، لقطات الأسعار المؤرخة، وقواعد التداخل الدوائي في قاعدة البيانات."
                : "Maintain curated formulary items, dated price snapshots, and clinical drug-interaction references."}
            </p>
          </div>
          {isAdmin && (
            <Button
              variant="primary"
              size="sm"
              isLoading={busyAction === "SEED_BASELINE"}
              onClick={() =>
                submitMutation(
                  "SEED_BASELINE",
                  { kind: "SEED_BASELINE" },
                  isRTL ? "تمت مزامنة الكتالوج الأساسي بنجاح." : "Baseline catalog seeded to Firestore."
                )
              }
            >
              {isRTL ? "مزامنة البيانات الأساسية" : "Seed Baseline Catalog"}
            </Button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <Card className="p-4">
            <p className="text-xs text-label-tertiary">{isRTL ? "الأدوية المعتمدة" : "Catalog Items"}</p>
            <p className="text-xl font-bold text-label-primary tabular-numbers mt-1">{stats.catalogCount}</p>
          </Card>
          <Card className="p-4">
            <p className="text-xs text-label-tertiary">{isRTL ? "لقطات الأسعار" : "Price Snapshots"}</p>
            <p className="text-xl font-bold text-label-primary tabular-numbers mt-1">{stats.priceCount}</p>
          </Card>
          <Card className="p-4">
            <p className="text-xs text-label-tertiary">{isRTL ? "قواعد التداخل" : "Interaction Rules"}</p>
            <p className="text-xl font-bold text-label-primary tabular-numbers mt-1">{stats.interactionCount}</p>
          </Card>
          <Card className="p-4 flex flex-col justify-between">
            <p className="text-xs text-label-tertiary">{isRTL ? "المصدر النشط" : "Adapter Source"}</p>
            <div className="mt-1">
              <Badge variant={stats.source === "FIRESTORE_ADAPTER" ? "success" : "default"}>
                {stats.source}
              </Badge>
            </div>
          </Card>
        </div>

        {!isAdmin ? (
          <Alert
            variant="warning"
            title={isRTL ? "صلاحية مسؤول النظام مطلوبة" : "Administrator Role Required"}
          >
            {isRTL
              ? "حسابك الحالي لا يملك صلاحية ADMIN لتعديل كتالوج الأدوية المركزي. تقتصر التعديلات السحابية على حسابات مسؤولي النظام المعتمدين."
              : "Your current account does not hold the ADMIN role. Remote catalog, price, and interaction rule mutations are restricted on the server (HTTP 403) to authorized administrators."}
          </Alert>
        ) : (
          <>
            {error && <Alert variant="danger">{error}</Alert>}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <ShieldCheck className="w-4 h-4 text-accent-primary" aria-hidden="true" />
                    <span>{isRTL ? "إضافة / تحديث دواء بالكتالوج" : "Upsert Formulary Catalog Item"}</span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <Input label="Catalog ID" value={catalogId} onChange={(e) => setCatalogId(e.target.value)} placeholder="cat_metformin_850" />
                    <Input label="Brand Name" value={brandName} onChange={(e) => setBrandName(e.target.value)} placeholder="Glucophage" />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <Input label="Generic Name" value={genericName} onChange={(e) => setGenericName(e.target.value)} placeholder="Metformin Hydrochloride" />
                    <Input label="Active Ingredient" value={activeIngredient} onChange={(e) => setActiveIngredient(e.target.value)} placeholder="Metformin" />
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <Input label="Strength" value={strength} onChange={(e) => setStrength(e.target.value)} placeholder="850mg" />
                    <Select label="Form" value={formType} onChange={(e) => setFormType(e.target.value)}>
                      <option value="TABLET">TABLET</option>
                      <option value="CAPSULE">CAPSULE</option>
                      <option value="LIQUID">LIQUID</option>
                      <option value="INJECTION">INJECTION</option>
                      <option value="INHALER">INHALER</option>
                      <option value="DROPS">DROPS</option>
                      <option value="PATCH">PATCH</option>
                    </Select>
                    <Select label="Release" value={releaseType} onChange={(e) => setReleaseType(e.target.value)}>
                      <option value="IMMEDIATE">IMMEDIATE</option>
                      <option value="EXTENDED">EXTENDED</option>
                      <option value="DELAYED">DELAYED</option>
                    </Select>
                  </div>
                  <Input
                    label="Barcodes (comma-separated)"
                    value={barcodes}
                    onChange={(e) => setBarcodes(e.target.value)}
                    placeholder="6221000100999"
                  />
                  <Button
                    variant="primary"
                    size="sm"
                    isLoading={busyAction === "CATALOG_ITEM"}
                    onClick={() =>
                      submitMutation(
                        "CATALOG_ITEM",
                        {
                          kind: "CATALOG_ITEM",
                          catalogId: catalogId.trim(),
                          brandName: brandName.trim(),
                          genericName: genericName.trim(),
                          activeIngredient: activeIngredient.trim(),
                          strength: strength.trim(),
                          form: formType,
                          releaseType,
                          barcodes: barcodes
                            .split(",")
                            .map((b) => b.trim())
                            .filter(Boolean),
                        },
                        "Catalog entry saved."
                      )
                    }
                    className="gap-1.5"
                  >
                    <Plus className="w-4 h-4" aria-hidden="true" />
                    <span>Save Catalog Item</span>
                  </Button>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Coins className="w-4 h-4 text-clinical-success" aria-hidden="true" />
                    <span>{isRTL ? "إضافة / تحديث سعر دواء" : "Upsert Dated Price Snapshot"}</span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <Input label="Price ID" value={priceId} onChange={(e) => setPriceId(e.target.value)} placeholder="pr_glucophage_850" />
                    <Input label="Linked Catalog ID" value={priceCatalogId} onChange={(e) => setPriceCatalogId(e.target.value)} placeholder="cat_metformin_850" />
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <Input label="Brand" value={priceBrandName} onChange={(e) => setPriceBrandName(e.target.value)} />
                    <Input label="Ingredient" value={priceIngredient} onChange={(e) => setPriceIngredient(e.target.value)} />
                    <Input label="Strength" value={priceStrength} onChange={(e) => setPriceStrength(e.target.value)} />
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <Input label="Pack Size" type="number" value={pricePackSize} onChange={(e) => setPricePackSize(e.target.value)} />
                    <Input label="Pack Price (EGP)" type="number" step="0.5" value={priceAmount} onChange={(e) => setPriceAmount(e.target.value)} />
                    <Input label="Source" value={priceSource} onChange={(e) => setPriceSource(e.target.value)} />
                  </div>
                  <Button
                    variant="primary"
                    size="sm"
                    isLoading={busyAction === "PRICE_SNAPSHOT"}
                    onClick={() =>
                      submitMutation(
                        "PRICE_SNAPSHOT",
                        {
                          kind: "PRICE_SNAPSHOT",
                          priceId: priceId.trim(),
                          catalogId: priceCatalogId.trim(),
                          brandName: priceBrandName.trim(),
                          activeIngredient: priceIngredient.trim(),
                          strength: priceStrength.trim(),
                          form: formType,
                          releaseType,
                          packSize: Number(pricePackSize) || 1,
                          packUnit: "tablets",
                          priceAmount: Number(priceAmount) || 0,
                          currency: "EGP",
                          source: priceSource.trim(),
                          observedAt: new Date().toISOString().split("T")[0],
                        },
                        "Price snapshot saved."
                      )
                    }
                    className="gap-1.5"
                  >
                    <Plus className="w-4 h-4" aria-hidden="true" />
                    <span>Save Price Snapshot</span>
                  </Button>
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <ShieldAlert className="w-4 h-4 text-clinical-warning" aria-hidden="true" />
                  <span>{isRTL ? "إضافة قاعدة تداخل دوائي" : "Upsert Clinical Interaction Rule"}</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <Input label="Rule ID" value={interactionId} onChange={(e) => setInteractionId(e.target.value)} placeholder="int_warfarin_nsaid" />
                  <Input label="Ingredient A" value={ingredientA} onChange={(e) => setIngredientA(e.target.value)} placeholder="warfarin" />
                  <Input label="Ingredient B" value={ingredientB} onChange={(e) => setIngredientB(e.target.value)} placeholder="ibuprofen" />
                  <Select label="Severity" value={severity} onChange={(e) => setSeverity(e.target.value)}>
                    <option value="LOW">LOW</option>
                    <option value="MEDIUM">MEDIUM</option>
                    <option value="HIGH">HIGH</option>
                  </Select>
                </div>
                <Input label="Mechanism" value={mechanism} onChange={(e) => setMechanism(e.target.value)} />
                <Input label="Clinical Summary" value={clinicalSummary} onChange={(e) => setClinicalSummary(e.target.value)} />
                <Input label="Recommendation" value={recommendation} onChange={(e) => setRecommendation(e.target.value)} />
                <Button
                  variant="primary"
                  size="sm"
                  isLoading={busyAction === "INTERACTION_RULE"}
                  onClick={() =>
                    submitMutation(
                      "INTERACTION_RULE",
                      {
                        kind: "INTERACTION_RULE",
                        interactionId: interactionId.trim(),
                        ingredientA: ingredientA.trim().toLowerCase(),
                        ingredientB: ingredientB.trim().toLowerCase(),
                        severity,
                        mechanism: mechanism.trim(),
                        clinicalSummary: clinicalSummary.trim(),
                        recommendation: recommendation.trim(),
                        source: "Clinical Formulary Governance",
                        versionDate: new Date().toISOString().split("T")[0],
                      },
                      "Interaction rule saved."
                    )
                  }
                  className="gap-1.5"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>Save Interaction Rule</span>
                </Button>
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
