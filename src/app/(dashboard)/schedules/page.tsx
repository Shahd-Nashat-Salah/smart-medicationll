"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/lib/firebase/auth-context";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { Alert } from "@/components/ui/alert";
import { SkeletonList } from "@/components/ui/skeleton";
import { CalendarDays, Clock, Pill, Plus, Edit } from "lucide-react";
import { FrequencyType, Medication, MedicationSchedule } from "@/types";
import { getMedications, getSchedules } from "@/features/medications/actions";
import { useCaregiverContext } from "@/lib/caregivers/caregiver-context";
import { useLanguage } from "@/lib/i18n/language-context";
import { translateMedicationName } from "@/lib/i18n/translations";

export default function SchedulesPage() {
  const { profile } = useAuth();
  const { activePatientId, isCaregiverView, hasScope, activePatientName } = useCaregiverContext();
  const { t, language, isRTL } = useLanguage();
  const [medications, setMedications] = useState<Medication[]>([]);
  const [schedules, setSchedules] = useState<MedicationSchedule[]>([]);
  const [loading, setLoading] = useState(true);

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

  const formatCadence = (sched: MedicationSchedule) => {
    const map: Record<FrequencyType, { en: string; ar: string }> = {
      DAILY: { en: "Daily", ar: "يومياً" },
      SPECIFIC_DAYS: { en: "Specific Days", ar: "أيام محددة" },
      INTERVAL_DAYS: {
        en: `Every ${sched.intervalDays || 2} Days`,
        ar: `كل ${sched.intervalDays || 2} أيام`,
      },
      AS_NEEDED: { en: "As Needed (PRN)", ar: "عند اللزوم" },
    };
    const entry = map[sched.frequencyType] || { en: sched.frequencyType, ar: sched.frequencyType };
    return isRTL ? entry.ar : entry.en;
  };

  return (
    <DashboardLayout>
      <div className="space-y-6 max-w-6xl mx-auto w-full min-w-0">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2 border-b border-hairline">
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl font-semibold text-label-primary tracking-tight break-words">
              {t("schedules.title")}
            </h1>
            <p className="text-xs sm:text-sm text-label-secondary mt-0.5 leading-relaxed">
              {t("schedules.subtitle")}
            </p>
          </div>

          {!isCaregiverView && (
            <Link href="/medications/new" className="w-full sm:w-auto">
              <Button variant="primary" size="md" className="gap-2 font-semibold w-full sm:w-auto">
                <Plus className="w-5 h-5 flex-shrink-0" aria-hidden="true" />
                <span>{t("medications.addNew")}</span>
              </Button>
            </Link>
          )}
        </div>

        {!hasScope("VIEW_SCHEDULE") && isCaregiverView && (
          <Alert variant="warning" title={isRTL ? "صلاحية محدودة" : "Restricted Access"}>
            {isRTL
              ? `ليست لديك صلاحية عرض الجداول للمريض ${activePatientName}.`
              : `You do not have VIEW_SCHEDULE permission for ${activePatientName}.`}
          </Alert>
        )}

        {loading ? (
          <SkeletonList count={4} />
        ) : schedules.length === 0 ? (
          <Card>
            <EmptyState
              icon={CalendarDays}
              title={isRTL ? "لم يتم ضبط جداول أدوية بعد" : "No Schedules Configured"}
              description={
                isRTL
                  ? "أضف أدويتك وحدد أوقات تناولها اليومية لإنشاء خانات التذكيرات التلقائية."
                  : "Add your medications and choose their times of day to generate scheduled reminder slots."
              }
              action={
                !isCaregiverView ? (
                  <Link href="/medications/new">
                    <Button variant="primary" size="md" className="">
                      {isRTL ? "+ إنشاء أول جدول زمني" : "Create First Schedule"}
                    </Button>
                  </Link>
                ) : undefined
              }
            />
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
            {schedules.map((sched) => {
              const med = medications.find((m) => m.id === sched.medicationId);
              const medName = med?.name || sched.medicationName || "Medication";
              const medDisplayName = translateMedicationName(medName, language);
              const isScheduleActive = (med?.status ?? "ACTIVE") === "ACTIVE" && sched.active;

              return (
                <Card key={sched.id} className="p-4 sm:p-5 flex flex-col justify-between gap-4">
                  <CardContent className="p-0 space-y-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-2.5 min-w-0 flex-1">
                        <span
                          className="w-1 self-stretch min-h-[36px] rounded-full flex-shrink-0"
                          style={{ backgroundColor: med?.colorTag || "#0f172a" }}
                          aria-hidden="true"
                        />
                        <div className="min-w-0 flex-1">
                          <h2 className="font-semibold text-sm sm:text-[15px] text-label-primary break-words">
                            <Link
                              href={`/medications/${sched.medicationId}`}
                              className="hover:underline underline-offset-4 inline-flex items-center min-h-[24px]"
                            >
                              {medDisplayName}
                            </Link>
                          </h2>
                          <span className="text-xs text-label-secondary block truncate tabular-numbers mt-0.5">
                            {med?.strength ? <bdi dir="ltr">{med.strength}</bdi> : ""}
                            {med?.strength ? " • " : ""}
                            {sched.dosageQuantity}
                          </span>
                        </div>
                      </div>

                      <Badge variant={isScheduleActive ? "success" : "default"} className="flex-shrink-0">
                        {isScheduleActive
                          ? isRTL
                            ? "نشط"
                            : "Active"
                          : isRTL
                          ? "متوقف"
                          : "Paused"}
                      </Badge>
                    </div>

                    <div className="p-3.5 bg-surface-elevated rounded-md border border-hairline space-y-2 text-xs tabular-numbers">
                      <div className="flex flex-wrap items-center justify-between gap-1">
                        <span className="text-label-secondary font-medium">{t("schedules.frequency")}:</span>
                        <span className="font-semibold text-label-primary">{formatCadence(sched)}</span>
                      </div>
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 border-t border-hairline pt-2">
                        <span className="text-label-secondary font-medium">{t("schedules.doseTimes")}:</span>
                        <span className="font-semibold text-label-primary flex items-center gap-1 flex-wrap">
                          <Clock className="w-3.5 h-3.5 text-accent-primary flex-shrink-0" aria-hidden="true" />
                          <bdi dir="ltr">{sched.doseTimes.join(", ")}</bdi>
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-1 border-t border-hairline pt-2">
                        <span className="text-label-secondary font-medium">
                          {isRTL ? "المنطقة الزمنية:" : "Time Zone:"}
                        </span>
                        <bdi dir="ltr" className="text-label-primary font-medium">
                          {sched.timeZone || "UTC"}
                        </bdi>
                      </div>
                    </div>
                  </CardContent>

                  {!isCaregiverView && (
                    <div className="flex justify-end border-t border-hairline pt-3">
                      <Link href={`/medications/new?edit=${sched.medicationId}`}>
                        <Button variant="outline" size="sm" className="gap-1.5">
                          <Edit className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{isRTL ? "تعديل الجدول" : "Edit Cadence"}</span>
                        </Button>
                      </Link>
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
