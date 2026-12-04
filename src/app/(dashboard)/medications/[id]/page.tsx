"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/lib/firebase/auth-context";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert } from "@/components/ui/alert";
import { Modal } from "@/components/ui/modal";
import { EmptyState } from "@/components/ui/empty-state";
import { SkeletonCard } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/toast";
import {
  Pill,
  Clock,
  ArrowLeft,
  CheckCircle2,
  XCircle,
  Archive,
  Edit,
  History,
  PauseCircle,
  PlayCircle,
  ShieldAlert,
  Coins,
} from "lucide-react";
import { Medication, MedicationSchedule, DoseLog, MedicationStatus } from "@/types";
import { getMedications, getSchedules, updateMedicationStatus } from "@/features/medications/actions";
import { getDoseLogs } from "@/features/dose-logs/actions";
import { evaluateMedicationSafety, findMedicineCostAlternatives } from "@/lib/catalog/medicine-catalog";
import { useCaregiverContext } from "@/lib/caregivers/caregiver-context";
import { useLanguage } from "@/lib/i18n/language-context";
import { translateMedicationName, translateInstruction } from "@/lib/i18n/translations";

export default function MedicationDetailPage() {
  const params = useParams();
  const { profile } = useAuth();
  const { activePatientId, isCaregiverView, hasScope } = useCaregiverContext();
  const { t, language, isRTL } = useLanguage();
  const { showToast } = useToast();
  const medicationId = params.id as string;

  const [medication, setMedication] = useState<Medication | null>(null);
  const [allMedications, setAllMedications] = useState<Medication[]>([]);
  const [schedules, setSchedules] = useState<MedicationSchedule[]>([]);
  const [doseLogs, setDoseLogs] = useState<DoseLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [confirmArchiveOpen, setConfirmArchiveOpen] = useState(false);
  const [statusBusy, setStatusBusy] = useState(false);

  const targetUid = activePatientId || profile?.uid || "";

  useEffect(() => {
    if (targetUid && medicationId && (!isCaregiverView || hasScope("VIEW_SCHEDULE"))) {
      loadMedicationData(targetUid, medicationId);
    } else {
      setMedication(null);
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [targetUid, medicationId, isCaregiverView, hasScope]);

  const loadMedicationData = async (uid: string, medId: string) => {
    setLoading(true);
    try {
      const canLogs = !isCaregiverView || hasScope("VIEW_DOSE_LOGS");
      const [allMeds, allScheds, allLogs] = await Promise.all([
        getMedications(uid),
        getSchedules(uid),
        canLogs ? getDoseLogs(uid, 50) : Promise.resolve([]),
      ]);
      const found = allMeds.find((m) => m.id === medId) || null;
      setAllMedications(allMeds);
      setMedication(found);
      setSchedules(allScheds.filter((s) => s.medicationId === medId));
      setDoseLogs(allLogs.filter((l) => l.medicationId === medId));
    } finally {
      setLoading(false);
    }
  };

  const handleChangeStatus = async (newStatus: MedicationStatus) => {
    if (!targetUid || isCaregiverView || !medication) return;
    setStatusBusy(true);
    try {
      await updateMedicationStatus(targetUid, medication.id, newStatus);
      await loadMedicationData(targetUid, medication.id);
      showToast({
        message: isRTL ? "تم تحديث حالة الدواء بنجاح." : "Medication status updated.",
        variant: "success",
      });
      setConfirmArchiveOpen(false);
    } finally {
      setStatusBusy(false);
    }
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="max-w-4xl mx-auto space-y-5">
          <SkeletonCard rows={4} />
          <SkeletonCard rows={3} />
        </div>
      </DashboardLayout>
    );
  }

  if (!medication) {
    return (
      <DashboardLayout>
        <div className="max-w-2xl mx-auto">
          <Card>
            <EmptyState
              as="h1"
              icon={Pill}
              title={isRTL ? "الوصفة الدوائية غير متوفرة" : "Medication Not Found"}
              description={
                isRTL
                  ? "ربما تم حذف هذه الوصفة أو ليست ضمن صلاحيات العرض الحالية."
                  : "This prescription was not found or is outside your current access scope."
              }
              action={
                <Link href="/medications">
                  <Button variant="outline" className=" gap-2">
                    <ArrowLeft className="w-4 h-4 rtl:rotate-180" aria-hidden="true" />
                    <span>{t("costComparison.backToMeds")}</span>
                  </Button>
                </Link>
              }
            />
          </Card>
        </div>
      </DashboardLayout>
    );
  }

  const displayName = translateMedicationName(medication.name, language);
  const displayInstructions = translateInstruction(medication.instructions, language);
  const takenCount = doseLogs.filter((l) => l.status === "TAKEN").length;
  const skippedCount = doseLogs.filter((l) => l.status === "SKIPPED").length;

  const safetyWarnings = evaluateMedicationSafety(
    {
      id: medication.id,
      name: medication.name,
      activeIngredient: medication.activeIngredient,
      strength: medication.strength,
    },
    allMedications,
    language
  );
  const priceAlternatives = findMedicineCostAlternatives({
    name: medication.name,
    activeIngredient: medication.activeIngredient,
    strength: medication.strength,
    form: medication.form,
  });

  const statusLabel = (s: MedicationStatus) => {
    if (s === "ACTIVE") return isRTL ? "نشط" : "Active";
    if (s === "PAUSED") return isRTL ? "موقوف مؤقتاً" : "Paused";
    return isRTL ? "مؤرشف" : "Archived";
  };

  return (
    <DashboardLayout>
      <div className="max-w-4xl mx-auto space-y-6 w-full min-w-0">
        {/* Navigation Breadcrumb & Action Toolbar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <Link
            href="/medications"
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-label-secondary hover:text-label-primary min-h-[24px] py-1"
          >
            <ArrowLeft className="w-3.5 h-3.5 rtl:rotate-180" aria-hidden="true" />
            <span>{t("costComparison.backToMeds")}</span>
          </Link>

          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            {!isCaregiverView && (
              <>
                {medication.status === "ACTIVE" ? (
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={statusBusy}
                    onClick={() => handleChangeStatus("PAUSED")}
                    className="gap-1.5"
                  >
                    <PauseCircle className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{isRTL ? "إيقاف مؤقت" : "Pause"}</span>
                  </Button>
                ) : (
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={statusBusy}
                    onClick={() => handleChangeStatus("ACTIVE")}
                    className="gap-1.5"
                  >
                    <PlayCircle className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{isRTL ? "استئناف" : "Resume"}</span>
                  </Button>
                )}
                <Button
                  variant="outline"
                  size="sm"
                  disabled={statusBusy}
                  onClick={() =>
                    medication.status === "ARCHIVED"
                      ? handleChangeStatus("ACTIVE")
                      : setConfirmArchiveOpen(true)
                  }
                  className="gap-1.5"
                >
                  <Archive className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>
                    {medication.status === "ARCHIVED"
                      ? isRTL
                        ? "استعادة"
                        : "Restore"
                      : isRTL
                      ? "أرشفة"
                      : "Archive"}
                  </span>
                </Button>
              </>
            )}

            <Link href={`/medications/cost-comparison?medId=${medication.id}`}>
              <Button variant="outline" size="sm" className="gap-1.5">
                <Coins className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{isRTL ? "مقارنة التكلفة" : "Compare Cost"}</span>
              </Button>
            </Link>

            {!isCaregiverView && (
              <Link href={`/medications/new?edit=${medication.id}`} className="flex-1 sm:flex-none">
                <Button variant="primary" size="sm" className="gap-1.5 w-full sm:w-auto">
                  <Edit className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{isRTL ? "تعديل البيانات" : "Edit Details"}</span>
                </Button>
              </Link>
            )}
          </div>
        </div>

        {safetyWarnings.length > 0 && (
          <div className="space-y-2">
            {safetyWarnings.map((w) => (
              <Alert
                key={w.id}
                variant={w.severity === "HIGH" ? "danger" : "warning"}
                title={w.title}
              >
                <p>{w.description}</p>
                <p className="text-xs font-semibold mt-1">{w.recommendation}</p>
              </Alert>
            ))}
          </div>
        )}

        {/* Prescription Header Card */}
        <Card>
          <CardContent className="space-y-5 p-4 sm:p-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3 min-w-0 flex-1">
                <span
                  className="w-1.5 self-stretch min-h-[42px] rounded-full flex-shrink-0"
                  style={{ backgroundColor: medication.colorTag || "#0f172a" }}
                  aria-hidden="true"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="text-xl sm:text-2xl font-semibold text-label-primary tracking-[-0.02em] break-words">
                      {displayName}
                    </h1>
                    <Badge
                      variant={
                        medication.status === "ACTIVE"
                          ? "success"
                          : medication.status === "PAUSED"
                          ? "warning"
                          : "default"
                      }
                      className="flex-shrink-0"
                    >
                      {statusLabel(medication.status)}
                    </Badge>
                  </div>
                  <p className="text-xs sm:text-sm font-semibold text-label-secondary mt-1 tabular-numbers">
                    <bdi dir="ltr">{medication.strength}</bdi> &bull; {medication.form}
                    {medication.activeIngredient
                      ? ` • ${isRTL ? "المادة الفعالة:" : "Active Ingredient:"} ${medication.activeIngredient}`
                      : ""}
                  </p>
                </div>
              </div>

              {/* Adherence Mini Badge */}
              <div className="bg-surface-elevated px-4 py-2.5 rounded-md border border-hairline text-start sm:text-end self-stretch sm:self-auto min-w-0 tabular-numbers">
                <span className="text-xs uppercase tracking-wider text-label-tertiary block font-semibold">
                  {isRTL ? "الجرعات المسجلة" : "Logged Doses"}
                </span>
                <span className="text-sm sm:text-base font-bold text-label-primary">
                  {takenCount} {t("dashboard.taken")} &bull; {skippedCount} {t("dashboard.skipped")}
                </span>
              </div>
            </div>

            {displayInstructions && (
              <div className="p-4 rounded-md bg-accent-tint border border-accent-primary/20 text-xs sm:text-sm text-label-primary leading-relaxed break-words">
                <span className="font-bold block mb-0.5 text-accent-primary">
                  {t("medications.instructions")}:
                </span>
                {displayInstructions}
              </div>
            )}

            {/* Clinical Metadata Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 pt-3 border-t border-hairline text-xs tabular-numbers">
              <div className="min-w-0">
                <span className="text-label-tertiary font-medium block">
                  {isRTL ? "الطبيب الواصف" : "Prescribed By"}
                </span>
                <span className="font-semibold text-label-primary text-xs sm:text-sm mt-0.5 block truncate">
                  {medication.prescribedBy || (isRTL ? "غير مسجل" : "Not recorded")}
                </span>
              </div>
              <div className="min-w-0">
                <span className="text-label-tertiary font-medium block">
                  {isRTL ? "رقم الوصفة" : "Rx Number"}
                </span>
                <span className="font-semibold text-label-primary text-xs sm:text-sm mt-0.5 block truncate">
                  <bdi dir="ltr">{medication.rxNumber || (isRTL ? "غير مسجل" : "Not recorded")}</bdi>
                </span>
              </div>
              <div className="min-w-0">
                <span className="text-label-tertiary font-medium block">
                  {t("medications.startDate")}
                </span>
                <span className="font-semibold text-label-primary text-xs sm:text-sm mt-0.5 block truncate">
                  <bdi dir="ltr">{medication.startDate}</bdi>
                </span>
              </div>
              <div className="min-w-0">
                <span className="text-label-tertiary font-medium block">
                  {t("medications.endDate")}
                </span>
                <span className="font-semibold text-label-primary text-xs sm:text-sm mt-0.5 block truncate">
                  <bdi dir="ltr">{medication.endDate || (isRTL ? "مستمر" : "Ongoing")}</bdi>
                </span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Schedule & Timing Configuration */}
        <Card>
          <CardHeader className="border-b border-hairline pb-3">
            <CardTitle as="h2" className="text-base font-bold flex items-center gap-2">
              <Clock className="w-4 h-4 text-accent-primary" aria-hidden="true" />
              <span>{isRTL ? "جداول الجرعات المحددة" : "Configured Dosing Schedules"}</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 pt-4">
            {schedules.length === 0 ? (
              <p className="text-xs sm:text-sm text-label-secondary italic">
                {isRTL ? "لا توجد جداول مرتبطة بهذا الدواء." : "No schedules linked to this medication."}
              </p>
            ) : (
              <div className="space-y-3">
                {schedules.map((s) => (
                  <div
                    key={s.id}
                    className="p-4 rounded-md bg-surface-elevated border border-hairline flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs sm:text-sm tabular-numbers"
                  >
                    <div>
                      <span className="font-bold text-label-primary block">
                        {s.frequencyType} ({s.dosageQuantity})
                      </span>
                      <span className="text-label-secondary text-xs mt-0.5 block">
                        {isRTL ? "أوقات الجرعة:" : "Dose Times:"}{" "}
                        <bdi dir="ltr">{s.doseTimes.join(", ")}</bdi> &bull;{" "}
                        {isRTL ? "المنطقة الزمنية:" : "Timezone:"}{" "}
                        <bdi dir="ltr">{s.timeZone || "UTC"}</bdi>
                      </span>
                    </div>
                    <Badge
                      variant={medication.status === "ACTIVE" && s.active ? "success" : "default"}
                      className="self-start sm:self-auto"
                    >
                      {medication.status === "ACTIVE" && s.active
                        ? isRTL
                          ? "نشط"
                          : "Active"
                        : isRTL
                        ? "متوقف"
                        : "Paused"}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {priceAlternatives.directOptions.length > 0 && (
          <Card>
            <CardHeader className="border-b border-hairline pb-3 flex flex-row items-center justify-between gap-2">
              <CardTitle as="h2" className="text-base font-bold flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-accent-primary" aria-hidden="true" />
                <span>
                  {isRTL
                    ? `البدائل السعرية (${priceAlternatives.matchedIngredient} ${medication.strength})`
                    : `Cost-Saving Equivalents (${priceAlternatives.matchedIngredient} ${medication.strength})`}
                </span>
              </CardTitle>
              <Link
                href={`/medications/cost-comparison?medId=${medication.id}`}
                className="text-xs font-semibold text-accent-primary hover:underline inline-flex items-center min-h-[24px] px-1"
              >
                {isRTL ? "المقارنة الكاملة" : "Full Comparison"}
              </Link>
            </CardHeader>
            <CardContent className="pt-4 space-y-2.5 text-xs">
              {priceAlternatives.directOptions.slice(0, 3).map((opt) => (
                <div
                  key={opt.priceId}
                  className="p-3 rounded-md bg-surface-elevated border border-hairline flex items-center justify-between gap-2"
                >
                  <div>
                    <span className="font-bold text-label-primary">{opt.brandName}</span>{" "}
                    <span className="text-label-tertiary">
                      (<bdi dir="ltr">{opt.packSize}</bdi> {opt.packUnit} &bull; <bdi dir="ltr">{opt.observedAt}</bdi>)
                    </span>
                  </div>
                  <span className="font-bold text-accent-primary tabular-numbers">
                    <bdi dir="ltr">
                      {opt.pricePerUnit.toFixed(2)} {opt.currency}/unit
                    </bdi>
                  </span>
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        {/* Adherence History */}
        <Card className="overflow-hidden">
          <CardHeader className="border-b border-hairline pb-3">
            <CardTitle as="h2" className="text-base font-bold flex items-center gap-2">
              <History className="w-4 h-4 text-accent-primary" aria-hidden="true" />
              <span>{isRTL ? "سجل الجرعات المسجلة" : "Recorded Dose Audit Trail"}</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {doseLogs.length === 0 ? (
              <p className="p-6 text-xs sm:text-sm text-label-secondary text-center italic">
                {isRTL
                  ? "لم يتم تسجيل أي جرعات لهذا الدواء حتى الآن."
                  : "No doses have been recorded for this prescription yet."}
              </p>
            ) : (
              <div className="divide-y divide-hairline max-h-80 overflow-y-auto tabular-numbers">
                {doseLogs.map((log) => (
                  <div
                    key={log.id}
                    className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs hover:bg-surface-elevated/60 transition-colors"
                  >
                    <div className="flex items-center gap-2.5">
                      {log.status === "TAKEN" ? (
                        <CheckCircle2 className="w-4 h-4 text-clinical-success flex-shrink-0" aria-hidden="true" />
                      ) : (
                        <XCircle className="w-4 h-4 text-clinical-warning flex-shrink-0" aria-hidden="true" />
                      )}
                      <div>
                        <span className="font-semibold text-label-primary">
                          <bdi dir="ltr">{log.scheduledDate}</bdi> &bull; <bdi dir="ltr">{log.scheduledTime}</bdi>
                        </span>
                        {log.skipReason && (
                          <span className="text-label-secondary ms-1.5">
                            ({isRTL ? "السبب:" : "Reason:"} {log.skipReason})
                          </span>
                        )}
                      </div>
                    </div>
                    <Badge variant={log.status === "TAKEN" ? "success" : "warning"} className="self-start sm:self-auto">
                      {log.status === "TAKEN" ? t("dashboard.taken") : t("dashboard.skipped")}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Confirm Archive Modal */}
      <Modal
        isOpen={confirmArchiveOpen}
        onClose={() => !statusBusy && setConfirmArchiveOpen(false)}
        size="sm"
        title={isRTL ? "أرشفة الوصفة الدوائية؟" : "Archive Prescription?"}
        description={
          isRTL
            ? `سيؤدي أرشفة ${displayName} إلى إيقاف التذكيرات اليومية المرتبطة به.`
            : `Archiving ${displayName} pauses all scheduled reminders. You can restore it anytime.`
        }
      >
        <div className="flex flex-col-reverse sm:flex-row justify-end gap-2.5 pt-2">
          <Button
            variant="outline"
            size="sm"
            disabled={statusBusy}
            onClick={() => setConfirmArchiveOpen(false)}
            className=" w-full sm:w-auto"
          >
            {t("common.cancel")}
          </Button>
          <Button
            variant="warning"
            size="sm"
            isLoading={statusBusy}
            onClick={() => handleChangeStatus("ARCHIVED")}
            className=" w-full sm:w-auto"
          >
            {isRTL ? "نعم، أرشفة" : "Archive Prescription"}
          </Button>
        </div>
      </Modal>
    </DashboardLayout>
  );
}
