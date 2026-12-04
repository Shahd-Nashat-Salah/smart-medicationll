"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useAuth } from "@/lib/firebase/auth-context";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { LabSubNav } from "@/components/layout/lab-subnav";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert } from "@/components/ui/alert";
import { EmptyState } from "@/components/ui/empty-state";
import { SkeletonCard } from "@/components/ui/skeleton";
import { ResponsiveDataList } from "@/components/ui/responsive-data-list";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/table";
import { LineChart as LineChartIcon, Upload, ExternalLink } from "lucide-react";
import { LabResult } from "@/types";
import { getConfirmedLabResults } from "@/features/laboratory/actions";
import { analyzeBiomarkerTrend } from "@/lib/laboratory/analytics";
import { useCaregiverContext } from "@/lib/caregivers/caregiver-context";
import { useLanguage } from "@/lib/i18n/language-context";
import { translateBiomarkerName } from "@/lib/i18n/translations";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ReferenceArea,
  ReferenceLine,
} from "recharts";

interface ChartDotProps {
  cx?: number;
  cy?: number;
  payload?: {
    isOutOfRange?: boolean;
  };
}

function CustomTrendDot({ cx, cy, payload }: ChartDotProps) {
  if (typeof cx !== "number" || typeof cy !== "number") return null;
  if (payload?.isOutOfRange) {
    // Diamond marker in clinical-danger crimson for colorblind shape distinction
    const r = 6;
    const pts = `${cx},${cy - r} ${cx + r},${cy} ${cx},${cy + r} ${cx - r},${cy}`;
    return (
      <polygon
        points={pts}
        fill="var(--clinical-danger)"
        stroke="var(--surface-card)"
        strokeWidth={2}
      />
    );
  }
  return (
    <circle
      cx={cx}
      cy={cy}
      r={4.5}
      fill="var(--accent-primary)"
      stroke="var(--surface-card)"
      strokeWidth={2}
    />
  );
}

function LabTrendsContent() {
  const { profile } = useAuth();
  const { activePatientId, hasScope, isCaregiverView, activePatientName } = useCaregiverContext();
  const { t, language, isRTL } = useLanguage();
  const searchParams = useSearchParams();
  const queryBiomarker = searchParams.get("biomarker");

  const [results, setResults] = useState<LabResult[]>([]);
  const [selectedBiomarker, setSelectedBiomarker] = useState<string>(queryBiomarker || "Hemoglobin A1c");
  const [loading, setLoading] = useState(true);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  const targetUid = activePatientId || profile?.uid || "";

  useEffect(() => {
    if (typeof window !== "undefined" && window.matchMedia) {
      const mql = window.matchMedia("(prefers-reduced-motion: reduce)");
      setPrefersReducedMotion(mql.matches);
      const onChange = () => setPrefersReducedMotion(mql.matches);
      mql.addEventListener("change", onChange);
      return () => mql.removeEventListener("change", onChange);
    }
  }, []);

  useEffect(() => {
    if (targetUid && (!isCaregiverView || hasScope("VIEW_LAB_RESULTS"))) {
      loadResults(targetUid);
    } else {
      setResults([]);
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [targetUid, isCaregiverView, hasScope]);

  const loadResults = async (uid: string) => {
    setLoading(true);
    try {
      const data = await getConfirmedLabResults(uid);
      setResults(data);

      if (data.length > 0) {
        const uniqueNames = Array.from(new Set(data.map((r) => r.testName)));
        if (queryBiomarker && uniqueNames.includes(queryBiomarker)) {
          setSelectedBiomarker(queryBiomarker);
        } else if (!uniqueNames.includes(selectedBiomarker)) {
          setSelectedBiomarker(uniqueNames.includes("Hemoglobin A1c") ? "Hemoglobin A1c" : uniqueNames[0]);
        }
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (queryBiomarker && results.some((r) => r.testName === queryBiomarker)) {
      setSelectedBiomarker(queryBiomarker);
    }
  }, [queryBiomarker, results]);

  const availableBiomarkers = Array.from(new Set(results.map((r) => r.testName)));
  const trendAnalysis = analyzeBiomarkerTrend(results, selectedBiomarker);
  const currentBiomarkerResults = trendAnalysis.points;

  const chartData = currentBiomarkerResults
    .filter((r) => r.isCompatible)
    .map((r) => ({
      date: r.collectionDate,
      value: r.normalizedValue,
      unit: r.normalizedUnit,
      refLow: r.normalizedRefLow,
      refHigh: r.normalizedRefHigh,
      isOutOfRange: r.isOutOfRange,
    }));

  const activeRefLow = currentBiomarkerResults[0]?.normalizedRefLow ?? null;
  const activeRefHigh = currentBiomarkerResults[0]?.normalizedRefHigh ?? null;
  const activeUnit = trendAnalysis.primaryUnit;
  const hasUnitMismatch = trendAnalysis.distinctRawUnits.length > 1;

  // Always include reference range bounds inside Y-axis domain so normal range band is never clipped
  const yDomain: [number | "auto", number | "auto"] = (() => {
    const vals = chartData.map((d) => d.value);
    if (activeRefLow !== null) vals.push(activeRefLow);
    if (activeRefHigh !== null) vals.push(activeRefHigh);
    if (vals.length === 0) return ["auto", "auto"];
    const minV = Math.min(...vals);
    const maxV = Math.max(...vals);
    const span = Math.max(maxV - minV, 1);
    const pad = Number((span * 0.14).toFixed(2));
    return [Math.max(0, Number((minV - pad).toFixed(2))), Number((maxV + pad).toFixed(2))];
  })();

  return (
    <div className="space-y-6 max-w-6xl mx-auto w-full min-w-0">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2 border-b border-hairline">
        <div className="min-w-0">
          <h1 className="text-xl sm:text-2xl font-semibold text-label-primary tracking-tight break-words">
            {t("labTrends.title")}
          </h1>
          <p className="text-xs sm:text-sm text-label-secondary mt-0.5 leading-relaxed">
            {t("labTrends.subtitle")}
          </p>
        </div>

        {!isCaregiverView && (
          <Link href="/lab-reports/upload" className="w-full sm:w-auto">
            <Button variant="primary" size="sm" className="gap-2 font-semibold w-full sm:w-auto">
              <Upload className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
              <span>{t("labReports.uploadButton")}</span>
            </Button>
          </Link>
        )}
      </div>

      <LabSubNav />

      {!hasScope("VIEW_LAB_RESULTS") && isCaregiverView && (
        <Alert variant="warning" title={isRTL ? "صلاحية محدودة" : "Restricted Access"}>
          {isRTL
            ? `ليست لديك صلاحية عرض النتائج المخبرية للمريض ${activePatientName}.`
            : `You do not have VIEW_LAB_RESULTS permission scope for ${activePatientName}.`}
        </Alert>
      )}

      {(hasUnitMismatch || trendAnalysis.warningMessage) && (
        <Alert
          variant={trendAnalysis.hasUnconvertibleUnitConflict ? "danger" : "warning"}
          title={
            trendAnalysis.hasUnconvertibleUnitConflict
              ? isRTL
                ? "تعذر دمج وحدات قياس غير متوافقة"
                : "Incompatible Measurement Units — Trend Suspended"
              : isRTL
              ? "تم رصد وتحويل وحدات قياس مختلفة"
              : "Normalized Across Differing Units"
          }
        >
          {trendAnalysis.warningMessage ||
            `Records contain differing units (${trendAnalysis.distinctRawUnits.join(", ")}).`}
        </Alert>
      )}

      {loading ? (
        <div className="space-y-5">
          <SkeletonCard rows={6} />
          <SkeletonCard rows={4} />
        </div>
      ) : results.length === 0 ? (
        <Card>
          <EmptyState
            icon={LineChartIcon}
            title={isRTL ? "لا توجد نتائج مخبرية معتمدة" : "No Confirmed Lab Results"}
            description={
              isRTL
                ? "ارفع تقريراً مخبرياً وأكّد النتائج المستخرجة لرسم وتتبع مؤشراتك الصحية عبر الزمن."
                : "Upload a lab report and confirm extracted values to visualize your historical biomarker trends."
            }
            action={
              !isCaregiverView ? (
                <Link href="/lab-reports/upload">
                  <Button variant="primary" size="md" className="">
                    {t("labReports.uploadButton")}
                  </Button>
                </Link>
              ) : undefined
            }
          />
        </Card>
      ) : (
        <div className="space-y-6">
          {/* Biomarker Selector Chips */}
          <div
            role="group"
            aria-label={t("labTrends.selectBiomarker")}
            className="flex flex-wrap items-center gap-2 w-full"
          >
            {availableBiomarkers.map((name) => {
              const selected = selectedBiomarker === name;
              return (
                <button
                  key={name}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setSelectedBiomarker(name)}
                  className={`px-3.5 py-2 rounded-md text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap flex-shrink-0 border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary ${
                    selected
                      ? "bg-accent-primary text-[color:var(--accent-on-primary)] border-accent-primary shadow-subtle"
                      : "bg-surface-card text-label-secondary border-control hover:text-label-primary"
                  }`}
                >
                  {translateBiomarkerName(name, language)}
                </button>
              );
            })}
          </div>

          {/* Interactive Chart Card */}
          <Card className="p-4 sm:p-6">
            <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-hairline pb-4 p-0">
              <div className="min-w-0">
                <CardTitle as="h2" className="text-base sm:text-lg font-bold flex flex-wrap items-center gap-2">
                  <span>{translateBiomarkerName(selectedBiomarker, language)}</span>
                  <span className="text-xs sm:text-sm font-normal text-label-secondary">
                    (<bdi dir="ltr">{activeUnit}</bdi>)
                  </span>
                  {trendAnalysis.deltaAbsolute !== null && (
                    <Badge
                      variant={
                        trendAnalysis.direction === "STABLE"
                          ? "default"
                          : trendAnalysis.deltaAbsolute > 0
                          ? "warning"
                          : "info"
                      }
                    >
                      {isRTL ? "التغير:" : "Delta:"}{" "}
                      <bdi dir="ltr">
                        {trendAnalysis.deltaAbsolute > 0 ? "+" : ""}
                        {trendAnalysis.deltaAbsolute} {activeUnit}
                        {trendAnalysis.deltaPercent !== null ? ` (${trendAnalysis.deltaPercent}%)` : ""}
                      </bdi>
                    </Badge>
                  )}
                </CardTitle>
                <p className="text-xs text-label-secondary mt-1 leading-relaxed tabular-numbers">
                  {activeRefLow !== null && activeRefHigh !== null ? (
                    <>
                      {isRTL ? "النطاق المرجعي الطبيعي:" : "Normal clinical reference interval:"}{" "}
                      <bdi dir="ltr" className="font-semibold text-label-primary">
                        {activeRefLow} - {activeRefHigh} {activeUnit}
                      </bdi>
                    </>
                  ) : activeRefHigh !== null ? (
                    <>
                      {isRTL ? "المستوى المستهدف:" : "Target upper threshold:"}{" "}
                      <bdi dir="ltr" className="font-semibold text-label-primary">
                        &lt; {activeRefHigh} {activeUnit}
                      </bdi>
                    </>
                  ) : isRTL ? (
                    "النطاق المرجعي غير محدد"
                  ) : (
                    "Reference interval not defined"
                  )}
                </p>
              </div>

              {/* Dual-encoded shape + color legend */}
              <div className="flex flex-wrap items-center gap-3 text-xs">
                <span className="inline-flex items-center gap-1.5 font-medium text-label-secondary">
                  <span
                    className="w-2.5 h-2.5 rounded-full bg-accent-primary inline-block flex-shrink-0"
                    aria-hidden="true"
                  />
                  <span>{isRTL ? "قراءة طبيعية" : "In Range"}</span>
                </span>
                <span className="inline-flex items-center gap-1.5 font-medium text-clinical-danger">
                  <span
                    className="w-2.5 h-2.5 rotate-45 bg-clinical-danger inline-block flex-shrink-0"
                    aria-hidden="true"
                  />
                  <span>{t("labReports.outOfRange")}</span>
                </span>
                {activeRefLow !== null && activeRefHigh !== null && (
                  <span className="inline-flex items-center gap-1.5 font-medium text-clinical-success">
                    <span
                      className="w-3 h-3 rounded-sm bg-emerald-500/20 border border-clinical-success inline-block flex-shrink-0"
                      aria-hidden="true"
                    />
                    <span>{t("labTrends.normalRangeBand")}</span>
                  </span>
                )}
              </div>
            </CardHeader>

            <CardContent className="pt-6 p-0">
              {trendAnalysis.hasUnconvertibleUnitConflict ? (
                <div className="p-10 text-center text-xs sm:text-sm text-clinical-danger bg-rose-50/40 dark:bg-rose-950/20 rounded-md">
                  {isRTL
                    ? `تم إيقاف الرسم البياني مؤقتاً لاختلاف وحدات القياس غير القابلة للتحويل (${trendAnalysis.distinctRawUnits.join(" / ")}). راجع الجدول أدناه.`
                    : `Chart rendering is suspended because readings use non-convertible units (${trendAnalysis.distinctRawUnits.join(" vs ")}). Review individual readings below.`}
                </div>
              ) : (
                <div className="w-full h-72 sm:h-80 md:h-96" dir="ltr">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart
                      data={chartData}
                      margin={{ top: 20, right: isRTL ? 6 : 16, left: isRTL ? 16 : 0, bottom: 20 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.25} />
                      <XAxis
                        dataKey="date"
                        reversed={isRTL}
                        stroke="var(--label-tertiary)"
                        fontSize={11}
                        tickLine={false}
                      />
                      <YAxis
                        orientation={isRTL ? "right" : "left"}
                        stroke="var(--label-tertiary)"
                        fontSize={11}
                        tickLine={false}
                        domain={yDomain}
                      />
                      <Tooltip
                        content={({ active, payload }) => {
                          if (!active || !payload || !payload.length) return null;
                          const data = payload[0].payload as (typeof chartData)[number];
                          return (
                            <div
                              dir={isRTL ? "rtl" : "ltr"}
                              className="bg-surface-card text-label-primary p-3 rounded-md border border-hairline shadow-dialog text-xs space-y-1"
                            >
                              <p className="font-bold tabular-numbers">
                                <bdi dir="ltr">{data.date}</bdi>
                              </p>
                              <p className="text-accent-primary font-semibold text-sm tabular-numbers">
                                <bdi dir="ltr">
                                  {data.value} {data.unit}
                                </bdi>
                              </p>
                              <p className="text-label-secondary">
                                {t("common.status")}:{" "}
                                <span
                                  className={`font-semibold ${
                                    data.isOutOfRange ? "text-clinical-danger" : "text-clinical-success"
                                  }`}
                                >
                                  {data.isOutOfRange ? t("labReports.outOfRange") : t("labReports.inRange")}
                                </span>
                              </p>
                            </div>
                          );
                        }}
                      />

                      {activeRefLow !== null && activeRefHigh !== null && (
                        <ReferenceArea
                          y1={activeRefLow}
                          y2={activeRefHigh}
                          fill="#047857"
                          fillOpacity={0.13}
                        />
                      )}
                      {activeRefHigh !== null && (
                        <ReferenceLine
                          y={activeRefHigh}
                          stroke="var(--clinical-success)"
                          strokeDasharray="4 4"
                          label={{
                            value: isRTL ? `الحد الأعلى ${activeRefHigh}` : `Upper ${activeRefHigh}`,
                            position: "insideTopRight",
                            fill: "var(--clinical-success)",
                            fontSize: 10,
                          }}
                        />
                      )}
                      {activeRefLow !== null && (
                        <ReferenceLine
                          y={activeRefLow}
                          stroke="var(--clinical-success)"
                          strokeDasharray="4 4"
                          label={{
                            value: isRTL ? `الحد الأدنى ${activeRefLow}` : `Lower ${activeRefLow}`,
                            position: "insideBottomRight",
                            fill: "var(--clinical-success)",
                            fontSize: 10,
                          }}
                        />
                      )}

                      <Line
                        type="monotone"
                        dataKey="value"
                        stroke="var(--accent-primary)"
                        strokeWidth={2.5}
                        isAnimationActive={false}
                        dot={<CustomTrendDot />}
                        activeDot={{ r: 6.5, fill: "var(--accent-primary)" }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Historical Readings Table / Mobile Cards */}
          <Card className="p-0 overflow-hidden">
            <CardHeader className="border-b border-hairline p-4 sm:p-5">
              <CardTitle as="h2" className="text-base font-bold">
                {translateBiomarkerName(selectedBiomarker, language)} —{" "}
                {isRTL ? "جدول القراءات التاريخية" : "Historical Readings"}
              </CardTitle>
            </CardHeader>
            <CardContent className="p-3 sm:p-0">
              <ResponsiveDataList<typeof currentBiomarkerResults[number]>
                items={currentBiomarkerResults}
                keyExtractor={(r) => r.id}
                emptyState={
                  <EmptyState
                    size="compact"
                    title={t("labTrends.noTrendData")}
                  />
                }
                renderTable={() => (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>{isRTL ? "تاريخ العينة" : "Collection Date"}</TableHead>
                        <TableHead>{t("labReports.measuredValue")}</TableHead>
                        <TableHead>{t("labReports.unit")}</TableHead>
                        <TableHead>{t("labReports.refRange")}</TableHead>
                        <TableHead>{t("labReports.flag")}</TableHead>
                        <TableHead>{isRTL ? "التقرير المصدري" : "Source Report"}</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {currentBiomarkerResults.map((r) => (
                        <TableRow key={r.id}>
                          <TableCell className="font-semibold text-label-primary tabular-numbers">
                            <bdi dir="ltr">{r.collectionDate}</bdi>
                          </TableCell>
                          <TableCell className="font-semibold text-label-primary tabular-numbers">
                            <bdi dir="ltr">{r.numericValue}</bdi>
                            {r.wasConverted && (
                              <span className="block text-[11px] font-normal text-label-tertiary">
                                <bdi dir="ltr">
                                  Plot: {r.normalizedValue} {r.normalizedUnit}
                                </bdi>
                              </span>
                            )}
                          </TableCell>
                          <TableCell className="text-label-secondary">
                            <bdi dir="ltr">{r.unit}</bdi>
                          </TableCell>
                          <TableCell className="text-xs text-label-tertiary whitespace-nowrap tabular-numbers">
                            <bdi dir="ltr">
                              {r.referenceLow != null && r.referenceHigh != null
                                ? `${r.referenceLow} – ${r.referenceHigh}`
                                : r.referenceHigh != null
                                ? `< ${r.referenceHigh}`
                                : r.referenceLow != null
                                ? `≥ ${r.referenceLow}`
                                : "—"}
                            </bdi>
                          </TableCell>
                          <TableCell>
                            <Badge variant={r.isOutOfRange ? "danger" : "success"}>
                              {r.isOutOfRange ? t("labReports.outOfRange") : t("labReports.inRange")}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-xs">
                            <Link
                              href={`/lab-reports/${r.reportId}`}
                              className="inline-flex items-center gap-1 min-h-[24px] font-semibold text-accent-primary hover:underline max-w-[180px] truncate"
                            >
                              <span className="truncate">{r.reportFileName || r.reportId}</span>
                              <ExternalLink className="w-3 h-3 flex-shrink-0" aria-hidden="true" />
                            </Link>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
                renderMobileCard={(r) => (
                  <div className="p-4 rounded-lg border border-hairline bg-surface-card space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-xs text-label-secondary tabular-numbers">
                        <bdi dir="ltr">{r.collectionDate}</bdi>
                      </span>
                      <Badge variant={r.isOutOfRange ? "danger" : "success"}>
                        {r.isOutOfRange ? t("labReports.outOfRange") : t("labReports.inRange")}
                      </Badge>
                    </div>
                    <div className="flex items-baseline justify-between gap-2 tabular-numbers">
                      <span className="text-base font-semibold text-label-primary">
                        <bdi dir="ltr">
                          {r.numericValue} {r.unit}
                        </bdi>
                      </span>
                      <span className="text-xs text-label-tertiary">
                        <bdi dir="ltr">
                          {r.referenceLow !== null && r.referenceHigh !== null
                            ? `${r.referenceLow} - ${r.referenceHigh}`
                            : "—"}
                        </bdi>
                      </span>
                    </div>
                    <Link
                      href={`/lab-reports/${r.reportId}`}
                      className="inline-flex items-center gap-1 min-h-[24px] text-xs font-semibold text-accent-primary hover:underline"
                    >
                      <span className="truncate">{r.reportFileName || r.reportId}</span>
                      <ExternalLink className="w-3 h-3 flex-shrink-0" aria-hidden="true" />
                    </Link>
                  </div>
                )}
              />
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}

export default function LabTrendsPage() {
  return (
    <DashboardLayout>
      <Suspense
        fallback={
          <div className="max-w-6xl mx-auto space-y-5">
            <SkeletonCard rows={6} />
          </div>
        }
      >
        <LabTrendsContent />
      </Suspense>
    </DashboardLayout>
  );
}
