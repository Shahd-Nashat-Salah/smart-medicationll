/**
 * Date & Timezone Utilities
 * Smart Medication Adherence Platform
 */

import type { MedicationSchedule, ScheduledDoseSlot, Medication, DoseLog } from "../../types/index.ts";

function parseISODate(dateStr: string): Date {
  const [year, month, day] = dateStr.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

/**
 * Returns today's date formatted as YYYY-MM-DD in the user's localized timezone
 */
export function getLocalDateString(date: Date = new Date(), timeZone?: string): string {
  try {
    const tz = timeZone || Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
    const formatter = new Intl.DateTimeFormat("en-CA", {
      timeZone: tz,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    });
    return formatter.format(date); // YYYY-MM-DD
  } catch {
    return date.toISOString().split("T")[0];
  }
}

/**
 * Determines whether a schedule is active on a specific target date
 */
export function isScheduleDueOnDate(
  schedule: MedicationSchedule,
  medication: Medication,
  targetDateStr: string // YYYY-MM-DD
): boolean {
  if (!schedule.active || medication.status !== 'ACTIVE') {
    return false;
  }

  // Check start and end boundaries
  if (medication.startDate > targetDateStr) {
    return false;
  }
  if (medication.endDate && medication.endDate < targetDateStr) {
    return false;
  }

  const targetDate = parseISODate(targetDateStr);
  const dayOfWeek = targetDate.getUTCDay(); // 0 = Sunday, 1 = Monday, ...

  switch (schedule.frequencyType) {
    case 'DAILY':
      return true;

    case 'SPECIFIC_DAYS':
      if (!schedule.daysOfWeek || schedule.daysOfWeek.length === 0) return false;
      return schedule.daysOfWeek.includes(dayOfWeek);

    case 'INTERVAL_DAYS': {
      if (!schedule.intervalDays || schedule.intervalDays <= 1) return true;
      const startDate = parseISODate(medication.startDate);
      const diffTime = targetDate.getTime() - startDate.getTime();
      const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
      return diffDays >= 0 && diffDays % schedule.intervalDays === 0;
    }

    case 'AS_NEEDED':
      return false; // PRN / As Needed doses are logged on demand, not scheduled

    default:
      return false;
  }
}

/**
 * Generates all scheduled dose slots for a given date across a list of active medications & schedules
 */
export function generateDailySlots(
  medications: Medication[],
  schedules: MedicationSchedule[],
  targetDateStr: string,
  doseLogs: DoseLog[] = []
): ScheduledDoseSlot[] {
  const slots: ScheduledDoseSlot[] = [];

  for (const med of medications) {
    const medSchedules = schedules.filter((s) => s.medicationId === med.id);
    for (const sched of medSchedules) {
      if (isScheduleDueOnDate(sched, med, targetDateStr)) {
        for (const timeStr of sched.doseTimes) {
          const slotId = `${med.id}_${sched.id}_${targetDateStr}_${timeStr.replace(":", "")}`;
          
          // Match against existing dose logs (scoped by scheduleId when present)
          const matchingLog = doseLogs.find(
            (log) =>
              log.medicationId === med.id &&
              (!log.scheduleId || log.scheduleId === sched.id) &&
              log.scheduledDate === targetDateStr &&
              (log.scheduledTime.includes(timeStr) || log.scheduledTime === timeStr)
          );

          slots.push({
            slotId,
            medicationId: med.id,
            scheduleId: sched.id,
            medicationName: med.name,
            form: med.form,
            strength: med.strength,
            colorTag: med.colorTag || "#0f766e",
            dosageQuantity: sched.dosageQuantity || "1 dose",
            instructions: med.instructions,
            scheduledTime: timeStr,
            scheduledDateTime: `${targetDateStr}T${timeStr}:00`,
            status: matchingLog?.status,
            doseLogId: matchingLog?.id,
            actualTakenAt: matchingLog?.actualTakenAt,
          });
        }
      }
    }
  }

  // Sort chronologically by dose time
  return slots.sort((a, b) => a.scheduledTime.localeCompare(b.scheduledTime));
}

/**
 * Computes adherence statistics over a set of scheduled slots and dose logs
 */
export function calculateAdherenceMetrics(
  totalScheduled: number,
  takenCount: number,
  skippedCount: number
): {
  adherencePercentage: number;
  totalScheduled: number;
  takenCount: number;
  skippedCount: number;
  pendingCount: number;
} {
  const pendingCount = Math.max(0, totalScheduled - (takenCount + skippedCount));
  
  if (totalScheduled === 0) {
    return {
      adherencePercentage: 100,
      totalScheduled: 0,
      takenCount: 0,
      skippedCount: 0,
      pendingCount: 0,
    };
  }

  // Adherence Rate = Taken / (Total Scheduled - Skipped Excused)
  const denominator = Math.max(1, totalScheduled - skippedCount);
  const percentage = Math.min(100, Math.round((takenCount / denominator) * 100));

  return {
    adherencePercentage: percentage,
    totalScheduled,
    takenCount,
    skippedCount,
    pendingCount,
  };
}
