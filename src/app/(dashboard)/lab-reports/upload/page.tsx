"use client";

import React, { useId, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/lib/firebase/auth-context";
import { useCaregiverContext } from "@/lib/caregivers/caregiver-context";
import { useLanguage } from "@/lib/i18n/language-context";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { LabSubNav } from "@/components/layout/lab-subnav";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import {
  FileText,
  ArrowLeft,
  FlaskConical,
  UploadCloud,
  FileCheck2,
  X,
} from "lucide-react";
import { processLabReportExtraction } from "@/features/laboratory/actions";
import type { LabReport } from "@/types";

const SAMPLE_CLINICAL_TEXT = `Quest Diagnostics — Clinical Chemistry & Endocrine Report
Patient: Eleanor Vance
Collection Date: 2026-10-18

Hemoglobin A1c: 6.4 % (Reference: 4.0 - 5.6) [HIGH]
Fasting Glucose: 98 mg/dL (Reference: 70 - 99)
LDL Cholesterol: 132 mg/dL (Reference: 0 - 99) [HIGH]
HDL Cholesterol: 54 mg/dL (Reference: 40 - 100)
Serum Creatinine: 0.92 mg/dL (Reference: 0.60 - 1.20)
Triglycerides: 145 mg/dL (Reference: 0 - 149)
TSH: 2.1 uIU/mL (Reference: 0.4 - 4.5)`;

export default function UploadLabReportPage() {
  const { profile } = useAuth();
  const { isCaregiverView } = useCaregiverContext();
  const { t, isRTL } = useLanguage();
  const router = useRouter();
  const fileInputId = useId();
  const textAreaId = useId();

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [rawText, setRawText] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const [ocrStatus, setOcrStatus] = useState<string | null>(null);
  const [ocrProgress, setOcrProgress] = useState<number | null>(null);
  const [clientEngine, setClientEngine] = useState<LabReport["extractionEngine"]>("NATIVE_FALLBACK");
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const engineDisplayName = (engine: LabReport["extractionEngine"] | undefined) => {
    if (engine === "CLIENT_OCR") return isRTL ? "التعرف الضوئي المحلي" : "Local Image OCR";
    return isRTL ? "مستخرج النصوص السريري" : "Clinical Text Extractor";
  };

  const handleLoadSample = () => {
    setSelectedFile(null);
    setOcrStatus(null);
    setOcrProgress(null);
    setClientEngine("NATIVE_FALLBACK");
    setRawText(SAMPLE_CLINICAL_TEXT);
    setError(null);
  };

  const processSelectedFile = async (file: File) => {
    setError(null);

    if (file.size > 10 * 1024 * 1024) {
      setError(isRTL ? "يتجاوز الملف الحد الأقصى (10 ميجابايت)." : "File exceeds 10 MB maximum limit.");
      return;
    }

    setSelectedFile(file);

    if (file.type.startsWith("image/")) {
      setOcrStatus(isRTL ? "جارٍ قراءة النص من صورة التقرير..." : "Extracting text from uploaded lab image...");
      setOcrProgress(25);
      try {
        const Tesseract = await import("tesseract.js");
        setOcrProgress(60);
        const out = await Tesseract.recognize(file, "eng");
        setOcrProgress(100);
        const text = out?.data?.text?.trim() || "";
        if (text) {
          setRawText(text);
          setClientEngine("CLIENT_OCR");
          setOcrStatus(
            isRTL
              ? `تم استخلاص ${text.split(/\r?\n/).length} سطراً من الصورة.`
              : `Extracted ${text.split(/\r?\n/).length} lines from image.`
          );
        } else {
          setOcrStatus(
            isRTL
              ? "تم تحميل الصورة — النص الظاهر محدود، يمكنك لصق القيم يدوياً أدناه."
              : "Image loaded — minimal text detected; you can paste report notes below."
          );
        }
      } catch {
        setOcrStatus(
          isRTL
            ? "تعذرت القراءة التلقائية لهذه الصورة؛ يمكنك لصق نص التقرير يدوياً أدناه."
            : "Local OCR unavailable for this photo; paste report notes below if needed."
        );
      } finally {
        setTimeout(() => setOcrProgress(null), 800);
      }
    } else if (file.type === "text/plain" || file.name.toLowerCase().endsWith(".txt")) {
      const text = await file.text();
      setRawText(text);
      setOcrStatus(isRTL ? "تم تحميل الملف النصي." : "Plain text file loaded.");
    } else {
      setOcrStatus(
        isRTL
          ? "ملف PDF جاهز — سيتم استخلاص البيانات عند الإرسال للمراجعة."
          : "PDF ready — biomarker extraction runs upon submission for your review."
      );
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await processSelectedFile(file);
  };

  const handleDrop = async (e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const dropped = e.dataTransfer.files?.[0];
    if (dropped) {
      await processSelectedFile(dropped);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!selectedFile && !rawText.trim()) {
      setError(
        isRTL
          ? "يرجى رفع ملف التقرير أو لصق النص الطبي أولاً."
          : "Upload a PDF/image laboratory document or paste report text before submitting."
      );
      return;
    }
    if (!profile?.uid || isCaregiverView) return;

    setIsProcessing(true);
    try {
      const reportId = `rep_${Date.now()}`;
      await processLabReportExtraction(profile.uid, reportId, rawText, {
        file: selectedFile,
        fileName: selectedFile?.name || `Pasted_Lab_Report_${reportId}.txt`,
        mimeType: selectedFile?.type || "text/plain",
        fileSize: selectedFile?.size ?? rawText.length,
        clientEngine,
      });

      router.push(`/lab-reports/${reportId}`);
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : isRTL
          ? "فشل استخلاص بيانات التقرير."
          : "Extraction pipeline failed.";
      setError(msg);
      setIsProcessing(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="max-w-3xl mx-auto space-y-6 w-full min-w-0">
        <div className="space-y-2 pb-2 border-b border-hairline">
          <Link
            href="/lab-reports"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-label-secondary hover:text-label-primary min-h-[24px] py-1"
          >
            <ArrowLeft className="w-4 h-4 rtl:rotate-180" aria-hidden="true" />
            <span>{isRTL ? "العودة إلى التقارير المخبرية" : "Back to Lab Reports"}</span>
          </Link>
          <h1 className="text-xl sm:text-2xl font-semibold text-label-primary tracking-tight">
            {t("labReports.uploadButton")}
          </h1>
          <p className="text-xs sm:text-sm text-label-secondary">
            {isRTL
              ? "استيراد ملفات المختبر بصيغة PDF أو صور لمراجعتها وتأكيدها بشرياً قبل الحفظ."
              : "Import laboratory PDFs or images for human-verified biomarker extraction."}
          </p>
        </div>

        <LabSubNav />

        {isCaregiverView && (
          <Alert variant="warning" title={isRTL ? "للقراءة فقط" : "Caregiver Read-Only Mode"}>
            {isRTL
              ? "رفع التقارير الجديدة متاح لصاحب الحساب فقط."
              : "Uploading laboratory documents is restricted to the patient account owner."}
          </Alert>
        )}

        <Card>
          <CardHeader className="border-b border-hairline">
            <CardTitle as="h2" className="flex items-center gap-2 text-lg font-bold">
              <FlaskConical className="w-5 h-5 text-accent-primary" aria-hidden="true" />
              <span>
                {isRTL ? "استيراد وتحليل التقرير المخبري" : "Import & Analyze Laboratory Report"}
              </span>
            </CardTitle>
          </CardHeader>

          <CardContent className="pt-6 space-y-6">
            <Alert variant="info" title={isRTL ? "مراجعة بشرية قبل الاعتماد السريري" : "Human-in-the-Loop Clinical Verification"}>
              {t("labReports.reviewNotice")}
            </Alert>

            {error && <Alert variant="danger">{error}</Alert>}

            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Drag-and-drop File Dropzone */}
              <div className="space-y-2">
                <label htmlFor={fileInputId} className="text-xs font-bold uppercase tracking-wider text-label-secondary block">
                  {isRTL
                    ? "1. رفع ملف التقرير (PDF, PNG, JPG, WEBP, TXT — بحد أقصى 10 MB)"
                    : "1. Upload Lab Document (PDF, PNG, JPG, WEBP, TXT — Max 10 MB)"}
                </label>

                {selectedFile ? (
                  <div className="p-4 rounded-lg border border-accent-primary/40 bg-accent-tint flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <FileCheck2 className="w-6 h-6 text-accent-primary flex-shrink-0" aria-hidden="true" />
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-label-primary truncate">
                          {selectedFile.name}
                        </p>
                        <p className="text-xs text-label-secondary tabular-numbers">
                          <bdi dir="ltr">{(selectedFile.size / 1024).toFixed(1)} KB</bdi> &bull;{" "}
                          {selectedFile.type || "document"}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedFile(null);
                        setOcrStatus(null);
                        setOcrProgress(null);
                      }}
                      className="p-2 rounded-md text-label-secondary hover:text-clinical-danger hover:bg-rose-50 dark:hover:bg-rose-950/40 inline-flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary"
                      aria-label={isRTL ? "إزالة الملف المحدد" : "Remove selected file"}
                    >
                      <X className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                ) : (
                  <label
                    htmlFor={fileInputId}
                    onDragEnter={(e) => {
                      e.preventDefault();
                      setIsDragging(true);
                    }}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setIsDragging(true);
                    }}
                    onDragLeave={(e) => {
                      e.preventDefault();
                      setIsDragging(false);
                    }}
                    onDrop={handleDrop}
                    className={`cursor-pointer flex flex-col items-center justify-center p-6 sm:p-8 border-2 border-dashed rounded-lg transition-colors text-center ${
                      isDragging
                        ? "border-accent-primary bg-accent-tint"
                        : "border-control bg-surface-elevated/50 hover:border-accent-primary"
                    }`}
                  >
                    <UploadCloud className="w-8 h-8 text-accent-primary mb-2" aria-hidden="true" />
                    <span className="text-sm font-semibold text-label-primary">
                      {isRTL
                        ? "اسحب التقرير وأفلته هنا أو انقر لاختيار ملف"
                        : "Drag and drop a report here, or click to browse"}
                    </span>
                    <span className="text-xs text-label-secondary mt-1">
                      {isRTL
                        ? "يدعم ملفات PDF وصور التحاليل الممسوحة ضوئياً والملفات النصية"
                        : "Supports text-layer PDFs, scanned lab photos, and plain text files"}
                    </span>
                    <input
                      id={fileInputId}
                      type="file"
                      accept=".pdf,.txt,image/png,image/jpeg,image/webp"
                      onChange={handleFileChange}
                      className="sr-only"
                    />
                  </label>
                )}

                {ocrProgress !== null && (
                  <div
                    role="progressbar"
                    aria-valuenow={ocrProgress}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    className="w-full h-1.5 rounded-full bg-surface-elevated overflow-hidden"
                  >
                    <div
                      className="h-full bg-accent-primary transition-all duration-300"
                      style={{ width: `${ocrProgress}%` }}
                    />
                  </div>
                )}

                {ocrStatus && (
                  <div className="flex flex-wrap items-center gap-2 text-xs text-accent-primary font-medium">
                    <Badge variant="info">{engineDisplayName(clientEngine)}</Badge>
                    <span>{ocrStatus}</span>
                  </div>
                )}
              </div>

              {/* Extracted / Pasted Text Editor */}
              <div className="space-y-2">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <label htmlFor={textAreaId} className="text-xs font-bold uppercase tracking-wider text-label-secondary">
                    {isRTL ? "2. معاينة نص التقرير أو اللصق اليدوي" : "2. Report Text Preview / Manual Paste"}
                  </label>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleLoadSample}
                    className="text-xs gap-1.5"
                  >
                    <FileText className="w-3.5 h-3.5 text-accent-primary" aria-hidden="true" />
                    <span>{isRTL ? "تحميل نموذج تقرير سريري" : "Load Sample Clinical Report"}</span>
                  </Button>
                </div>

                <textarea
                  id={textAreaId}
                  value={rawText}
                  onChange={(e) => setRawText(e.target.value)}
                  placeholder={
                    isRTL
                      ? "اختياري لملفات PDF (يُستخلص تلقائياً) أو الصق نص التقرير هنا..."
                      : "Optional for PDF files (auto-extracted upon upload) or paste report text directly here..."
                  }
                  rows={8}
                  className="w-full rounded-md border border-control bg-surface-card p-4 text-xs sm:text-sm font-mono text-label-primary placeholder:text-label-tertiary focus:border-accent-primary focus:ring-1 focus:ring-accent-primary focus:outline-none transition-colors"
                />
              </div>

              <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-end gap-3 pt-4 border-t border-hairline">
                <Link href="/lab-reports" className="w-full sm:w-auto">
                  <Button type="button" variant="outline" className="w-full sm:w-auto">
                    {t("common.cancel")}
                  </Button>
                </Link>
                <Button
                  type="submit"
                  variant="primary"
                  disabled={isCaregiverView}
                  isLoading={isProcessing}
                  className="gap-2 w-full sm:w-auto"
                >
                  <FileText className="w-4 h-4" aria-hidden="true" />
                  <span>{isRTL ? "استخلاص المؤشرات والمراجعة" : "Extract Biomarkers & Review"}</span>
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
