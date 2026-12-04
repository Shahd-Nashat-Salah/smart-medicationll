"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/firebase/auth-context";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Alert } from "@/components/ui/alert";
import { Modal } from "@/components/ui/modal";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { useToast } from "@/components/ui/toast";
import { Shield, ArrowLeft, Download, Trash2, Lock, History } from "lucide-react";
import { useLanguage } from "@/lib/i18n/language-context";
import { buildCompleteHealthExport, deleteUserAccountData } from "@/features/privacy/actions";
import { getAuditLogs } from "@/lib/audit/logger";
import type { AuditLogEntry } from "@/types";

export default function PrivacySettingsPage() {
  const router = useRouter();
  const { user, profile, signOut } = useAuth();
  const { t, isRTL } = useLanguage();
  const { showToast } = useToast();

  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [downloadSuccess, setDownloadSuccess] = useState(false);
  const [privacyError, setPrivacyError] = useState<string | null>(null);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);

  useEffect(() => {
    if (!profile?.uid) return;
    getAuditLogs(profile.uid, 30).then(setAuditLogs);
  }, [profile?.uid]);

  const normalizedConfirm = deleteConfirmText.trim();
  const matchesDeletePhrase =
    normalizedConfirm.toUpperCase() === "DELETE MY ACCOUNT" ||
    (Boolean(profile?.email) && normalizedConfirm.toLowerCase() === profile!.email.toLowerCase());

  const handleExportData = async () => {
    if (!profile?.uid) return;
    setIsExporting(true);
    setPrivacyError(null);
    try {
      const exportData = await buildCompleteHealthExport(profile.uid);
      const blob = new Blob([JSON.stringify(exportData, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `SmartMed_Health_Export_${new Date().toISOString().split("T")[0]}.json`;
      a.click();
      URL.revokeObjectURL(url);

      setDownloadSuccess(true);
      showToast({
        message: isRTL
          ? "تم تنزيل أرشيف بياناتك الصحية بنجاح."
          : "Health data snapshot downloaded.",
        variant: "success",
      });
      setTimeout(() => setDownloadSuccess(false), 3000);
      getAuditLogs(profile.uid, 30).then(setAuditLogs);
    } catch (err: unknown) {
      setPrivacyError(
        err instanceof Error
          ? err.message
          : isRTL
          ? "فشل تصدير الأرشيف الصحي."
          : "Failed exporting health archive."
      );
    } finally {
      setIsExporting(false);
    }
  };

  const handlePermanentAccountDeletion = async () => {
    if (!matchesDeletePhrase || !profile?.uid) return;
    setIsDeleting(true);
    setPrivacyError(null);
    try {
      await deleteUserAccountData(profile.uid, user);
      await signOut();
      router.push("/");
    } catch (err: unknown) {
      setPrivacyError(
        err instanceof Error
          ? `${err.message} (For Firebase security, please sign out and sign back in right before permanently deleting your account.)`
          : isRTL
          ? "تعذر حذف الحساب."
          : "Account deletion failed."
      );
      setIsDeleteOpen(false);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="max-w-2xl mx-auto space-y-6 w-full min-w-0">
        <Link
          href="/settings"
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-label-secondary hover:text-label-primary py-2"
        >
          <ArrowLeft className="w-4 h-4 rtl:rotate-180" aria-hidden="true" />
          <span>{t("common.back")}</span>
        </Link>

        <Card>
          <CardHeader className="border-b border-hairline pb-4">
            <CardTitle as="h1" className="flex items-center gap-2 text-lg sm:text-xl font-semibold text-label-primary">
              <Shield className="w-5 h-5 text-accent-primary flex-shrink-0" aria-hidden="true" />
              <span>{t("privacyPage.title")}</span>
            </CardTitle>
            <p className="text-xs sm:text-sm text-label-secondary mt-1">
              {t("privacyPage.subtitle")}
            </p>
          </CardHeader>

          <CardContent className="pt-6 space-y-6">
            {downloadSuccess && (
              <Alert variant="success">
                {isRTL
                  ? "تم تنزيل أرشيف بياناتك الصحية بصيغة JSON بنجاح."
                  : "Complete health data JSON snapshot downloaded successfully."}
              </Alert>
            )}

            {/* Zero PII Guarantee Card */}
            <div className="p-4 rounded-lg bg-accent-tint border border-accent-primary/25 text-xs text-label-primary space-y-2">
              <span className="font-bold text-sm flex items-center gap-1.5 text-label-primary">
                <Lock className="w-4 h-4 text-accent-primary flex-shrink-0" aria-hidden="true" />
                <span>
                  {isRTL
                    ? "معمارية معالجة تحترم الخصوصية السريرية"
                    : "Privacy-Preserving Document Architecture"}
                </span>
              </span>
              <p className="leading-relaxed text-label-secondary">
                {isRTL
                  ? "عند استخراج التقارير المخبرية أو قراءة عبوات الأدوية، تتم المعالجة في الذاكرة المؤقتة للخادم. لا تُستخدم سجلاتك أو بياناتك الشخصية أبداً لتدريب نماذج الذكاء الاصطناعي العامة."
                  : "When extracting laboratory reports or reading medication packaging, all document parsing is executed in ephemeral server memory. Personal identification, clinical notes, and patient records are never utilized for public AI training."}
              </p>
            </div>

            {/* Export Section */}
            <div className="p-5 rounded-lg border border-hairline bg-surface-elevated flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="min-w-0">
                <span className="font-bold text-sm text-label-primary block">
                  {t("privacyPage.exportSectionTitle")}
                </span>
                <span className="text-xs text-label-secondary block mt-0.5 leading-relaxed">
                  {t("privacyPage.exportSectionDesc")}
                </span>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={handleExportData}
                isLoading={isExporting}
                className="gap-2 w-full sm:w-auto flex-shrink-0"
              >
                <Download className="w-4 h-4" aria-hidden="true" />
                <span>{t("settings.exportDataBtn")}</span>
              </Button>
            </div>

            {privacyError && <Alert variant="danger">{privacyError}</Alert>}

            {/* Danger Zone: Account Deletion */}
            <div className="p-5 rounded-lg border border-clinical-danger-border bg-clinical-danger-subtle space-y-3">
              <div>
                <span className="font-bold text-sm text-clinical-danger-text flex items-center gap-1.5">
                  <Trash2 className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
                  <span>{t("privacyPage.eraseSectionTitle")}</span>
                </span>
                <span className="text-xs text-label-secondary block mt-1 leading-relaxed">
                  {t("privacyPage.eraseWarning")}
                </span>
              </div>
              <Button
                variant="danger"
                size="sm"
                onClick={() => {
                  setDeleteConfirmText("");
                  setIsDeleteOpen(true);
                }}
                className="w-full sm:w-auto"
              >
                {t("settings.deleteAccountBtn")}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Security & Clinical Audit Trail */}
        <Card className="p-0 overflow-hidden">
          <CardHeader className="border-b border-hairline p-4 sm:p-5">
            <CardTitle as="h2" className="flex items-center gap-2 text-base font-bold">
              <History className="w-4 h-4 text-accent-primary flex-shrink-0" aria-hidden="true" />
              <span>{t("privacyPage.auditSectionTitle")}</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {auditLogs.length === 0 ? (
              <EmptyState
                as="h3"
                size="compact"
                icon={History}
                title={isRTL ? "لا توجد سجلات تدقيق حتى الآن" : "No Audit Entries Yet"}
                description={
                  isRTL
                    ? "ستظهر هنا عمليات التصدير، مشاركة الصلاحيات، وأحداث الأمان."
                    : "Security events, caregiver permissions, and data exports appear here."
                }
              />
            ) : (
              <div className="divide-y divide-hairline max-h-80 overflow-y-auto">
                {auditLogs.map((log) => (
                  <div
                    key={log.id}
                    className="p-3.5 sm:p-4 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <span className="font-bold text-label-primary">
                        {log.action.replace(/_/g, " ")}
                      </span>
                      <p className="text-label-secondary mt-0.5 break-words">{log.summary}</p>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <Badge variant="default">{log.recordType}</Badge>
                      <span className="text-[11px] text-label-tertiary tabular-numbers">
                        <bdi dir="ltr">{new Date(log.timestamp).toLocaleString()}</bdi>
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Account Deletion Confirmation Modal */}
      <Modal
        isOpen={isDeleteOpen}
        onClose={() => !isDeleting && setIsDeleteOpen(false)}
        size="sm"
        title={isRTL ? "تأكيد حذف الحساب نهائياً" : "Confirm Permanent Account Deletion"}
        description={
          isRTL
            ? "لا يمكن التراجع عن هذا الإجراء. سيتم مسح كافة البيانات الصحية بشكل دائم."
            : "This action cannot be undone. All clinical tracking data will be permanently wiped."
        }
      >
        <div className="space-y-4">
          <p className="text-xs text-label-secondary leading-relaxed">
            {t("privacyPage.confirmPhrasePrompt")}{" "}
            <strong className="text-clinical-danger-text font-mono">DELETE MY ACCOUNT</strong>
            {profile?.email && (
              <>
                {" "}
                {isRTL ? "أو بريدك " : "or "}
                <strong className="text-label-primary font-mono" dir="ltr">
                  {profile.email}
                </strong>
              </>
            )}
          </p>

          <Input
            label={t("privacyPage.confirmLabel")}
            value={deleteConfirmText}
            onChange={(e) => setDeleteConfirmText(e.target.value)}
            placeholder="DELETE MY ACCOUNT"
            dir="ltr"
          />

          <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-end gap-2.5 pt-3 border-t border-hairline">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsDeleteOpen(false)}
              disabled={isDeleting}
              className="w-full sm:w-auto"
            >
              {t("common.cancel")}
            </Button>
            <Button
              variant="danger"
              size="sm"
              disabled={!matchesDeletePhrase}
              onClick={handlePermanentAccountDeletion}
              isLoading={isDeleting}
              className="w-full sm:w-auto"
            >
              {isRTL ? "مسح نهائي لكافة البيانات" : "Permanently Erase Everything"}
            </Button>
          </div>
        </div>
      </Modal>
    </DashboardLayout>
  );
}
