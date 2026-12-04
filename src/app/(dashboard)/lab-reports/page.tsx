"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/lib/firebase/auth-context";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { LabSubNav } from "@/components/layout/lab-subnav";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { Alert } from "@/components/ui/alert";
import { SkeletonList } from "@/components/ui/skeleton";
import { FileText, Upload, Calendar, ArrowRight, AlertTriangle } from "lucide-react";
import { LabReport } from "@/types";
import { getLabReports } from "@/features/laboratory/actions";
import { useCaregiverContext } from "@/lib/caregivers/caregiver-context";
import { useLanguage } from "@/lib/i18n/language-context";

export default function LabReportsPage() {
  const { profile } = useAuth();
  const { activePatientId, isCaregiverView, hasScope, activePatientName } = useCaregiverContext();
  const { t, isRTL } = useLanguage();
  const [reports, setReports] = useState<LabReport[]>([]);
  const [loading, setLoading] = useState(true);

  const targetUid = activePatientId || profile?.uid || "";

  useEffect(() => {
    if (targetUid && (!isCaregiverView || hasScope("VIEW_LAB_RESULTS"))) {
      loadReports(targetUid);
    } else {
      setReports([]);
      setLoading(false);
    }
  }, [targetUid, isCaregiverView, hasScope]);

  const loadReports = async (uid: string) => {
    setLoading(true);
    try {
      const data = await getLabReports(uid);
      setReports(data);
    } finally {
      setLoading(false);
    }
  };

  const pendingReviews = reports.filter((r) => r.status === "EXTRACTED");

  return (
    <DashboardLayout>
      <div className="space-y-6 max-w-6xl mx-auto w-full min-w-0">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2 border-b border-hairline">
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl font-semibold text-label-primary tracking-[-0.02em] break-words">
              {t("labReports.title")}
            </h1>
            <p className="text-xs sm:text-sm text-label-secondary mt-0.5 leading-relaxed">
              {t("labReports.subtitle")}
            </p>
          </div>

          {!isCaregiverView && (
            <Link href="/lab-reports/upload" className="w-full sm:w-auto">
              <Button variant="primary" size="sm" className="gap-1.5 w-full sm:w-auto">
                <Upload className="w-3.5 h-3.5 flex-shrink-0" aria-hidden="true" />
                <span>{t("labReports.uploadButton")}</span>
              </Button>
            </Link>
          )}
        </div>

        <LabSubNav />

        {!hasScope("VIEW_LAB_RESULTS") && isCaregiverView && (
          <Alert variant="warning" title={isRTL ? "صلاحية محدودة" : "Restricted Access"}>
            {isRTL
              ? `ليست لديك صلاحية عرض تقارير المختبر للمريض ${activePatientName}.`
              : `You do not have VIEW_LAB_RESULTS permission for ${activePatientName}.`}
          </Alert>
        )}

        {!loading && pendingReviews.length > 0 && (
          <Alert
            variant="warning"
            title={
              isRTL
                ? `${pendingReviews.length} تقرير بانتظار المراجعة والاعتماد`
                : `${pendingReviews.length} Extracted Report${pendingReviews.length > 1 ? "s" : ""} Awaiting Review`
            }
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span>
                {isRTL
                  ? "يرجى مراجعة المؤشرات المستخلصة وتأكيدها لإضافتها إلى سجلك السريري."
                  : "Inspect and confirm extracted biomarkers against the source file before committing them to your trends."}
              </span>
              <Link href={`/lab-reports/${pendingReviews[0].id}`}>
                <Button variant="warning" size="sm" className="gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{isRTL ? "مراجعة التقرير الآن" : "Review Next Report"}</span>
                </Button>
              </Link>
            </div>
          </Alert>
        )}

        <Card className="p-0 overflow-hidden">
          <CardContent className="p-0">
            {loading ? (
              <div className="p-4 sm:p-5">
                <SkeletonList count={4} />
              </div>
            ) : reports.length === 0 ? (
              <EmptyState
                icon={FileText}
                title={isRTL ? "لم يتم رفع أي تقارير مخبرية بعد" : "No Laboratory Reports Uploaded"}
                description={
                  isRTL
                    ? "ارفع مستند تحليل مخبري بصيغة PDF لاستخراج مؤشراتك الحيوية ومتابعتها بمرور الوقت."
                    : "Upload a PDF or scan of your laboratory panel to extract and verify your clinical biomarkers."
                }
                action={
                  !isCaregiverView ? (
                    <Link href="/lab-reports/upload">
                      <Button variant="primary" size="md">
                        {t("labReports.uploadButton")}
                      </Button>
                    </Link>
                  ) : undefined
                }
              />
            ) : (
              <div className="divide-y divide-hairline">
                {reports.map((report) => {
                  const isVerified = report.status === "VERIFIED";
                  const isExtracted = report.status === "EXTRACTED";

                  return (
                    <div
                      key={report.id}
                      className={`px-4 py-3.5 sm:px-5 sm:py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors ${
                        isExtracted
                          ? "bg-amber-50/35 dark:bg-amber-950/15 hover:bg-amber-50/60 dark:hover:bg-amber-950/25"
                          : "hover:bg-surface-elevated/60"
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <span
                          className={`w-1 self-stretch min-h-[32px] rounded-full flex-shrink-0 ${
                            isVerified
                              ? "bg-clinical-success"
                              : isExtracted
                              ? "bg-clinical-warning"
                              : "bg-slate-400/50"
                          }`}
                          aria-hidden="true"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h2 className="font-semibold text-label-primary text-sm sm:text-[15px] break-words">
                              <Link
                                href={`/lab-reports/${report.id}`}
                                className="hover:underline underline-offset-4 inline-flex items-center min-h-[24px]"
                              >
                                {report.fileName}
                              </Link>
                            </h2>
                            <Badge
                              variant={isVerified ? "success" : isExtracted ? "warning" : "default"}
                              className="flex-shrink-0"
                            >
                              {isVerified
                                ? isRTL
                                  ? "معتمد"
                                  : "Verified"
                                : isExtracted
                                ? isRTL
                                  ? "بانتظار المراجعة"
                                  : "Needs Review"
                                : report.status}
                            </Badge>
                          </div>
                          <p className="text-xs text-label-secondary mt-1 flex flex-wrap items-center gap-2 sm:gap-3 tabular-numbers">
                            {report.labFacility && (
                              <span className="font-semibold text-label-primary">
                                {report.labFacility}
                              </span>
                            )}
                            {report.collectionDate && (
                              <>
                                <span>&bull;</span>
                                <span className="flex items-center gap-1">
                                  <Calendar className="w-3.5 h-3.5 text-label-tertiary" aria-hidden="true" />
                                  <span>{isRTL ? "أُخذت:" : "Collected:"}</span>
                                  <bdi dir="ltr">{report.collectionDate}</bdi>
                                </span>
                              </>
                            )}
                            <span>&bull;</span>
                            <bdi dir="ltr">{Math.max(1, Math.round(report.fileSize / 1024))} KB</bdi>
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 self-stretch sm:self-center justify-end sm:justify-start">
                        <Link href={`/lab-reports/${report.id}`} className="w-full sm:w-auto">
                          <Button
                            variant={isExtracted ? "primary" : "outline"}
                            size="sm"
                            className="gap-1.5 w-full sm:w-auto"
                          >
                            {isExtracted ? (
                              <>
                                <span>{isRTL ? "مراجعة وتأكيد" : "Review & Verify"}</span>
                                <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" aria-hidden="true" />
                              </>
                            ) : (
                              <span>{t("common.view")}</span>
                            )}
                          </Button>
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
