"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/lib/firebase/auth-context";
import { useCaregiverContext } from "@/lib/caregivers/caregiver-context";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { LabSubNav } from "@/components/layout/lab-subnav";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert } from "@/components/ui/alert";
import { Input } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/empty-state";
import { SkeletonCard } from "@/components/ui/skeleton";
import { ResponsiveDataList } from "@/components/ui/responsive-data-list";
import { useToast } from "@/components/ui/toast";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/table";
import {
  ArrowLeft,
  CheckCircle2,
  AlertTriangle,
  Trash2,
  Plus,
  ShieldCheck,
  MessageSquareText,
  FileSearch,
  Send,
  LineChart,
} from "lucide-react";
import { LabReport, BiomarkerCandidate, LabResult } from "@/types";
import {
  getLabReportById,
  getConfirmedLabResults,
  confirmLabResults,
} from "@/features/laboratory/actions";
import { getClientAuthHeaders } from "@/lib/firebase/auth-headers";
import { recomputeOutOfRange } from "@/lib/laboratory/analytics";
import { useLanguage } from "@/lib/i18n/language-context";
import { translateBiomarkerName } from "@/lib/i18n/translations";
import type { ReportAssistantResponse } from "@/lib/ai/report-assistant";

export default function LabReportReviewPage() {
  const params = useParams();
  const router = useRouter();
  const { profile } = useAuth();
  const { activePatientId, isCaregiverView, hasScope, activePatientName } = useCaregiverContext();
  const { t, language, isRTL } = useLanguage();
  const { showToast } = useToast();
  const reportId = params.id as string;

  const [report, setReport] = useState<LabReport | null>(null);
  const [candidates, setCandidates] = useState<BiomarkerCandidate[]>([]);
  const [verifiedResults, setVerifiedResults] = useState<LabResult[]>([]);
  const [collectionDate, setCollectionDate] = useState("");
  const [labFacility, setLabFacility] = useState("");
  const [loading, setLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Grounded Report Assistant state
  const [assistantQuestion, setAssistantQuestion] = useState("");
  const [assistantLoading, setAssistantLoading] = useState(false);
  const [assistantResponse, setAssistantResponse] = useState<ReportAssistantResponse | null>(null);
  const [showSourceDoc, setShowSourceDoc] = useState(true);
  const [sourceFileBusy, setSourceFileBusy] = useState(false);

  const targetUid = activePatientId || profile?.uid || "";

  useEffect(() => {
    if (targetUid && reportId && (!isCaregiverView || hasScope("VIEW_LAB_RESULTS"))) {
      loadReport(targetUid, reportId);
    } else {
      setReport(null);
      setLoading(false);
    }
  }, [targetUid, reportId, isCaregiverView, hasScope]);

  const loadReport = async (uid: string, repId: string) => {
    setLoading(true);
    try {
      const data = await getLabReportById(uid, repId);
      if (data) {
        setReport(data);
        setCollectionDate(data.collectionDate || "");
        setLabFacility(data.labFacility || "");
        const rawCands = data.rawExtraction?.candidates || [];
        setCandidates(rawCands);

        if (data.status === "VERIFIED" || rawCands.length === 0) {
          const allConfirmed = await getConfirmedLabResults(uid);
          setVerifiedResults(allConfirmed.filter((r) => r.reportId === repId));
        } else {
          setVerifiedResults([]);
        }
      } else {
        setReport(null);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateCandidate = (
    index: number,
    field: keyof BiomarkerCandidate,
    value: string | number | boolean | null
  ) => {
    const updated = [...candidates];
    const nextRow = { ...updated[index], [field]: value };
    if (field === "numericValue" || field === "referenceLow" || field === "referenceHigh") {
      nextRow.isOutOfRange = recomputeOutOfRange(
        Number(nextRow.numericValue),
        nextRow.referenceLow,
        nextRow.referenceHigh
      );
    }
    updated[index] = nextRow;
    setCandidates(updated);
  };

  const buildAssistantResults = (rep: LabReport): LabResult[] => {
    if (verifiedResults.length > 0 && candidates.length === 0) {
      return verifiedResults;
    }
    return candidates.map((c, idx) => ({
      id: c.candidateId || `res_${idx}`,
      userId: rep.userId,
      reportId: rep.id,
      reportFileName: rep.fileName,
      testName: c.canonicalName,
      testCode: c.testCode,
      numericValue: Number(c.numericValue) || 0,
      unit: c.unit,
      referenceLow: c.referenceLow,
      referenceHigh: c.referenceHigh,
      isOutOfRange: c.isOutOfRange,
      collectionDate: collectionDate || rep.collectionDate || new Date().toISOString().split("T")[0],
      verifiedAt: rep.verifiedAt || new Date().toISOString(),
    }));
  };

  const handleAskAssistant = async (overrideQuestion?: string) => {
    if (!report) return;
    const payloadResults = buildAssistantResults(report);
    if (payloadResults.length === 0) return;

    setAssistantLoading(true);
    try {
      const headers = await getClientAuthHeaders({ "Content-Type": "application/json" });
      const res = await fetch("/api/ai/report-assistant", {
        method: "POST",
        headers,
        body: JSON.stringify({
          reportId: report.id,
          patientUserId: targetUid,
          report,
          results: payloadResults,
          question: overrideQuestion ?? (assistantQuestion.trim() || undefined),
          lang: language,
        }),
      });
      if (res.ok) {
        setAssistantResponse(await res.json());
      } else {
        const errJson = await res.json().catch(() => null);
        setError(
          errJson?.error ||
            (isRTL ? "تعذر الاتصال بمساعد التقرير." : "Unable to query report assistant.")
        );
      }
    } finally {
      setAssistantLoading(false);
    }
  };

  const handleDeleteCandidate = (index: number) => {
    setCandidates(candidates.filter((_, i) => i !== index));
  };

  const handleAddCandidate = () => {
    const newCand: BiomarkerCandidate = {
      candidateId: `cand_${Date.now()}`,
      rawText: "Manual entry",
      canonicalName: isRTL ? "تحليل جديد" : "New Test",
      numericValue: 0.0,
      unit: "mg/dL",
      referenceLow: null,
      referenceHigh: null,
      isOutOfRange: false,
      confidence: 1.0,
      ambiguities: [],
    };
    setCandidates([...candidates, newCand]);
  };

  const handleConfirmAndSave = async () => {
    if (!targetUid || isCaregiverView || !reportId) return;
    setError(null);

    if (!/^\d{4}-\d{2}-\d{2}$/.test(collectionDate.trim())) {
      setError(
        isRTL
          ? "يرجى إدخال تاريخ جمع العينة بصيغة YYYY-MM-DD قبل الاعتماد."
          : "Please enter a valid sample collection date (YYYY-MM-DD) before confirming."
      );
      return;
    }

    if (candidates.length === 0) {
      setError(
        isRTL ? "يجب وجود مؤشر واحد على الأقل للحفظ." : "At least one biomarker row is required."
      );
      return;
    }

    setIsSaving(true);
    try {
      await confirmLabResults(targetUid, {
        reportId,
        collectionDate,
        labFacility,
        results: candidates.map((c) => ({
          candidateId: c.candidateId,
          testName: c.canonicalName,
          testCode: c.testCode,
          numericValue: Number(c.numericValue) || 0,
          unit: c.unit,
          referenceLow: c.referenceLow,
          referenceHigh: c.referenceHigh,
          isOutOfRange: c.isOutOfRange,
          confidence: c.confidence ?? null,
        })),
      });

      showToast({
        message: t("labReports.commitSuccess"),
        variant: "success",
      });
      router.push("/lab-results");
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : isRTL
          ? "فشل اعتماد النتائج المخبرية."
          : "Failed to confirm lab values.";
      setError(msg);
    } finally {
      setIsSaving(false);
    }
  };

  const engineLabel = (engine?: LabReport["extractionEngine"]) => {
    if (engine === "CLIENT_OCR") return isRTL ? "التعرف الضوئي المحلي" : "Local Image OCR";
    return isRTL ? "مستخرج النصوص السريري" : "Clinical Text Extractor";
  };

  const handleOpenSourceFile = async () => {
    if (!report || !targetUid) return;
    if (report.fileUrl && !report.storagePath?.startsWith("users/")) {
      window.open(report.fileUrl, "_blank", "noopener,noreferrer");
      return;
    }

    setSourceFileBusy(true);
    setError(null);
    try {
      const authHeaders = await getClientAuthHeaders();
      const res = await fetch(
        `/api/lab-reports/${encodeURIComponent(report.id)}/file?patientUserId=${encodeURIComponent(targetUid)}`,
        { headers: authHeaders }
      );
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const blob = await res.blob();
      const objectUrl = URL.createObjectURL(blob);
      window.open(objectUrl, "_blank", "noopener,noreferrer");
      setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000);
    } catch {
      if (report.fileUrl) {
        window.open(report.fileUrl, "_blank", "noopener,noreferrer");
      } else {
        setError(
          isRTL
            ? "تعذر فتح ملف التقرير المخبري الأصلي."
            : "Unable to load the protected source document."
        );
      }
    } finally {
      setSourceFileBusy(false);
    }
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="max-w-5xl mx-auto space-y-5">
          <SkeletonCard rows={4} />
          <SkeletonCard rows={6} />
        </div>
      </DashboardLayout>
    );
  }

  if (!hasScope("VIEW_LAB_RESULTS") && isCaregiverView) {
    return (
      <DashboardLayout>
        <div className="max-w-3xl mx-auto space-y-4">
          <Alert variant="warning" title={isRTL ? "صلاحية محدودة" : "Restricted Access"}>
            {isRTL
              ? `ليست لديك صلاحية عرض تقارير المختبر للمريض ${activePatientName}.`
              : `You do not have VIEW_LAB_RESULTS permission for ${activePatientName}.`}
          </Alert>
          <Link href="/lab-reports">
            <Button variant="outline" className=" gap-2">
              <ArrowLeft className="w-4 h-4 rtl:rotate-180" aria-hidden="true" />
              <span>{isRTL ? "العودة للتقارير" : "Back to Lab Reports"}</span>
            </Button>
          </Link>
        </div>
      </DashboardLayout>
    );
  }

  if (!report) {
    return (
      <DashboardLayout>
        <div className="max-w-2xl mx-auto">
          <Card>
            <EmptyState
              as="h1"
              icon={FileSearch}
              title={isRTL ? "التقرير المخبري غير موجود" : "Laboratory Report Not Found"}
              description={
                isRTL
                  ? "ربما تم حذف التقرير أو لم يعد متاحاً ضمن صلاحيات هذا الملف."
                  : "This laboratory report was not found or is outside your current access scope."
              }
              action={
                <Link href="/lab-reports">
                  <Button variant="outline" className=" gap-2">
                    <ArrowLeft className="w-4 h-4 rtl:rotate-180" aria-hidden="true" />
                    <span>{isRTL ? "العودة للتقارير" : "Back to Lab Reports"}</span>
                  </Button>
                </Link>
              }
            />
          </Card>
        </div>
      </DashboardLayout>
    );
  }

  const isAlreadyVerified = report.status === "VERIFIED";
  const isLocked = isAlreadyVerified || isCaregiverView;
  const showingVerifiedRows = isAlreadyVerified && candidates.length === 0;

  return (
    <DashboardLayout>
      <div className="max-w-5xl mx-auto space-y-6 w-full min-w-0">
        {/* Header & Primary Action Toolbar */}
        <div className="space-y-3 pb-2 border-b border-hairline">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <Link
              href="/lab-reports"
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-label-secondary hover:text-label-primary min-h-[24px] py-1"
            >
              <ArrowLeft className="w-4 h-4 rtl:rotate-180" aria-hidden="true" />
              <span>{isRTL ? "العودة إلى التقارير المخبرية" : "Back to Lab Reports"}</span>
            </Link>

            {!isAlreadyVerified && !isCaregiverView && (
              <Button
                variant="success"
                onClick={handleConfirmAndSave}
                isLoading={isSaving}
                className="gap-2 w-full sm:w-auto"
              >
                <CheckCircle2 className="w-5 h-5 flex-shrink-0" aria-hidden="true" />
                <span>{t("labReports.commitButton")}</span>
              </Button>
            )}

            {isAlreadyVerified && (
              <Link href="/lab-results/trends" className="w-full sm:w-auto">
                <Button variant="primary" size="sm" className="gap-2 w-full sm:w-auto">
                  <LineChart className="w-4 h-4" aria-hidden="true" />
                  <span>{t("nav.labTrends")}</span>
                </Button>
              </Link>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-xl sm:text-2xl font-semibold text-label-primary tracking-tight break-words">
              {report.fileName}
            </h1>
            <Badge variant={isAlreadyVerified ? "success" : "warning"}>
              {isAlreadyVerified
                ? isRTL
                  ? "نتائج معتمدة"
                  : "Verified"
                : isRTL
                ? "بانتظار المراجعة"
                : "Awaiting Review"}
            </Badge>
          </div>
        </div>

        <LabSubNav />

        {isAlreadyVerified && (
          <Alert
            variant="success"
            title={isRTL ? "تم اعتماد النتائج وتأكيدها" : "Results Confirmed & Verified"}
          >
            {isRTL
              ? "تم التحقق من هذه المؤشرات وحفظها في سجلك الصحي. يمكنك متابعة مسارها عبر الرسوم البيانية."
              : "These biomarkers have been verified and committed to your longitudinal health chart."}
          </Alert>
        )}

        {isCaregiverView && !isAlreadyVerified && (
          <Alert
            variant="info"
            title={isRTL ? "وضع مقدم الرعاية للقراءة فقط" : "Caregiver Read-Only View"}
          >
            {isRTL
              ? "يمكن لمالك الحساب فقط تعديل أو اعتماد النتائج المستخرجة."
              : "Only the patient account owner may edit or commit extracted biomarker drafts."}
          </Alert>
        )}

        {error && <Alert variant="danger">{error}</Alert>}

        {/* Metadata Bar */}
        <Card>
          <CardContent className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 sm:p-5">
            <div className="min-w-0">
              <span className="block text-xs font-semibold text-label-tertiary uppercase tracking-wider">
                {isRTL ? "اسم الملف" : "Document File"}
              </span>
              <p className="font-bold text-label-primary text-sm mt-1.5 truncate">{report.fileName}</p>
            </div>
            <Input
              label={isRTL ? "المختبر / المنشأة" : "Performing Facility"}
              value={labFacility}
              onChange={(e) => setLabFacility(e.target.value)}
              disabled={isLocked}
            />
            <Input
              label={isRTL ? "تاريخ جمع العينة" : "Sample Collection Date"}
              type="date"
              value={collectionDate}
              onChange={(e) => setCollectionDate(e.target.value)}
              disabled={isLocked}
            />
          </CardContent>
        </Card>

        {/* Extracted Candidates (Editable) OR Verified Read-Only LabResults */}
        {showingVerifiedRows ? (
          <Card className="p-0 overflow-hidden">
            <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-hairline p-4 sm:p-5">
              <div>
                <CardTitle as="h2" className="flex items-center gap-2 text-base sm:text-lg font-bold">
                  <ShieldCheck className="w-5 h-5 text-clinical-success flex-shrink-0" aria-hidden="true" />
                  <span>{isRTL ? "المؤشرات الحيوية المعتمدة من هذا التقرير" : "Confirmed Biomarkers from This Report"}</span>
                </CardTitle>
                <p className="text-xs text-label-secondary mt-0.5">
                  {isRTL
                    ? "تم تأكيد هذه القيم من التقرير المخبري الأصلي."
                    : "Verified measurements committed from this report."}
                </p>
              </div>
              <Link href="/lab-results">
                <Button variant="outline" size="sm" className="">
                  {t("nav.labResults")}
                </Button>
              </Link>
            </CardHeader>
            <CardContent className="p-4 sm:p-0">
              <ResponsiveDataList<LabResult>
                items={verifiedResults}
                keyExtractor={(r) => r.id}
                emptyState={
                  <EmptyState
                    size="compact"
                    title={isRTL ? "لا توجد نتائج مرتبطة مسجلة" : "No Linked Biomarkers Listed"}
                    description={
                      isRTL
                        ? "راجع صفحة النتائج المخبرية للاطلاع على جميع السجلات."
                        : "Visit Confirmed Lab Results to inspect all committed biomarkers."
                    }
                  />
                }
                renderTable={() => (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>{t("labReports.testName")}</TableHead>
                        <TableHead>{t("labReports.measuredValue")}</TableHead>
                        <TableHead>{t("labReports.unit")}</TableHead>
                        <TableHead>{t("labReports.refRange")}</TableHead>
                        <TableHead>{t("labReports.flag")}</TableHead>
                        <TableHead className="text-end">{t("labResults.viewTrend")}</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {verifiedResults.map((r) => (
                        <TableRow key={r.id}>
                          <TableCell className="font-bold text-label-primary">
                            {translateBiomarkerName(r.testName, language)}
                          </TableCell>
                          <TableCell className="font-semibold text-label-primary tabular-numbers">
                            <bdi dir="ltr">{r.numericValue}</bdi>
                          </TableCell>
                          <TableCell className="text-label-secondary">
                            <bdi dir="ltr">{r.unit}</bdi>
                          </TableCell>
                          <TableCell className="text-xs text-label-tertiary tabular-numbers">
                            <bdi dir="ltr">
                              {r.referenceLow !== null && r.referenceHigh !== null
                                ? `${r.referenceLow} - ${r.referenceHigh}`
                                : r.referenceHigh !== null
                                ? `< ${r.referenceHigh}`
                                : "—"}
                            </bdi>
                          </TableCell>
                          <TableCell>
                            <Badge variant={r.isOutOfRange ? "danger" : "success"}>
                              {r.isOutOfRange ? t("labReports.outOfRange") : t("labReports.inRange")}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-end">
                            <Link
                              href={`/lab-results/trends?biomarker=${encodeURIComponent(r.testName)}`}
                              className="inline-flex items-center justify-center px-3 py-2 rounded-md text-xs font-semibold text-accent-primary hover:bg-surface-elevated transition-colors"
                            >
                              {t("labResults.viewTrend")}
                            </Link>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
                renderMobileCard={(r) => (
                  <div className="p-4 rounded-lg border border-hairline bg-surface-card space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-bold text-sm text-label-primary">
                        {translateBiomarkerName(r.testName, language)}
                      </span>
                      <Badge variant={r.isOutOfRange ? "danger" : "success"}>
                        {r.isOutOfRange ? t("labReports.outOfRange") : t("labReports.inRange")}
                      </Badge>
                    </div>
                    <div className="flex items-center justify-between text-xs tabular-numbers">
                      <span className="font-semibold text-base text-label-primary">
                        <bdi dir="ltr">{r.numericValue} {r.unit}</bdi>
                      </span>
                      <span className="text-label-tertiary">
                        {t("labReports.refRange")}:{" "}
                        <bdi dir="ltr">
                          {r.referenceLow ?? "—"} - {r.referenceHigh ?? "—"}
                        </bdi>
                      </span>
                    </div>
                    <div className="pt-1">
                      <Link
                        href={`/lab-results/trends?biomarker=${encodeURIComponent(r.testName)}`}
                        className="text-xs font-semibold text-accent-primary hover:underline inline-flex items-center min-h-[24px]"
                      >
                        {t("labResults.viewTrend")}
                      </Link>
                    </div>
                  </div>
                )}
              />
            </CardContent>
          </Card>
        ) : (
          <Card className="p-0 overflow-hidden">
            <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-hairline p-4 sm:p-5">
              <div className="min-w-0">
                <CardTitle as="h2" className="flex items-center gap-2 text-base sm:text-lg font-bold">
                  <ShieldCheck className="w-5 h-5 text-accent-primary flex-shrink-0" aria-hidden="true" />
                  <span>{isRTL ? "مراجعة المؤشرات الحيوية المستخلصة" : "Extracted Biomarker Review"}</span>
                </CardTitle>
                <p className="text-xs text-label-secondary mt-0.5 leading-relaxed">
                  {t("labReports.reviewNotice")}
                </p>
              </div>

              {!isLocked && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleAddCandidate}
                  className="text-xs gap-1.5 self-start sm:self-auto"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>{isRTL ? "إضافة مؤشر يدوي" : "Add Missing Test"}</span>
                </Button>
              )}
            </CardHeader>

            <CardContent className="p-3 sm:p-0">
              <ResponsiveDataList<BiomarkerCandidate>
                items={candidates}
                keyExtractor={(cand) => cand.candidateId}
                emptyState={
                  <EmptyState
                    size="compact"
                    title={isRTL ? "لا توجد مؤشرات للمراجعة" : "No Candidate Biomarkers"}
                    description={
                      isRTL
                        ? "أضف صفاً يدوياً أدناه لإدخال نتائج التقرير."
                        : "Add a manual test row above to record values from your report."
                    }
                  />
                }
                renderTable={() => (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>{t("labReports.testName")}</TableHead>
                        <TableHead>{t("labReports.measuredValue")}</TableHead>
                        <TableHead>{t("labReports.unit")}</TableHead>
                        <TableHead>{t("labReports.refRange")}</TableHead>
                        <TableHead>{t("labReports.flag")}</TableHead>
                        <TableHead>{isRTL ? "الثقة" : "Confidence"}</TableHead>
                        {!isLocked && <TableHead className="text-end">{t("common.actions")}</TableHead>}
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {candidates.map((cand, idx) => (
                        <TableRow
                          key={cand.candidateId || idx}
                          className={cand.isOutOfRange ? "bg-rose-50/25 dark:bg-rose-950/20" : undefined}
                        >
                          <TableCell className="font-semibold text-label-primary">
                            <input
                              type="text"
                              aria-label={`${t("labReports.testName")} (${idx + 1})`}
                              value={cand.canonicalName}
                              onChange={(e) => handleUpdateCandidate(idx, "canonicalName", e.target.value)}
                              disabled={isLocked}
                              className="w-full font-semibold text-label-primary text-sm border-b border-transparent hover:border-control focus:border-accent-primary focus:outline-none bg-transparent py-1"
                            />
                          </TableCell>

                          <TableCell className="tabular-numbers">
                            <input
                              type="number"
                              step="any"
                              aria-label={`${t("labReports.measuredValue")} (${cand.canonicalName})`}
                              value={cand.numericValue}
                              onChange={(e) =>
                                handleUpdateCandidate(idx, "numericValue", parseFloat(e.target.value) || 0)
                              }
                              disabled={isLocked}
                              className="w-24 font-bold text-label-primary text-sm border-b border-transparent hover:border-control focus:border-accent-primary focus:outline-none bg-transparent py-1"
                            />
                          </TableCell>

                          <TableCell>
                            <input
                              type="text"
                              aria-label={`${t("labReports.unit")} (${cand.canonicalName})`}
                              value={cand.unit}
                              onChange={(e) => handleUpdateCandidate(idx, "unit", e.target.value)}
                              disabled={isLocked}
                              className="w-20 text-label-secondary text-xs border-b border-transparent hover:border-control focus:border-accent-primary focus:outline-none bg-transparent py-1"
                            />
                          </TableCell>

                          <TableCell className="text-xs text-label-tertiary whitespace-nowrap tabular-numbers">
                            <div className="flex items-center gap-1">
                              <input
                                type="number"
                                step="any"
                                aria-label={`Reference low (${cand.canonicalName})`}
                                placeholder="Low"
                                value={cand.referenceLow ?? ""}
                                disabled={isLocked}
                                onChange={(e) =>
                                  handleUpdateCandidate(
                                    idx,
                                    "referenceLow",
                                    e.target.value === "" ? null : parseFloat(e.target.value)
                                  )
                                }
                                className="w-16 px-1.5 py-1 border border-control rounded bg-transparent text-xs text-label-primary"
                              />
                              <span>-</span>
                              <input
                                type="number"
                                step="any"
                                aria-label={`Reference high (${cand.canonicalName})`}
                                placeholder="High"
                                value={cand.referenceHigh ?? ""}
                                disabled={isLocked}
                                onChange={(e) =>
                                  handleUpdateCandidate(
                                    idx,
                                    "referenceHigh",
                                    e.target.value === "" ? null : parseFloat(e.target.value)
                                  )
                                }
                                className="w-16 px-1.5 py-1 border border-control rounded bg-transparent text-xs text-label-primary"
                              />
                            </div>
                            {cand.ambiguities && cand.ambiguities.length > 0 && (
                              <p className="text-[11px] text-clinical-warning mt-1 whitespace-normal max-w-[200px] flex items-center gap-1">
                                <AlertTriangle className="w-3 h-3 flex-shrink-0" aria-hidden="true" />
                                <span>{cand.ambiguities[0]}</span>
                              </p>
                            )}
                          </TableCell>

                          <TableCell>
                            <Badge variant={cand.isOutOfRange ? "danger" : "success"}>
                              {cand.isOutOfRange ? t("labReports.outOfRange") : t("labReports.inRange")}
                            </Badge>
                          </TableCell>

                          <TableCell className="tabular-numbers">
                            <span
                              className={`text-xs font-semibold px-2 py-0.5 rounded-sm ${
                                cand.confidence >= 0.85
                                  ? "bg-emerald-50 dark:bg-emerald-950/60 text-clinical-success"
                                  : "bg-amber-50 dark:bg-amber-950/60 text-clinical-warning"
                              }`}
                            >
                              <bdi dir="ltr">{Math.round(cand.confidence * 100)}%</bdi>
                            </span>
                          </TableCell>

                          {!isLocked && (
                            <TableCell className="text-end">
                              <button
                                type="button"
                                onClick={() => handleDeleteCandidate(idx)}
                                className="p-2 text-label-tertiary hover:text-clinical-danger rounded-md hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors inline-flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary"
                                aria-label={isRTL ? `حذف ${cand.canonicalName}` : `Discard ${cand.canonicalName}`}
                              >
                                <Trash2 className="w-4 h-4" aria-hidden="true" />
                              </button>
                            </TableCell>
                          )}
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
                renderMobileCard={(cand, idx) => (
                  <div className="p-4 rounded-lg border border-hairline bg-surface-card space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Badge variant={cand.isOutOfRange ? "danger" : "success"}>
                          {cand.isOutOfRange ? t("labReports.outOfRange") : t("labReports.inRange")}
                        </Badge>
                        <Badge variant="default">
                          <bdi dir="ltr">{Math.round(cand.confidence * 100)}%</bdi>
                        </Badge>
                      </div>
                      {!isLocked && (
                        <button
                          type="button"
                          onClick={() => handleDeleteCandidate(idx)}
                          className="p-2 text-label-tertiary hover:text-clinical-danger rounded-md inline-flex items-center justify-center"
                          aria-label={isRTL ? `حذف ${cand.canonicalName}` : `Discard ${cand.canonicalName}`}
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                      )}
                    </div>

                    <Input
                      label={t("labReports.testName")}
                      value={cand.canonicalName}
                      disabled={isLocked}
                      onChange={(e) => handleUpdateCandidate(idx, "canonicalName", e.target.value)}
                    />
                    <div className="grid grid-cols-2 gap-2.5">
                      <Input
                        label={t("labReports.measuredValue")}
                        type="number"
                        step="any"
                        value={cand.numericValue}
                        disabled={isLocked}
                        onChange={(e) =>
                          handleUpdateCandidate(idx, "numericValue", parseFloat(e.target.value) || 0)
                        }
                      />
                      <Input
                        label={t("labReports.unit")}
                        value={cand.unit}
                        disabled={isLocked}
                        onChange={(e) => handleUpdateCandidate(idx, "unit", e.target.value)}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2.5">
                      <Input
                        label={isRTL ? "الحد الأدنى المرجعي" : "Ref Low"}
                        type="number"
                        step="any"
                        value={cand.referenceLow ?? ""}
                        disabled={isLocked}
                        onChange={(e) =>
                          handleUpdateCandidate(
                            idx,
                            "referenceLow",
                            e.target.value === "" ? null : parseFloat(e.target.value)
                          )
                        }
                      />
                      <Input
                        label={isRTL ? "الحد الأعلى المرجعي" : "Ref High"}
                        type="number"
                        step="any"
                        value={cand.referenceHigh ?? ""}
                        disabled={isLocked}
                        onChange={(e) =>
                          handleUpdateCandidate(
                            idx,
                            "referenceHigh",
                            e.target.value === "" ? null : parseFloat(e.target.value)
                          )
                        }
                      />
                    </div>
                  </div>
                )}
              />
            </CardContent>
          </Card>
        )}

        {/* Source Document Panel + Grounded Clinical Assistant */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader className="pb-2 border-b border-hairline flex flex-row items-center justify-between gap-2">
              <CardTitle as="h2" className="text-sm font-bold flex items-center gap-2">
                <FileSearch className="w-4 h-4 text-accent-primary" aria-hidden="true" />
                <span>
                  {isRTL ? "مرجع التقرير الأصلي للتحقق" : "Original Report Verification Source"}
                </span>
              </CardTitle>
              <button
                type="button"
                onClick={() => setShowSourceDoc(!showSourceDoc)}
                aria-expanded={showSourceDoc}
                className="text-xs text-accent-primary font-semibold hover:underline min-h-[24px] px-2 inline-flex items-center rounded-md"
              >
                {showSourceDoc ? (isRTL ? "إخفاء" : "Hide Source") : isRTL ? "عرض" : "Show Source"}
              </button>
            </CardHeader>
            {showSourceDoc && (
              <CardContent className="pt-4 space-y-3">
                <div className="flex flex-wrap items-center gap-2 text-xs text-label-secondary">
                  <Badge variant="default">{engineLabel(report.extractionEngine)}</Badge>
                  {(report.fileUrl || report.storagePath?.startsWith("users/")) && (
                    <button
                      type="button"
                      onClick={handleOpenSourceFile}
                      disabled={sourceFileBusy}
                      className="text-accent-primary font-semibold hover:underline inline-flex items-center min-h-[24px] disabled:opacity-50"
                    >
                      {sourceFileBusy
                        ? isRTL
                          ? "جاري الفتح..."
                          : "Opening..."
                        : isRTL
                        ? "فتح الملف المرفق"
                        : "Open Uploaded File"}
                    </button>
                  )}
                </div>
                {report.fileUrl && report.mimeType?.startsWith("image/") && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={report.fileUrl}
                    alt={report.fileName}
                    className="max-h-72 w-full object-contain rounded border border-hairline bg-surface-elevated"
                  />
                )}
                <pre className="p-3 rounded-md bg-surface-elevated border border-hairline text-xs font-mono text-label-secondary max-h-64 overflow-y-auto whitespace-pre-wrap">
                  {report.rawText ||
                    candidates.map((c) => `${c.canonicalName}: ${c.rawText}`).join("\n") ||
                    (isRTL ? "لا يوجد نص خام محفوظ لهذا المستند." : "No raw source text stored for this document.")}
                </pre>
              </CardContent>
            )}
          </Card>

          <Card>
            <CardHeader className="pb-3 border-b border-hairline">
              <CardTitle as="h2" className="text-sm font-bold flex items-center gap-2">
                <MessageSquareText className="w-4 h-4 text-accent-primary" aria-hidden="true" />
                <span>{isRTL ? "مساعد شرح التقرير المخبري" : "Clinical Report Explanation Assistant"}</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-4 space-y-4">
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  isLoading={assistantLoading}
                  onClick={() => handleAskAssistant("Summarize flagged and normal biomarkers")}
                  className=""
                >
                  {isRTL ? "تلخيص كامل التقرير" : "Explain Full Report"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  isLoading={assistantLoading}
                  onClick={() =>
                    handleAskAssistant("Which abnormal biomarkers should I discuss with my doctor?")
                  }
                  className=""
                >
                  {isRTL ? "أسئلة مقترحة للطبيب" : "Doctor Questions"}
                </Button>
              </div>

              <div className="flex items-end gap-2">
                <div className="flex-1 min-w-0">
                  <Input
                    srOnlyLabel={isRTL ? "اطرح سؤالاً حول التقرير" : "Ask a question about this report"}
                    value={assistantQuestion}
                    onChange={(e) => setAssistantQuestion(e.target.value)}
                    placeholder={
                      isRTL ? "اسأل عن أي مؤشر (مثلاً لماذا HbA1c مرتفع؟)..." : "Ask about a test (e.g. Why is HbA1c flagged?)..."
                    }
                  />
                </div>
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  isLoading={assistantLoading}
                  onClick={() => handleAskAssistant()}
                  className="gap-1.5"
                >
                  <Send className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{isRTL ? "سؤال" : "Ask"}</span>
                </Button>
              </div>

              {assistantResponse && (
                <div className="space-y-3 text-xs">
                  <div className="p-3 rounded-md bg-accent-tint border border-accent-primary/25 text-label-primary">
                    <p className="font-semibold leading-relaxed">{assistantResponse.summary}</p>
                  </div>

                  {assistantResponse.highlights.map((h, i) => (
                    <div
                      key={i}
                      className="p-3 rounded-md border border-hairline bg-surface-elevated space-y-1.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-bold text-label-primary">
                          {translateBiomarkerName(h.testName, language)}
                        </span>
                        <Badge variant={h.isOutOfRange ? "danger" : "success"}>
                          <bdi dir="ltr">
                            {h.citation.valueLabel} ({h.citation.referenceLabel})
                          </bdi>
                        </Badge>
                      </div>
                      <p className="text-label-secondary">{h.explanation}</p>
                      <p className="text-xs text-accent-primary font-semibold">
                        {isRTL ? "اسأل الطبيب:" : "Discuss with clinician:"} &ldquo;{h.doctorQuestion}&rdquo;
                      </p>
                    </div>
                  ))}

                  <p className="text-xs text-label-tertiary italic">{assistantResponse.disclaimer}</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}
