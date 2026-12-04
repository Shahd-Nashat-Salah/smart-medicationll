/**
 * Schedule Calculator & Expander
 * Smart Medication Adherence Platform
 */

import { Medication, MedicationSchedule, ScheduledDoseSlot, DoseLog } from "@/types";
import { isScheduleDueOnDate, generateDailySlots } from "@/lib/dates/timezone";

export function getUpcomingDoseSlots(
  medications: Medication[],
  schedules: MedicationSchedule[],
  currentDateStr: string,
  currentTimeStr: string,
  doseLogs: DoseLog[] = []
): ScheduledDoseSlot[] {
  const todaySlots = generateDailySlots(medications, schedules, currentDateStr, doseLogs);

  // Filter slots where scheduled time is equal or future, or not yet taken
  return todaySlots.filter((slot) => {
    // If not taken or skipped, it's pending today
    return slot.status !== "TAKEN";
  });
}

export function getCompletedDoseSlots(
  medications: Medication[],
  schedules: MedicationSchedule[],
  currentDateStr: string,
  doseLogs: DoseLog[] = []
): ScheduledDoseSlot[] {
  const todaySlots = generateDailySlots(medications, schedules, currentDateStr, doseLogs);
  return todaySlots.filter((slot) => slot.status === "TAKEN" || slot.status === "SKIPPED");
}
