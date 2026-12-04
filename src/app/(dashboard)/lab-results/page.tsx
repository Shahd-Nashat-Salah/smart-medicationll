"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/lib/firebase/auth-context";
import { useCaregiverContext } from "@/lib/caregivers/caregiver-context";
import { useLanguage } from "@/lib/i18n/language-context";
import { translateBiomarkerName } from "@/lib/i18n/translations";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { LabSubNav } from "@/components/layout/lab-subnav";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { EmptyState } from "@/components/ui/empty-state";
import { Alert } from "@/components/ui/alert";
import { SkeletonList } from "@/components/ui/skeleton";
import { ResponsiveDataList } from "@/components/ui/responsive-data-list";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/table";
import { FileText, LineChart, Upload, Search } from "lucide-react";
import { LabResult } from "@/types";
import { getConfirmedLabResultsPage } from "@/features/laboratory/actions";
import { formatReferenceRange } from "@/lib/laboratory/format";

export default function LabResultsPage() {
  const { profile } = useAuth();
  const { activePatientId, isCaregiverView, hasScope, activePatientName } = useCaregiverContext();
  const { t, language, isRTL } = useLanguage();
  const [results, setResults] = useState<LabResult[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterOutOfRange, setFilterOutOfRange] = useState(false);
  const [loading, setLoading] = useState(true);
  const [lastDoc, setLastDoc] = useState<unknown | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);

  const targetUid = activePatientId || profile?.uid || "";

  useEffect(() => {
    if (targetUid && (!isCaregiverView || hasScope("VIEW_LAB_RESULTS"))) {
      loadResults(targetUid);
    } else {
      setResults([]);
      setLastDoc(null);
      setHasMore(false);
      setLoading(false);
    }
  }, [targetUid, isCaregiverView, hasScope]);

  const loadResults = async (uid: string) => {
    setLoading(true);
    try {
      const page = await getConfirmedLabResultsPage(uid, 25);
      setResults(page.results);
      setLastDoc(page.lastDoc);
      setHasMore(page.hasMore);
    } finally {
      setLoading(false);
    }
  };

  const handleLoadMore = async () => {
    if (!targetUid || !hasMore || loadingMore) return;
    setLoadingMore(true);
    try {
      const page = await getConfirmedLabResultsPage(targetUid, 25, lastDoc);
      setResults((prev) => [...prev, ...page.results]);
      setLastDoc(page.lastDoc);
      setHasMore(page.hasMore);
    } finally {
      setLoadingMore(false);
    }
  };

  const filteredResults = results.filter((r) => {
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      r.testName.toLowerCase().includes(q) ||
      r.unit.toLowerCase().includes(q) ||
      (r.reportFileName || "").toLowerCase().includes(q);
    const matchesRange = filterOutOfRange ? r.isOutOfRange : true;
    return matchesSearch && matchesRange;
  });

  const formatRef = (res: LabResult) =>
    formatReferenceRange(res.referenceLow, res.referenceHigh);

  return (
    <DashboardLayout>
      <div className="space-y-6 max-w-6xl mx-auto w-full min-w-0">
        {!hasScope("VIEW_LAB_RESULTS") && isCaregiverView && (
          <Alert variant="warning" title={isRTL ? "صلاحية محدودة" : "Restricted Access"}>
            {isRTL
              ? `ليست لديك صلاحية عرض النتائج المخبرية للمريض ${activePatientName}.`
              : `You do not have VIEW_LAB_RESULTS permission for ${activePatientName}.`}
          </Alert>
        )}

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2 border-b border-hairline">
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl font-semibold text-label-primary tracking-tight break-words">
              {t("labResults.title")}
            </h1>
            <p className="text-xs sm:text-sm text-label-secondary mt-0.5 leading-relaxed">
              {t("labResults.subtitle")}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full sm:w-auto">
            <Link href="/lab-results/trends" className="w-full sm:w-auto">
              <Button variant="primary" size="sm" className="gap-2 w-full sm:w-auto">
                <LineChart className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
                <span>{t("labResults.compareTrends")}</span>
              </Button>
            </Link>
            {!isCaregiverView && (
              <Link href="/lab-reports/upload" className="w-full sm:w-auto">
                <Button variant="outline" size="sm" className="gap-2 w-full sm:w-auto">
                  <Upload className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
                  <span>{t("labResults.uploadReport")}</span>
                </Button>
              </Link>
            )}
          </div>
        </div>

        <LabSubNav />

        {/* Filter and Search Bar */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 sm:gap-4 bg-surface-card p-3 sm:p-4 rounded-lg border border-hairline shadow-card">
          <div className="w-full sm:w-80">
            <Input
              srOnlyLabel={t("labResults.searchPlaceholder")}
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t("labResults.searchPlaceholder")}
              leadingIcon={<Search className="w-4 h-4" aria-hidden="true" />}
            />
          </div>

          <Switch
            checked={filterOutOfRange}
            onCheckedChange={setFilterOutOfRange}
            label={t("labResults.outOfRangeOnly")}
          />
        </div>

        {/* Results Table (Desktop) / Cards (Mobile) */}
        {loading ? (
          <SkeletonList count={5} />
        ) : (
          <>
          <ResponsiveDataList<LabResult>
            items={filteredResults}
            keyExtractor={(res) => res.id}
            emptyState={
              <Card>
                <EmptyState
                  icon={FileText}
                  title={t("labResults.emptyTitle")}
                  description={
                    searchQuery
                      ? isRTL
                        ? `لا توجد نتائج مطابقة للبحث "${searchQuery}".`
                        : `No biomarkers match "${searchQuery}".`
                      : t("labResults.emptyDesc")
                  }
                  action={
                    !isCaregiverView ? (
                      <Link href="/lab-reports/upload">
                        <Button variant="primary" size="md" className="">
                          {t("labResults.uploadReport")}
                        </Button>
                      </Link>
                    ) : undefined
                  }
                />
              </Card>
            }
            renderTable={() => (
              <Card className="p-0 overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{t("labReports.testName")}</TableHead>
                      <TableHead>{t("labReports.measuredValue")}</TableHead>
                      <TableHead>{t("labReports.unit")}</TableHead>
                      <TableHead>{t("labReports.refRange")}</TableHead>
                      <TableHead>{t("labReports.flag")}</TableHead>
                      <TableHead>{isRTL ? "تاريخ العينة" : "Collection Date"}</TableHead>
                      <TableHead className="text-end">{t("labResults.viewTrend")}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredResults.map((res) => (
                      <TableRow
                        key={res.id}
                        className={res.isOutOfRange ? "bg-rose-50/20 dark:bg-rose-950/20" : undefined}
                      >
                        <TableCell className="font-bold text-label-primary">
                          <span>{translateBiomarkerName(res.testName, language)}</span>
                          {res.testCode && (
                            <span className="ms-2 text-xs font-normal text-label-tertiary tabular-numbers">
                              (<bdi dir="ltr">LOINC: {res.testCode}</bdi>)
                            </span>
                          )}
                        </TableCell>
                        <TableCell className="font-semibold text-label-primary text-base tabular-numbers">
                          <bdi dir="ltr">{res.numericValue}</bdi>
                        </TableCell>
                        <TableCell className="text-label-secondary font-medium">
                          <bdi dir="ltr">{res.unit}</bdi>
                        </TableCell>
                        <TableCell className="text-xs text-label-tertiary whitespace-nowrap tabular-numbers">
                          <bdi dir="ltr">{formatRef(res)}</bdi>
                        </TableCell>
                        <TableCell>
                          <Badge variant={res.isOutOfRange ? "danger" : "success"}>
                            {res.isOutOfRange ? t("labReports.outOfRange") : t("labReports.inRange")}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-label-secondary text-xs whitespace-nowrap tabular-numbers">
                          <bdi dir="ltr">{res.collectionDate}</bdi>
                        </TableCell>
                        <TableCell className="text-end">
                          <Link
                            href={`/lab-results/trends?biomarker=${encodeURIComponent(res.testName)}`}
                            className="inline-flex items-center justify-center px-3 py-2 rounded-md text-xs font-semibold text-accent-primary hover:bg-surface-elevated transition-colors"
                          >
                            {t("labResults.viewTrend")}
                          </Link>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Card>
            )}
            renderMobileCard={(res) => (
              <Card className="p-4 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h2 className="font-bold text-sm text-label-primary break-words">
                      {translateBiomarkerName(res.testName, language)}
                    </h2>
                    {res.testCode && (
                      <span className="text-xs text-label-tertiary tabular-numbers">
                        <bdi dir="ltr">LOINC: {res.testCode}</bdi>
                      </span>
                    )}
                  </div>
                  <Badge variant={res.isOutOfRange ? "danger" : "success"} className="flex-shrink-0">
                    {res.isOutOfRange ? t("labReports.outOfRange") : t("labReports.inRange")}
                  </Badge>
                </div>

                <div className="flex items-baseline justify-between gap-2 tabular-numbers">
                  <div className="text-lg font-semibold text-label-primary">
                    <bdi dir="ltr">
                      {res.numericValue} <span className="text-xs font-medium text-label-secondary">{res.unit}</span>
                    </bdi>
                  </div>
                  <div className="text-xs text-label-tertiary">
                    {t("labReports.refRange")}: <bdi dir="ltr">{formatRef(res)}</bdi>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-hairline text-xs">
                  <span className="text-label-tertiary tabular-numbers">
                    <bdi dir="ltr">{res.collectionDate}</bdi>
                  </span>
                  <Link
                    href={`/lab-results/trends?biomarker=${encodeURIComponent(res.testName)}`}
                    className="font-semibold text-accent-primary hover:underline inline-flex items-center min-h-[24px] px-1"
                  >
                    {t("labResults.viewTrend")}
                  </Link>
                </div>
              </Card>
            )}
          />
          {hasMore && (
            <div className="flex justify-center pt-2">
              <Button variant="outline" size="sm" onClick={handleLoadMore} isLoading={loadingMore}>
                {isRTL ? "عرض المزيد" : "Load More"}
              </Button>
            </div>
          )}
        </>
        )}
      </div>
    </DashboardLayout>
  );
}
