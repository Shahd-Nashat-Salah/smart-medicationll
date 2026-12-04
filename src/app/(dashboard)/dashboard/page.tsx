"use client";

import React, { useEffect, useId, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/lib/firebase/auth-context";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert } from "@/components/ui/alert";
import { Modal } from "@/components/ui/modal";
import { MetricCard } from "@/components/ui/metric-card";
import { EmptyState } from "@/components/ui/empty-state";
import { SkeletonAdherenceHub } from "@/components/ui/skeleton";
import { Select } from "@/components/ui/select";
import { useToast } from "@/components/ui/toast";
import {
  Pill,
  Clock,
  CheckCircle2,
  XCircle,
  ArrowRight,
  ArrowUpRight,
  ShieldCheck,
} from "lucide-react";
import { Medication, MedicationSchedule, ScheduledDoseSlot, DoseLog, LabReport, DoseEvent, SkipReason } from "@/types";
import { getMedications, getSchedules, seedStarterMedications } from "@/features/medications/actions";
import { getDoseLogs, logDose, revertDoseLog } from "@/features/dose-logs/actions";
import { getLabReports } from "@/features/laboratory/actions";
import { syncDailyDoseEvents } from "@/features/schedules/events";
import { getNotificationPreferences } from "@/features/settings/actions";
import { getCaregiverRelationships } from "@/features/caregivers/actions";
import { useCaregiverContext } from "@/lib/caregivers/caregiver-context";
import { generateDailySlots, calculateAdherenceMetrics, getLocalDateString } from "@/lib/dates/timezone";
import { ActiveReminderAlert } from "@/components/reminders/active-reminder-alert";
import { useLanguage } from "@/lib/i18n/language-context";
import { translateMedicationName, translateInstruction } from "@/lib/i18n/translations";

export default function DashboardPage() {
  const { user, profile, isDemoUser, loading: authLoading } = useAuth();
  const {
    activePatientId,
    activePatientName,
    isCaregiverView,
    grantedScopes,
    hasScope,
    notifications,
    markAsRead,
  } = useCaregiverContext();
  const { t, language, isRTL } = useLanguage();
  const { showToast } = useToast();
  const router = useRouter();
  const skipNoteId = useId();

  const [medications, setMedications] = useState<Medication[]>([]);
  const [schedules, setSchedules] = useState<MedicationSchedule[]>([]);
  const [doseLogs, setDoseLogs] = useState<DoseLog[]>([]);
  const [labReports, setLabReports] = useState<LabReport[]>([]);
  const [overdueEvents, setOverdueEvents] = useState<DoseEvent[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [seedingLoading, setSeedingLoading] = useState(false);

  // Skip Modal State
  const [skipModalSlot, setSkipModalSlot] = useState<ScheduledDoseSlot | null>(null);
  const [skipReason, setSkipReason] = useState<SkipReason>("FORGOT");
  const [skipNote, setSkipNote] = useState<string>("");
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const todayStr = getLocalDateString(new Date(), profile?.timeZone);
  const targetUid = activePatientId || profile?.uid || "";

  useEffect(() => {
    if (!authLoading && !user && !profile) {
      router.push("/login");
      return;
    }

    if (targetUid) {
      loadDashboardData(targetUid);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authLoading, user, profile, targetUid, isCaregiverView, router]);

  const loadDashboardData = async (uid: string) => {
    setIsLoading(true);
    try {
      const canSchedule = !isCaregiverView || hasScope("VIEW_SCHEDULE");
      const canLogs = !isCaregiverView || hasScope("VIEW_DOSE_LOGS");
      const canLabs = !isCaregiverView || hasScope("VIEW_LAB_RESULTS");

      const [meds, scheds, logs, reps] = await Promise.all([
        canSchedule ? getMedications(uid) : Promise.resolve([]),
        canSchedule ? getSchedules(uid) : Promise.resolve([]),
        canLogs ? getDoseLogs(uid, 30) : Promise.resolve([]),
        canLabs ? getLabReports(uid) : Promise.resolve([]),
      ]);
      setMedications(meds);
      setSchedules(scheds);
      setDoseLogs(logs);
      setLabReports(reps);

      if (!isCaregiverView && profile?.uid === uid) {
        try {
          const [prefs, caregivers] = await Promise.all([
            getNotificationPreferences(uid),
            getCaregiverRelationships(uid),
          ]);
          const syncRes = await syncDailyDoseEvents({
            patientUserId: uid,
            patientName: profile?.displayName || profile?.email || "Patient",
            medications: meds,
            schedules: scheds,
            doseLogs: logs,
            preferences: prefs,
            caregivers,
            timeZone: profile?.timeZone,
          });
          setOverdueEvents(syncRes.overdueEvents);
        } catch (syncErr) {
          console.warn("DoseEvent sync skipped:", syncErr);
          setOverdueEvents([]);
        }
      } else {
        setOverdueEvents([]);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleUndoDose = async (slot: ScheduledDoseSlot) => {
    if (!profile?.uid || !targetUid) return;
    await revertDoseLog(profile.uid, {
      medicationId: slot.medicationId,
      scheduleId: slot.scheduleId,
      medicationName: slot.medicationName,
      scheduledTime: slot.scheduledTime,
      scheduledDate: todayStr,
    });
    await loadDashboardData(targetUid);
  };

  const handleTakeDose = async (slot: ScheduledDoseSlot) => {
    if (!profile?.uid || isCaregiverView || !targetUid) return;
    setActionLoading(slot.slotId);
    try {
      await logDose(profile.uid, {
        medicationId: slot.medicationId,
        scheduleId: slot.scheduleId,
        medicationName: slot.medicationName,
        scheduledTime: slot.scheduledTime,
        scheduledDate: todayStr,
        status: "TAKEN",
      });
      await loadDashboardData(targetUid);
      const displayMed = translateMedicationName(slot.medicationName, language);
      showToast({
        message: isRTL
          ? `تم تسجيل أخذ ${displayMed} (${slot.scheduledTime})`
          : `Marked ${displayMed} (${slot.scheduledTime}) as taken.`,
        variant: "success",
        undoLabel: t("common.undo"),
        durationMs: 8000,
        onUndo: () => handleUndoDose(slot),
      });
    } finally {
      setActionLoading(null);
    }
  };

  const handleLoadStarterMedications = async () => {
    if (!profile?.uid || isCaregiverView || !targetUid) return;
    setSeedingLoading(true);
    try {
      await seedStarterMedications(profile.uid);
      await loadDashboardData(targetUid);
    } catch (err) {
      console.error("Error seeding medications:", err);
    } finally {
      setSeedingLoading(false);
    }
  };

  const handleConfirmSkip = async () => {
    if (!profile?.uid || isCaregiverView || !targetUid || !skipModalSlot) return;
    const slotToSkip = skipModalSlot;
    setActionLoading(slotToSkip.slotId);
    try {
      await logDose(profile.uid, {
        medicationId: slotToSkip.medicationId,
        scheduleId: slotToSkip.scheduleId,
        medicationName: slotToSkip.medicationName,
        scheduledTime: slotToSkip.scheduledTime,
        scheduledDate: todayStr,
        status: "SKIPPED",
        skipReason,
        notes: skipNote || undefined,
      });
      setSkipModalSlot(null);
      setSkipNote("");
      await loadDashboardData(targetUid);
      const displayMed = translateMedicationName(slotToSkip.medicationName, language);
      showToast({
        message: isRTL
          ? `تم تسجيل تخطي ${displayMed} (${slotToSkip.scheduledTime})`
          : `Recorded skipped dose for ${displayMed} (${slotToSkip.scheduledTime}).`,
        variant: "info",
        undoLabel: t("common.undo"),
        durationMs: 8000,
        onUndo: () => handleUndoDose(slotToSkip),
      });
    } finally {
      setActionLoading(null);
    }
  };

  const scopeLabel = (scope: string) => {
    if (scope === "VIEW_SCHEDULE") return isRTL ? "الجداول والأدوية" : "Schedule & Meds";
    if (scope === "VIEW_DOSE_LOGS") return isRTL ? "سجل الجرعات" : "Dose Logs";
    if (scope === "VIEW_LAB_RESULTS") return isRTL ? "نتائج المختبر" : "Lab Results";
    return scope;
  };

  const todaySlots = generateDailySlots(medications, schedules, todayStr, doseLogs);
  const handledTakeSlotRef = React.useRef<string | null>(null);

  useEffect(() => {
    if (isLoading || isCaregiverView || !profile?.uid || typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const takeSlot = params.get("takeSlot");
    if (!takeSlot || handledTakeSlotRef.current === takeSlot) return;
    const matched = todaySlots.find((s) => s.slotId === takeSlot && s.status !== "TAKEN");
    if (!matched) return;
    handledTakeSlotRef.current = takeSlot;
    window.history.replaceState({}, "", "/dashboard");
    handleTakeDose(matched);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoading, isCaregiverView, profile?.uid, todaySlots]);
  const takenCount = todaySlots.filter((s) => s.status === "TAKEN").length;
  const skippedCount = todaySlots.filter((s) => s.status === "SKIPPED").length;
  const metrics = calculateAdherenceMetrics(todaySlots.length, takenCount, skippedCount);

  const pendingLabReviews = labReports.filter((r) => r.status === "EXTRACTED");

  const morningSlots = todaySlots.filter((s) => s.scheduledTime < "12:00");
  const afternoonSlots = todaySlots.filter((s) => s.scheduledTime >= "12:00" && s.scheduledTime < "17:00");
  const eveningSlots = todaySlots.filter((s) => s.scheduledTime >= "17:00");

  const timelineSections = [
    {
      title: isRTL ? "جرعات الصباح" : "Morning Regimen",
      slots: morningSlots,
      badge: isRTL ? "قبل 12:00 ظهراً" : "Before 12:00 PM",
    },
    {
      title: isRTL ? "جرعات الظهيرة" : "Afternoon Regimen",
      slots: afternoonSlots,
      badge: isRTL ? "12:00 - 5:00 عصراً" : "12:00 PM - 5:00 PM",
    },
    {
      title: isRTL ? "جرعات المساء وقبل النوم" : "Evening & Bedtime",
      slots: eveningSlots,
      badge: isRTL ? "بعد 5:00 مساءً" : "After 5:00 PM",
    },
  ].filter((sec) => sec.slots.length > 0);

  const ringRadius = 40;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringStrokeOffset =
    todaySlots.length === 0
      ? 0
      : ringCircumference - (metrics.adherencePercentage / 100) * ringCircumference;

  return (
    <DashboardLayout>
      <div className="space-y-5 sm:space-y-7 max-w-6xl mx-auto w-full min-w-0">
        {/* Compact Caregiver Session Strip (above fold) */}
        {isCaregiverView && (
          <div className="space-y-2">
            <div className="min-h-[48px] px-3.5 py-2.5 rounded-lg bg-accent-tint border border-accent-primary/25 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex flex-wrap items-center gap-2 min-w-0">
                <ShieldCheck className="w-4 h-4 text-accent-primary flex-shrink-0" aria-hidden="true" />
                <span className="font-bold text-label-primary">
                  {isRTL ? `متابعة: ${activePatientName || "المريض"}` : `Caregiver Mode: ${activePatientName || "Patient"}`}
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  {grantedScopes.map((scope) => (
                    <Badge key={scope} variant="info" className="text-[11px]">
                      {scopeLabel(scope)}
                    </Badge>
                  ))}
                  {grantedScopes.length === 0 && (
                    <Badge variant="warning">{isRTL ? "دون صلاحيات" : "No scopes granted"}</Badge>
                  )}
                </div>
              </div>
              <Link
                href="/caregivers"
                className="text-xs font-medium text-label-primary underline decoration-hairline underline-offset-4 hover:decoration-label-primary inline-flex items-center min-h-[24px] px-1.5"
              >
                {isRTL ? "إدارة المريض" : "Switch / Access"}
              </Link>
            </div>
            {!hasScope("VIEW_SCHEDULE") && (
              <Alert variant="warning" title={isRTL ? "صلاحية عرض الجدول مقيدة" : "Schedule Access Restricted"}>
                {isRTL
                  ? "صلاحية عرض الجدول غير ممنوحة لهذا المريض حالياً."
                  : "VIEW_SCHEDULE scope is not granted for this patient."}
              </Alert>
            )}
          </div>
        )}

        {/* Header Greeting & Date Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-hairline">
          <div className="min-w-0">
            <p className="font-mono text-xs font-medium text-label-tertiary mb-1 tabular-numbers">
              <bdi dir="ltr">{todayStr}</bdi>
            </p>
            <h1 className="text-xl sm:text-2xl font-semibold text-label-primary tracking-[-0.02em] break-words">
              {isCaregiverView
                ? isRTL
                  ? `متابعة الحالة: ${activePatientName || "المريض"}`
                  : `Monitoring: ${activePatientName || "Patient"}`
                : isRTL
                ? `مرحباً، ${profile?.displayName?.split(" ")[0] || "المريض"}`
                : `Good day, ${profile?.displayName?.split(" ")[0] || "Patient"}`}
            </h1>
            <p className="mt-0.5 text-xs sm:text-sm text-label-secondary leading-relaxed">
              {isCaregiverView
                ? isRTL
                  ? "أنت تعرض السجل الطبي بصفة مقدم رعاية بصلاحيات القراءة الممنوحة."
                  : "Read-only caregiver oversight mode scoped by patient consent permissions."
                : isRTL
                ? "إليك برنامج أدويتك المنظم ومستوى الالتزام لليوم."
                : "Your daily medication regimen organized by chronological cadence."}
            </p>
          </div>

          {!isCaregiverView && (
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <Link href="/medications/new" className="w-full sm:w-auto">
                <Button variant="primary" size="md" className="w-full sm:w-auto">
                  <span>{t("medications.addNew")}</span>
                </Button>
              </Link>
            </div>
          )}
        </div>

        {/* Unread Caregiver Missed-Dose Alerts */}
        {isCaregiverView &&
          notifications
            .filter((n) => !n.read && (!activePatientId || n.patientUserId === activePatientId))
            .slice(0, 3)
            .map((notif) => (
              <Alert
                key={notif.id}
                variant={notif.type === "MISSED_DOSE_ALERT" ? "warning" : "info"}
                title={notif.title}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <span>{notif.message}</span>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => markAsRead(notif.id)}
                    className="flex-shrink-0"
                  >
                    {isRTL ? "تم الاطلاع" : "Acknowledge"}
                  </Button>
                </div>
              </Alert>
            ))}

        {/* Overdue Unconfirmed Doses Warning for Patient */}
        {!isCaregiverView && overdueEvents.length > 0 && (
          <Alert
            variant="warning"
            title={isRTL ? "تنبيه: جرعات متأخرة لم يتم تسجيلها" : "Overdue Scheduled Doses Detected"}
          >
            {isRTL
              ? `لديك ${overdueEvents.length} جرعة تجاوزت فترة السماح اليوم: `
              : `You have ${overdueEvents.length} dose${overdueEvents.length > 1 ? "s" : ""} past the reminder grace window today: `}
            <strong className="font-semibold">
              {overdueEvents
                .map((e) => `${translateMedicationName(e.medicationName, language)} (${e.scheduledTime})`)
                .join(", ")}
            </strong>
          </Alert>
        )}

        {/* Real-time Dose Reminder Alert Banner */}
        {!isCaregiverView && hasScope("VIEW_SCHEDULE") && (
          <ActiveReminderAlert slots={todaySlots} onTakeDose={handleTakeDose} />
        )}

        {/* Pending Lab Extraction Banner Alert */}
        {pendingLabReviews.length > 0 && (
          <Alert
            variant="warning"
            title={isRTL ? "تحليل مخبري بانتظار المراجعة" : "Laboratory Report Ready for Review"}
          >
            <div className="flex flex-wrap items-center gap-2">
              <span>
                {isRTL
                  ? `لديك ${pendingLabReviews.length} تقرير مخبري بانتظار مراجعتك وتأكيدك.`
                  : `You have ${pendingLabReviews.length} laboratory report waiting for your confirmation.`}
              </span>
              <Link
                href={`/lab-reports/${pendingLabReviews[0].id}`}
                className="font-semibold underline underline-offset-4 hover:opacity-80 inline-flex items-center min-h-[24px]"
              >
                {isRTL ? "مراجعة المؤشرات الآن" : "Review extracted biomarkers"}
              </Link>
            </div>
          </Alert>
        )}

        {/* Clinical Precision Adherence Progress Hub */}
        {isLoading ? (
          <SkeletonAdherenceHub />
        ) : (
          <div className="rounded-lg border border-hairline bg-surface-card p-5 sm:p-6 lg:p-7 shadow-card transition-colors w-full min-w-0">
            <div className="flex flex-col lg:flex-row items-center justify-between gap-6 sm:gap-8">
              {/* Left: Glanceable Activity Ring & Narrative */}
              <div className="flex flex-col sm:flex-row items-center gap-5 sm:gap-6 text-center sm:text-start w-full lg:w-auto">
                <div className="relative w-24 h-24 sm:w-28 sm:h-28 flex-shrink-0 flex items-center justify-center">
                  <svg className="w-24 h-24 sm:w-28 sm:h-28 transform -rotate-90" viewBox="0 0 100 100" aria-hidden="true">
                    <circle
                      cx="50"
                      cy="50"
                      r={ringRadius}
                      className="stroke-slate-200 dark:stroke-slate-800"
                      strokeWidth="9"
                      fill="transparent"
                    />
                    <circle
                      cx="50"
                      cy="50"
                      r={ringRadius}
                      className="stroke-[color:var(--accent-primary)] transition-all duration-700 ease-out motion-reduce:transition-none"
                      strokeWidth="9"
                      strokeDasharray={ringCircumference}
                      strokeDashoffset={ringStrokeOffset}
                      strokeLinecap="round"
                      fill="transparent"
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center select-none pointer-events-none">
                    <span className="text-xl font-semibold text-label-primary tracking-tight tabular-numbers">
                      <bdi dir="ltr">{metrics.adherencePercentage}%</bdi>
                    </span>
                    <span className="text-[11px] font-medium uppercase tracking-wider text-label-tertiary">
                      {isRTL ? "الالتزام" : "Score"}
                    </span>
                  </div>
                </div>

                {/* Narrative Status */}
                <div className="space-y-1 min-w-0">
                  <div className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium bg-surface-elevated text-label-secondary border border-hairline">
                    <span className="truncate">
                      {todaySlots.length === 0
                        ? isRTL
                          ? "لا توجد جرعات مجدولة"
                          : "No active doses scheduled"
                        : metrics.adherencePercentage >= 80
                        ? isRTL
                          ? "أداء التزام ممتاز اليوم"
                          : "Optimal Adherence Today"
                        : isRTL
                        ? "متابعة الجدول اليومي"
                        : "Daily Regimen in Progress"}
                    </span>
                  </div>
                  <h2 className="text-base sm:text-lg font-semibold text-label-primary tracking-tight break-words tabular-numbers">
                    {isRTL
                      ? `تم أخذ ${takenCount} من أصل ${todaySlots.length} جرعات مجدولة`
                      : `${takenCount} of ${todaySlots.length} scheduled doses taken`}
                  </h2>
                  <p className="text-xs sm:text-sm text-label-secondary max-w-md leading-relaxed tabular-numbers">
                    {todaySlots.length === 0
                      ? isRTL
                        ? "لا توجد جرعات مجدولة لهذا اليوم."
                        : "No scheduled doses are due today."
                      : isRTL
                      ? `${takenCount} تم أخذها • ${skippedCount} تم تخطيها • ${metrics.pendingCount} متبقية اليوم.`
                      : `${takenCount} taken • ${skippedCount} skipped • ${metrics.pendingCount} remaining today.`}
                  </p>
                </div>
              </div>

              {/* Right: Non-truncating 2x2 Micro-Metrics */}
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 gap-2.5 sm:gap-3 w-full lg:w-auto lg:min-w-[270px] border-t lg:border-t-0 lg:border-s border-hairline pt-5 lg:pt-0 lg:ps-7">
                <MetricCard
                  compact
                  title={isRTL ? "أدوية نشطة" : "Active Meds"}
                  value={medications.filter((m) => m.status === "ACTIVE").length}
                  tone="accent"
                />
                <MetricCard
                  compact
                  title={t("dashboard.taken")}
                  value={takenCount}
                  tone="success"
                />
                <MetricCard
                  compact
                  title={t("dashboard.skipped")}
                  value={skippedCount}
                  tone="default"
                />
                <MetricCard
                  compact
                  title={isRTL ? "متبقية" : "Remaining"}
                  value={metrics.pendingCount}
                  tone={metrics.pendingCount > 0 ? "warning" : "default"}
                />
              </div>
            </div>
          </div>
        )}

        {/* TODAY'S REGIMEN: Chronological Regimen View */}
        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <h2 className="text-base sm:text-lg font-semibold text-label-primary tracking-[-0.015em]">
                {t("dashboard.upcomingDoses")}
              </h2>
              <p className="text-xs sm:text-sm text-label-secondary mt-0.5">
                {isRTL
                  ? "تسجيل الجرعات المتناولة والمتخطاة بلمسة واحدة سهلة."
                  : "Tap to record taken doses or document reasons for skipping."}
              </p>
            </div>
            <Link href="/dose-history" className="self-start sm:self-auto">
              <Button variant="ghost" size="sm" className="gap-1.5 text-xs font-medium px-2">
                <span>{t("doseHistory.title")}</span>
                <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" aria-hidden="true" />
              </Button>
            </Link>
          </div>

          {isLoading ? null : todaySlots.length === 0 ? (
            <Card>
              <EmptyState
                as="h3"
                icon={Pill}
                title={t("dashboard.allCaughtUp")}
                description={
                  isRTL
                    ? "لا توجد لديك أي أدوية مجدولة لتناولها اليوم. يمكنك إضافة وصفة جديدة لتفعيل التذكيرات."
                    : "You do not have any active medications scheduled for today. Add a new prescription to start receiving reminders."
                }
                action={
                  !isCaregiverView ? (
                    <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5">
                      <Link href="/medications/new" className="w-full sm:w-auto">
                        <Button variant="primary" size="md" className="w-full sm:w-auto">
                          + {t("medications.addNew")}
                        </Button>
                      </Link>
                      {!isDemoUser && (
                        <Button
                          variant="outline"
                          size="md"
                          onClick={handleLoadStarterMedications}
                          isLoading={seedingLoading}
                          className="w-full sm:w-auto"
                        >
                          {isRTL ? "تحميل عينة وصفات طبية لحسابي" : "Load Clinical Starter Sample"}
                        </Button>
                      )}
                    </div>
                  ) : undefined
                }
              />
            </Card>
          ) : (
            <div className="space-y-5">
              {timelineSections.map((section) => (
                <div key={section.title} className="space-y-2.5">
                  {/* Cadence Section Header */}
                  <div className="flex items-center justify-between border-b border-hairline pb-1.5">
                    <h3 className="font-semibold text-xs sm:text-[13px] tracking-tight text-label-primary truncate">
                      {section.title}
                    </h3>
                    <span className="font-mono text-[11px] text-label-tertiary flex-shrink-0 tabular-numbers">
                      <bdi dir="ltr">{section.badge}</bdi>
                    </span>
                  </div>

                  {/* Doses in this section */}
                  <div className="grid grid-cols-1 gap-2.5">
                    {section.slots.map((slot) => {
                      const isTaken = slot.status === "TAKEN";
                      const isSkipped = slot.status === "SKIPPED";
                      const isPending = !isTaken && !isSkipped;
                      const medDisplayName = translateMedicationName(slot.medicationName, language);
                      const medInstructions = translateInstruction(slot.instructions, language);

                      return (
                        <div
                          key={slot.slotId}
                          className={`flex flex-col sm:flex-row sm:items-center justify-between px-4 py-3 sm:px-4 sm:py-3.5 rounded-xl border transition-colors gap-3 ${
                            isTaken
                              ? "bg-emerald-50/40 dark:bg-emerald-950/20 border-emerald-200/80 dark:border-emerald-900/60"
                              : isSkipped
                              ? "bg-amber-50/40 dark:bg-amber-950/20 border-amber-200/80 dark:border-amber-900/60"
                              : "bg-surface-card border-hairline hover:border-control/40 shadow-subtle"
                          }`}
                        >
                          {/* Dose Info */}
                          <div className="flex items-center gap-3 min-w-0 flex-1">
                            <span
                              className="w-1 self-stretch min-h-[34px] rounded-full flex-shrink-0"
                              style={{ backgroundColor: slot.colorTag || "#0f172a" }}
                              aria-hidden="true"
                            />

                            <div className="space-y-0.5 min-w-0 flex-1">
                              <div className="flex items-center gap-2 flex-wrap">
                                <Link
                                  href={`/medications/${slot.medicationId}`}
                                  className="font-semibold text-sm sm:text-[15px] text-label-primary hover:underline underline-offset-4 break-words inline-flex items-center min-h-[24px]"
                                >
                                  {medDisplayName}
                                </Link>
                                <span className="font-mono text-[11px] font-medium px-1.5 py-0.5 rounded bg-surface-elevated text-label-secondary border border-hairline flex-shrink-0 tabular-numbers">
                                  <bdi dir="ltr">{slot.strength}</bdi>
                                </span>
                                {isTaken && <Badge variant="success">{t("dashboard.taken")}</Badge>}
                                {isSkipped && <Badge variant="warning">{t("dashboard.skipped")}</Badge>}
                              </div>

                              <div className="text-xs text-label-secondary flex items-center gap-1.5 flex-wrap tabular-numbers">
                                <span className="inline-flex items-center gap-1 font-mono font-medium text-label-primary">
                                  <Clock className="w-3 h-3 text-label-tertiary" aria-hidden="true" />
                                  <bdi dir="ltr">{slot.scheduledTime}</bdi>
                                </span>
                                <span className="text-label-tertiary">&bull;</span>
                                <span>{slot.dosageQuantity}</span>
                                {medInstructions && (
                                  <>
                                    <span className="text-label-tertiary">&bull;</span>
                                    <span className="truncate max-w-[220px] sm:max-w-sm text-label-tertiary">
                                      <bdi dir="auto">{medInstructions}</bdi>
                                    </span>
                                  </>
                                )}
                              </div>
                            </div>
                          </div>

                          {/* Tactile Action Controls */}
                          <div className="flex items-center gap-2 self-stretch sm:self-center justify-end sm:justify-start pt-2 sm:pt-0 border-t sm:border-t-0 border-hairline flex-shrink-0">
                            {isPending && !isCaregiverView && (
                              <>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => setSkipModalSlot(slot)}
                                  className="flex-1 sm:flex-none text-label-secondary hover:text-label-primary"
                                  disabled={actionLoading === slot.slotId}
                                >
                                  {t("dashboard.skipDose")}
                                </Button>
                                <Button
                                  variant="primary"
                                  size="sm"
                                  onClick={() => handleTakeDose(slot)}
                                  isLoading={actionLoading === slot.slotId}
                                  className="gap-1.5 flex-1 sm:flex-none"
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5 flex-shrink-0" aria-hidden="true" />
                                  <span>{t("dashboard.markTaken")}</span>
                                </Button>
                              </>
                            )}
                            {isPending && isCaregiverView && (
                              <Badge variant="warning" className="px-2.5 h-7 flex items-center">
                                {isRTL ? "قيد الانتظار" : "Pending Patient Log"}
                              </Badge>
                            )}
                            {isTaken && (
                              <div className="text-xs font-medium text-clinical-success-text flex items-center justify-center gap-1.5 px-2.5 h-7 rounded-md bg-clinical-success-subtle border border-clinical-success-border w-full sm:w-auto">
                                <CheckCircle2 className="w-3.5 h-3.5 text-clinical-success" aria-hidden="true" />
                                <span>{t("dashboard.taken")}</span>
                              </div>
                            )}
                            {isSkipped && (
                              <div className="text-xs font-medium text-clinical-warning-text flex items-center justify-center gap-1.5 px-2.5 h-7 rounded-md bg-clinical-warning-subtle border border-clinical-warning-border w-full sm:w-auto">
                                <XCircle className="w-3.5 h-3.5 text-clinical-warning" aria-hidden="true" />
                                <span>{t("dashboard.skipped")}</span>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Typographic Bento Quick Access Cards */}
        <section className="pt-1 space-y-2.5" aria-labelledby="quick-access-heading">
          <h2 id="quick-access-heading" className="text-[11px] font-medium uppercase tracking-wider text-label-tertiary">
            {isRTL ? "وصول سريع" : "Quick Shortcuts"}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Link
              href={isCaregiverView ? "/lab-reports" : "/lab-reports/upload"}
              className="group block rounded-xl border border-hairline bg-surface-card p-4 sm:p-5 hover:border-control/45 hover:bg-surface-subtle/60 transition-all shadow-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary"
            >
              <div className="flex items-start justify-between gap-3">
                <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-label-tertiary">
                  {isRTL ? "المختبر" : "Laboratory"}
                </span>
                <ArrowUpRight className="w-4 h-4 text-label-tertiary group-hover:text-label-primary transition-colors flex-shrink-0 rtl:-scale-x-100" aria-hidden="true" />
              </div>
              <h3 className="mt-1.5 font-semibold text-sm text-label-primary">
                {isCaregiverView ? t("nav.labReports") : t("labReports.uploadButton")}
              </h3>
              <p className="mt-1 text-xs text-label-secondary leading-relaxed">
                {isRTL
                  ? "مراجعة تقارير التحاليل الطبية واستخراج المؤشرات والاتجاهات بدقة."
                  : "Upload or inspect lab test sheets with extraction and clinical verification."}
              </p>
            </Link>

            {!isCaregiverView && (
              <Link
                href="/caregivers"
                className="group block rounded-xl border border-hairline bg-surface-card p-4 sm:p-5 hover:border-control/45 hover:bg-surface-subtle/60 transition-all shadow-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary"
              >
                <div className="flex items-start justify-between gap-3">
                  <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-label-tertiary">
                    {isRTL ? "الأذونات" : "Access Control"}
                  </span>
                  <ArrowUpRight className="w-4 h-4 text-label-tertiary group-hover:text-label-primary transition-colors flex-shrink-0 rtl:-scale-x-100" aria-hidden="true" />
                </div>
                <h3 className="mt-1.5 font-semibold text-sm text-label-primary">
                  {t("caregivers.title")}
                </h3>
                <p className="mt-1 text-xs text-label-secondary leading-relaxed">
                  {isRTL
                    ? "منح صلاحيات اطلاع محددة لأفراد الأسرة أو طاقم التمريض لمتابعة التزامك."
                    : "Grant scoped, revocable read-only access to family members or nurses."}
                </p>
              </Link>
            )}

            <Link
              href="/medications/cost-comparison"
              className="group block rounded-xl border border-hairline bg-surface-card p-4 sm:p-5 hover:border-control/45 hover:bg-surface-subtle/60 transition-all shadow-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary"
            >
              <div className="flex items-start justify-between gap-3">
                <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-label-tertiary">
                  {isRTL ? "التسعير" : "Pricing"}
                </span>
                <ArrowUpRight className="w-4 h-4 text-label-tertiary group-hover:text-label-primary transition-colors flex-shrink-0 rtl:-scale-x-100" aria-hidden="true" />
              </div>
              <h3 className="mt-1.5 font-semibold text-sm text-label-primary">
                {t("nav.costCompare")}
              </h3>
              <p className="mt-1 text-xs text-label-secondary leading-relaxed">
                {isRTL
                  ? "مقارنة البدائل الدوائية المتكافئة في المادة الفعالة والتركيز والشكل الصيدلاني."
                  : "Compare generic and brand pricing matched by active ingredient, strength, and form."}
              </p>
            </Link>

            <Link
              href="/timeline"
              className="group block rounded-xl border border-hairline bg-surface-card p-4 sm:p-5 hover:border-control/45 hover:bg-surface-subtle/60 transition-all shadow-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary"
            >
              <div className="flex items-start justify-between gap-3">
                <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-label-tertiary">
                  {isRTL ? "الأحداث" : "Activity Stream"}
                </span>
                <ArrowUpRight className="w-4 h-4 text-label-tertiary group-hover:text-label-primary transition-colors flex-shrink-0 rtl:-scale-x-100" aria-hidden="true" />
              </div>
              <h3 className="mt-1.5 font-semibold text-sm text-label-primary">
                {t("nav.timeline")}
              </h3>
              <p className="mt-1 text-xs text-label-secondary leading-relaxed">
                {isRTL
                  ? "عرض التسلسل الزمني الموحد للجرعات والتحاليل وتدقيق الأمان."
                  : "Chronological health stream of prescriptions, logged doses, lab panels, and security events."}
              </p>
            </Link>
          </div>
        </section>
      </div>

      {/* Skip Dose Accessible Sheet Modal */}
      <Modal
        isOpen={!!skipModalSlot}
        onClose={() => setSkipModalSlot(null)}
        title={isRTL ? "تسجيل تخطي الجرعة" : "Record Skipped Dose"}
        description={
          skipModalSlot
            ? isRTL
              ? `تسجيل سبب تخطي جرعة ${translateMedicationName(skipModalSlot.medicationName, language)} المجدولة في ${skipModalSlot.scheduledTime}`
              : `Record reason for skipping ${skipModalSlot.medicationName} scheduled for ${skipModalSlot.scheduledTime}`
            : undefined
        }
      >
        <div className="space-y-5">
          <Select
            label={t("reminders.whySkip")}
            value={skipReason}
            onChange={(e) => setSkipReason(e.target.value as SkipReason)}
          >
            <option value="FORGOT">{isRTL ? "نسيان الجرعة في موعدها" : "Forgot to take in time"}</option>
            <option value="FASTING">{isRTL ? "صيام لتحليل طبي / مخبري" : "Fasting for medical/lab test"}</option>
            <option value="SIDE_EFFECTS">{isRTL ? "ظهور أعراض جانبية" : "Experiencing side effects"}</option>
            <option value="OUT_OF_MEDICATION">{isRTL ? "نفاد كمية الدواء" : "Prescription out of stock"}</option>
            <option value="DOCTOR_ADVISED">{isRTL ? "بتوجيه من الطبيب المعالج" : "Advised by physician to hold dose"}</option>
            <option value="OTHER">{isRTL ? "سبب آخر" : "Other reason"}</option>
          </Select>

          <div className="space-y-1.5">
            <label htmlFor={skipNoteId} className="block text-xs font-medium text-label-secondary">
              {isRTL ? "ملاحظة شخصية (اختياري)" : "Personal Note (Optional)"}
            </label>
            <textarea
              id={skipNoteId}
              value={skipNote}
              onChange={(e) => setSkipNote(e.target.value)}
              placeholder={isRTL ? "مثال: تم الاتفاق مع الطبيب في موعد اليوم" : "e.g. Discussed with doctor during visit"}
              rows={3}
              className="w-full rounded-lg border border-hairline hover:border-control/45 bg-surface-card p-3 text-[13px] text-label-primary placeholder:text-label-tertiary focus:border-accent-primary focus:ring-2 focus:ring-accent-primary/20 focus:outline-none transition-colors"
            />
          </div>

          <div className="flex flex-col-reverse sm:flex-row items-center justify-end gap-2 pt-3 border-t border-hairline">
            <Button variant="outline" size="sm" onClick={() => setSkipModalSlot(null)} className="w-full sm:w-auto">
              {t("common.cancel")}
            </Button>
            <Button
              variant="warning"
              size="sm"
              onClick={handleConfirmSkip}
              isLoading={actionLoading === skipModalSlot?.slotId}
              className="px-4 w-full sm:w-auto"
            >
              {isRTL ? "تأكيد التخطي" : "Confirm Skip"}
            </Button>
          </div>
        </div>
      </Modal>
    </DashboardLayout>
  );
}
