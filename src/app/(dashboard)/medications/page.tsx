"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/lib/firebase/auth-context";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { SkeletonList } from "@/components/ui/skeleton";
import { Alert } from "@/components/ui/alert";
import { useToast } from "@/components/ui/toast";
import {
  Pill,
  Plus,
  Search,
  Calendar,
  Clock,
  Archive,
} from "lucide-react";
import { Medication, MedicationSchedule } from "@/types";
import { getMedications, getSchedules, updateMedicationStatus } from "@/features/medications/actions";
import { useCaregiverContext } from "@/lib/caregivers/caregiver-context";
import { useLanguage } from "@/lib/i18n/language-context";
import { translateMedicationName, translateInstruction } from "@/lib/i18n/translations";

export default function MedicationsPage() {
  const { profile } = useAuth();
  const { activePatientId, isCaregiverView, hasScope, activePatientName } = useCaregiverContext();
  const { t, language, isRTL } = useLanguage();
  const { showToast } = useToast();

  const [medications, setMedications] = useState<Medication[]>([]);
  const [schedules, setSchedules] = useState<MedicationSchedule[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterStatus, setFilterStatus] = useState<"ALL" | "ACTIVE" | "PAUSED" | "ARCHIVED">("ACTIVE");
  const [loading, setLoading] = useState(true);
  const [confirmArchiveMed, setConfirmArchiveMed] = useState<Medication | null>(null);
  const [archiveBusy, setArchiveBusy] = useState(false);

  const targetUid = activePatientId || profile?.uid || "";

  useEffect(() => {
    if (targetUid && (!isCaregiverView || hasScope("VIEW_SCHEDULE"))) {
      loadData(targetUid);
    } else {
      setMedications([]);
      setSchedules([]);
      setLoading(false);
    }
  }, [targetUid, isCaregiverView, hasScope]);

  const loadData = async (uid: string) => {
    setLoading(true);
    try {
      const [meds, scheds] = await Promise.all([
        getMedications(uid),
        getSchedules(uid),
      ]);
      setMedications(meds);
      setSchedules(scheds);
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmToggleArchive = async () => {
    if (!targetUid || isCaregiverView || !confirmArchiveMed) return;
    setArchiveBusy(true);
    try {
      const newStatus = confirmArchiveMed.status === "ACTIVE" ? "ARCHIVED" : "ACTIVE";
      await updateMedicationStatus(targetUid, confirmArchiveMed.id, newStatus);
      await loadData(targetUid);
      const medLabel = translateMedicationName(confirmArchiveMed.name, language);
      showToast({
        message:
          newStatus === "ARCHIVED"
            ? isRTL
              ? `تمت أرشفة ${medLabel}`
              : `Archived ${medLabel}.`
            : isRTL
            ? `تمت استعادة ${medLabel}`
            : `Restored ${medLabel} to active prescriptions.`,
        variant: "success",
      });
      setConfirmArchiveMed(null);
    } finally {
      setArchiveBusy(false);
    }
  };

  const countByStatus = {
    ACTIVE: medications.filter((m) => m.status === "ACTIVE").length,
    PAUSED: medications.filter((m) => m.status === "PAUSED").length,
    ARCHIVED: medications.filter((m) => m.status === "ARCHIVED").length,
    ALL: medications.length,
  };

  const filteredMeds = medications.filter((m) => {
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      m.name.toLowerCase().includes(q) ||
      m.strength.toLowerCase().includes(q) ||
      (m.activeIngredient || "").toLowerCase().includes(q);
    const matchesFilter = filterStatus === "ALL" || m.status === filterStatus;
    return matchesSearch && matchesFilter;
  });

  const formatFrequency = (freq: string) => {
    if (freq === "DAILY") return isRTL ? "يومياً" : "Daily";
    if (freq === "SPECIFIC_DAYS") return isRTL ? "أيام محددة" : "Specific days";
    if (freq === "INTERVAL_DAYS") return isRTL ? "كل عدة أيام" : "Interval";
    if (freq === "AS_NEEDED") return isRTL ? "عند اللزوم" : "As needed";
    return freq;
  };

  return (
    <DashboardLayout>
      <div className="space-y-6 max-w-6xl mx-auto w-full min-w-0">
        {/* Top Action Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2 border-b border-hairline">
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl font-semibold text-label-primary tracking-tight break-words">
              {t("medications.title")}
            </h1>
            <p className="text-xs sm:text-sm text-label-secondary mt-0.5 leading-relaxed">
              {t("medications.subtitle")}
            </p>
          </div>

          {!isCaregiverView && (
            <Link href="/medications/new" className="w-full sm:w-auto">
              <Button variant="primary" size="md" className="gap-1.5 w-full sm:w-auto">
                <Plus className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
                <span>{t("medications.addNew")}</span>
              </Button>
            </Link>
          )}
        </div>

        {!hasScope("VIEW_SCHEDULE") && isCaregiverView && (
          <Alert variant="warning" title={isRTL ? "صلاحية محدودة" : "Restricted Access"}>
            {isRTL
              ? `ليست لديك صلاحية عرض الأدوية للمريض ${activePatientName}.`
              : `You do not have VIEW_SCHEDULE permission for ${activePatientName}.`}
          </Alert>
        )}

        {/* Filter & Search Bar */}
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3 sm:gap-4 bg-surface-card p-3 sm:p-4 rounded-lg border border-hairline shadow-card">
          <div className="w-full lg:w-80">
            <Input
              srOnlyLabel={isRTL ? "البحث في الأدوية" : "Search medications"}
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={isRTL ? "البحث بالاسم أو المادة الفعالة أو التركيز..." : "Search medication, ingredient, or strength..."}
              leadingIcon={<Search className="w-4 h-4" aria-hidden="true" />}
            />
          </div>

          <div className="flex items-center self-stretch lg:self-auto overflow-x-auto">
            <TabsList className="w-full sm:w-auto">
              {(["ACTIVE", "PAUSED", "ARCHIVED", "ALL"] as const).map((status) => {
                const label =
                  status === "ACTIVE"
                    ? isRTL
                      ? "النشطة"
                      : "Active"
                    : status === "PAUSED"
                    ? isRTL
                      ? "موقوفة مؤقتاً"
                      : "Paused"
                    : status === "ARCHIVED"
                    ? isRTL
                      ? "المؤرشفة"
                      : "Archived"
                    : isRTL
                    ? "الكل"
                    : "All";

                return (
                  <TabsTrigger
                    key={status}
                    active={filterStatus === status}
                    onClick={() => setFilterStatus(status)}
                    count={countByStatus[status]}
                    className="flex-1 sm:flex-none text-xs"
                  >
                    {label}
                  </TabsTrigger>
                );
              })}
            </TabsList>
          </div>
        </div>

        {/* Medications Grid */}
        {loading ? (
          <SkeletonList count={6} />
        ) : filteredMeds.length === 0 ? (
          <Card>
            <EmptyState
              icon={Pill}
              title={t("medications.noMedsFound")}
              description={
                searchQuery
                  ? isRTL
                    ? `لم يتم العثور على أدوية مطابقة للبحث "${searchQuery}".`
                    : `No medications match "${searchQuery}".`
                  : t("medications.startAdding")
              }
              action={
                !isCaregiverView ? (
                  <Link href="/medications/new">
                    <Button variant="primary" size="md" className="">
                      + {t("medications.addNew")}
                    </Button>
                  </Link>
                ) : undefined
              }
            />
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
            {filteredMeds.map((med) => {
              const medSchedules = schedules.filter((s) => s.medicationId === med.id);
              const medDisplayName = translateMedicationName(med.name, language);
              const medInstructions = translateInstruction(med.instructions, language);

              return (
                <Card
                  key={med.id}
                  className="flex flex-col justify-between hover:border-control transition-colors p-0 overflow-hidden"
                >
                  <CardContent className="p-4 sm:p-5 space-y-4">
                    {/* Header Pill */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-2.5 min-w-0 flex-1">
                        <span
                          className="w-1 self-stretch min-h-[36px] rounded-full flex-shrink-0"
                          style={{ backgroundColor: med.colorTag || "#0f172a" }}
                          aria-hidden="true"
                        />
                        <div className="min-w-0 flex-1">
                          <h2 className="font-semibold text-sm sm:text-[15px] text-label-primary leading-tight break-words">
                            <Link
                              href={`/medications/${med.id}`}
                              className="hover:underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary rounded-sm inline-flex items-center min-h-[24px]"
                            >
                              {medDisplayName}
                            </Link>
                          </h2>
                          <div className="flex flex-wrap items-center gap-1.5 mt-1">
                            <span className="font-mono text-[11px] font-medium px-1.5 py-0.5 rounded bg-surface-elevated text-label-secondary border border-hairline tabular-numbers">
                              <bdi dir="ltr">{med.strength}</bdi> &bull; {med.form}
                            </span>
                            {med.activeIngredient && (
                              <span className="text-[11px] font-medium px-1.5 py-0.5 rounded bg-surface-elevated text-label-secondary border border-hairline">
                                {med.activeIngredient}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <Badge
                        variant={
                          med.status === "ACTIVE"
                            ? "success"
                            : med.status === "PAUSED"
                            ? "warning"
                            : "default"
                        }
                        className="flex-shrink-0"
                      >
                        {med.status === "ACTIVE"
                          ? isRTL
                            ? "نشط"
                            : "Active"
                          : med.status === "PAUSED"
                          ? isRTL
                            ? "موقوف"
                            : "Paused"
                          : isRTL
                          ? "مؤرشف"
                          : "Archived"}
                      </Badge>
                    </div>

                    {/* Prescribed Instructions */}
                    {medInstructions && (
                      <div className="p-3 rounded-md bg-surface-elevated border border-hairline text-xs text-label-secondary leading-relaxed break-words">
                        <span className="font-bold text-label-primary block mb-0.5">
                          {t("medications.instructions")}:
                        </span>
                        {medInstructions}
                      </div>
                    )}

                    {/* Schedule times */}
                    <div className="text-xs text-label-secondary space-y-1 border-t border-hairline pt-3">
                      <div className="flex items-center gap-1.5 font-semibold text-label-primary">
                        <Clock className="w-3.5 h-3.5 text-accent-primary flex-shrink-0" aria-hidden="true" />
                        <span>{isRTL ? "مواعيد الجرعات المجدولة:" : "Scheduled Cadence:"}</span>
                      </div>
                      {medSchedules.length > 0 ? (
                        <div className="ps-5 text-label-secondary space-y-0.5 break-words tabular-numbers">
                          {medSchedules.map((s) => (
                            <div key={s.id}>
                              {formatFrequency(s.frequencyType)}:{" "}
                              <bdi dir="ltr">{s.doseTimes.join(", ")}</bdi> ({s.dosageQuantity})
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="ps-5 text-label-tertiary italic">
                          {isRTL ? "لا توجد مواعيد ثابتة (عند اللزوم / PRN)" : "No fixed times (As needed / PRN)"}
                        </p>
                      )}
                    </div>

                    {/* Dates & Doctor info */}
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-label-tertiary border-t border-hairline pt-3 tabular-numbers">
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 flex-shrink-0" aria-hidden="true" />
                        <span>{isRTL ? "بدأ:" : "Started:"}</span>
                        <bdi dir="ltr">{med.startDate}</bdi>
                      </span>
                      {med.prescribedBy && <span className="truncate max-w-[150px]">{med.prescribedBy}</span>}
                    </div>
                  </CardContent>

                  {/* Card Action Footer */}
                  <div className="px-4 py-2 bg-surface-elevated border-t border-hairline flex items-center justify-between gap-2 text-xs">
                    {!isCaregiverView ? (
                      <button
                        type="button"
                        onClick={() => setConfirmArchiveMed(med)}
                        className="text-label-secondary hover:text-label-primary font-semibold inline-flex items-center gap-1.5 min-h-[24px] px-2 rounded-md hover:bg-surface-card transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary"
                      >
                        <Archive className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>
                          {med.status === "ACTIVE"
                            ? isRTL
                              ? "أرشفة"
                              : "Archive"
                            : isRTL
                            ? "استعادة"
                            : "Restore"}
                        </span>
                      </button>
                    ) : (
                      <span className="text-xs text-label-tertiary px-1">
                        {isRTL ? "للقراءة فقط" : "Read-only"}
                      </span>
                    )}
                    <div className="flex items-center gap-2">
                      <Link
                        href={`/medications/${med.id}`}
                        className="text-label-primary hover:text-accent-primary font-semibold min-h-[24px] px-2.5 inline-flex items-center rounded-md hover:bg-surface-card transition-colors"
                      >
                        {isRTL ? "التفاصيل" : "Details"}
                      </Link>
                      {!isCaregiverView && (
                        <Link
                          href={`/medications/new?edit=${med.id}`}
                          className="text-accent-primary hover:underline font-semibold min-h-[24px] px-2.5 inline-flex items-center rounded-md hover:bg-surface-card transition-colors"
                        >
                          {t("common.edit")}
                        </Link>
                      )}
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {/* Archive / Restore Confirmation Modal */}
      <Modal
        isOpen={!!confirmArchiveMed}
        onClose={() => !archiveBusy && setConfirmArchiveMed(null)}
        size="sm"
        title={
          confirmArchiveMed?.status === "ACTIVE"
            ? isRTL
              ? "تأكيد أرشفة الدواء"
              : "Archive Prescription?"
            : isRTL
            ? "استعادة الدواء إلى النشطة"
            : "Restore Prescription?"
        }
        description={
          confirmArchiveMed
            ? confirmArchiveMed.status === "ACTIVE"
              ? isRTL
                ? `ستنتقل وصفة ${translateMedicationName(confirmArchiveMed.name, language)} إلى المؤرشفة وتتوقف التذكيرات اليومية لها.`
                : `Moving ${confirmArchiveMed.name} to Archive stops daily dose reminders. You can restore it anytime.`
              : isRTL
              ? `ستعود وصفة ${translateMedicationName(confirmArchiveMed.name, language)} إلى القائمة النشطة.`
              : `Restoring ${confirmArchiveMed.name} reactivates it in your active medication list.`
            : undefined
        }
      >
        <div className="flex flex-col-reverse sm:flex-row justify-end gap-2.5 pt-2">
          <Button
            variant="outline"
            size="sm"
            disabled={archiveBusy}
            onClick={() => setConfirmArchiveMed(null)}
            className=" w-full sm:w-auto"
          >
            {t("common.cancel")}
          </Button>
          <Button
            variant={confirmArchiveMed?.status === "ACTIVE" ? "warning" : "primary"}
            size="sm"
            isLoading={archiveBusy}
            onClick={handleConfirmToggleArchive}
            className=" w-full sm:w-auto"
          >
            {confirmArchiveMed?.status === "ACTIVE"
              ? isRTL
                ? "نعم، أرشفة"
                : "Archive Prescription"
              : isRTL
              ? "استعادة الدواء"
              : "Restore Prescription"}
          </Button>
        </div>
      </Modal>
    </DashboardLayout>
  );
}
