"use client";

import React, { useState, useEffect } from "react";
import { ScheduledDoseSlot } from "@/types";
import { Button } from "@/components/ui/button";
import { Bell, CheckCircle2, Clock, X, RotateCcw } from "lucide-react";
import { useLanguage } from "@/lib/i18n/language-context";
import { useAuth } from "@/lib/firebase/auth-context";
import { translateMedicationName, translateInstruction } from "@/lib/i18n/translations";

interface ActiveReminderAlertProps {
  slots: ScheduledDoseSlot[];
  onTakeDose: (slot: ScheduledDoseSlot) => void;
}

function getCurrentTimeInZone(timeZone?: string): string {
  try {
    const now = new Date();
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: timeZone || Intl.DateTimeFormat().resolvedOptions().timeZone,
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).formatToParts(now);
    const hour = parts.find((p) => p.type === "hour")?.value || "00";
    const minute = parts.find((p) => p.type === "minute")?.value || "00";
    return `${hour === "24" ? "00" : hour}:${minute}`;
  } catch {
    const now = new Date();
    return `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
  }
}

export function ActiveReminderAlert({ slots, onTakeDose }: ActiveReminderAlertProps) {
  const { t, language, isRTL } = useLanguage();
  const { profile } = useAuth();
  const [dismissedSlotIds, setDismissedSlotIds] = useState<string[]>([]);
  const [snoozedUntil, setSnoozedUntil] = useState<Record<string, number>>({});
  const [currentTimeStr, setCurrentTimeStr] = useState<string>("");
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    const updateClock = () => {
      setCurrentTimeStr(getCurrentTimeInZone(profile?.timeZone));
      setNowMs(Date.now());
    };
    updateClock();
    const interval = window.setInterval(updateClock, 30000);
    return () => window.clearInterval(interval);
  }, [profile?.timeZone]);

  const duePendingSlots = slots.filter((slot) => {
    if (slot.status === "TAKEN" || slot.status === "SKIPPED") return false;
    return currentTimeStr ? slot.scheduledTime <= currentTimeStr : false;
  });

  const activeDueSlots = duePendingSlots.filter((slot) => {
    if (dismissedSlotIds.includes(slot.slotId)) return false;
    const snoozeExpiry = snoozedUntil[slot.slotId];
    if (snoozeExpiry && nowMs < snoozeExpiry) return false;
    return true;
  });

  if (duePendingSlots.length === 0) return null;

  // Recoverable restore chip if user dismissed/snoozed reminders
  if (activeDueSlots.length === 0) {
    return (
      <div className="flex items-center justify-between gap-3 rounded-lg border border-hairline bg-surface-card px-4 py-2.5 text-xs sm:text-sm text-label-secondary shadow-subtle">
        <span className="flex items-center gap-2">
          <Bell className="w-4 h-4 text-accent-primary flex-shrink-0" aria-hidden="true" />
          <span>
            {isRTL
              ? `${duePendingSlots.length} تذكير جرعة مخفي مؤقتاً`
              : `${duePendingSlots.length} due dose reminder(s) muted or snoozed`}
          </span>
        </span>
        <button
          type="button"
          onClick={() => {
            setDismissedSlotIds([]);
            setSnoozedUntil({});
          }}
          className="inline-flex items-center gap-1.5 font-medium text-label-primary hover:underline h-7 px-2"
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{isRTL ? "إعادة الإظهار" : "Show"}</span>
        </button>
      </div>
    );
  }

  const currentSlot = activeDueSlots[0];
  const localizedMedName = translateMedicationName(currentSlot.medicationName, language);
  const localizedInstruction = translateInstruction(currentSlot.instructions, language);

  return (
    <div
      role="region"
      aria-label={t("reminders.activeAlertTitle")}
      className="p-3.5 sm:px-5 sm:py-4 rounded-xl bg-[#0f172a] dark:bg-surface-card dark:border dark:border-control/40 text-white dark:text-label-primary shadow-elevated flex flex-col md:flex-row md:items-center justify-between gap-3.5 border border-[#0f172a] anim-banner-enter"
    >
      <div className="flex items-start sm:items-center gap-3 min-w-0">
        <div
          className="w-8 h-8 rounded-lg bg-white/10 dark:bg-surface-elevated text-white dark:text-label-primary flex items-center justify-center flex-shrink-0"
          aria-hidden="true"
        >
          <Bell className="w-4 h-4" />
        </div>
        <div className="min-w-0">
          <div className="flex items-center flex-wrap gap-2">
            <span className="text-[11px] font-medium uppercase tracking-wider text-slate-300 dark:text-label-tertiary">
              {t("reminders.activeAlertTitle")}
            </span>
            {activeDueSlots.length > 1 && (
              <span className="px-1.5 py-0.5 rounded bg-white/15 dark:bg-surface-elevated text-[11px] font-medium tabular-numbers">
                1 / {activeDueSlots.length}
              </span>
            )}
          </div>
          <p className="text-sm font-semibold mt-0.5 break-words">
            {isRTL ? "حان موعد " : "Time for "}
            {localizedMedName}{" "}
            <bdi dir="ltr" className="font-medium text-slate-200 dark:text-label-secondary">
              ({currentSlot.strength})
            </bdi>{" "}
            &bull; {t("reminders.dueForTime")}{" "}
            <bdi dir="ltr" className="font-mono text-xs tabular-numbers">
              {currentSlot.scheduledTime}
            </bdi>
          </p>
          {localizedInstruction && (
            <p className="text-xs text-slate-300 dark:text-label-secondary mt-0.5 truncate">
              {localizedInstruction}
            </p>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 self-stretch md:self-center flex-shrink-0">
        <Button
          variant="secondary"
          size="sm"
          onClick={() => onTakeDose(currentSlot)}
          className="bg-white dark:bg-accent-primary text-slate-900 dark:text-accent-on-primary hover:bg-slate-100 border-transparent font-medium gap-1.5 shadow-subtle flex-1 sm:flex-initial"
        >
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 dark:text-accent-on-primary" aria-hidden="true" />
          <span>{t("reminders.markTakenQuick")}</span>
        </Button>

        <Button
          variant="ghost"
          size="sm"
          onClick={() =>
            setSnoozedUntil((prev) => ({
              ...prev,
              [currentSlot.slotId]: Date.now() + 15 * 60 * 1000,
            }))
          }
          className="text-slate-200 hover:bg-white/10 hover:text-white dark:text-label-secondary dark:hover:bg-surface-elevated gap-1"
        >
          <Clock className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{t("common.snooze15")}</span>
        </Button>

        <button
          type="button"
          onClick={() => setDismissedSlotIds((prev) => [...prev, currentSlot.slotId])}
          className="text-slate-300 hover:text-white rounded-md hover:bg-white/10 dark:text-label-secondary dark:hover:bg-surface-elevated dark:hover:text-label-primary transition-colors h-8 w-8 flex items-center justify-center"
          aria-label={t("common.dismiss")}
          title={t("common.dismiss")}
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
