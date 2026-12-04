import {
  isScheduleDueOnDate,
  generateDailySlots,
  calculateAdherenceMetrics,
} from "../src/lib/dates/timezone";
import { Medication, MedicationSchedule, DoseLog } from "../src/types";

describe("Timezone & Schedule Slot Calculations", () => {
  const sampleMed: Medication = {
    id: "med_1",
    userId: "user_1",
    name: "Metformin",
    form: "TABLET",
    strength: "500mg",
    colorTag: "#0f766e",
    status: "ACTIVE",
    startDate: "2026-01-01",
    createdAt: "2026-01-01T00:00:00Z",
    updatedAt: "2026-01-01T00:00:00Z",
  };

  test("Daily schedule is due on any date within range", () => {
    const dailySchedule: MedicationSchedule = {
      id: "sched_1",
      userId: "user_1",
      medicationId: "med_1",
      frequencyType: "DAILY",
      doseTimes: ["08:00", "20:00"],
      dosageQuantity: "1 tablet",
      timeZone: "UTC",
      active: true,
      createdAt: "2026-01-01T00:00:00Z",
      updatedAt: "2026-01-01T00:00:00Z",
    };

    expect(isScheduleDueOnDate(dailySchedule, sampleMed, "2026-05-15")).toBe(true);
    expect(isScheduleDueOnDate(dailySchedule, sampleMed, "2025-12-31")).toBe(false); // Before start date
  });

  test("Interval schedule evaluates every X days", () => {
    const intervalSchedule: MedicationSchedule = {
      id: "sched_2",
      userId: "user_1",
      medicationId: "med_1",
      frequencyType: "INTERVAL_DAYS",
      intervalDays: 3,
      doseTimes: ["09:00"],
      dosageQuantity: "1 tablet",
      timeZone: "UTC",
      active: true,
      createdAt: "2026-01-01T00:00:00Z",
      updatedAt: "2026-01-01T00:00:00Z",
    };

    // Start date: 2026-01-01 (Day 0) -> due
    expect(isScheduleDueOnDate(intervalSchedule, sampleMed, "2026-01-01")).toBe(true);
    // 2026-01-02 (Day 1) -> not due
    expect(isScheduleDueOnDate(intervalSchedule, sampleMed, "2026-01-02")).toBe(false);
    // 2026-01-04 (Day 3) -> due
    expect(isScheduleDueOnDate(intervalSchedule, sampleMed, "2026-01-04")).toBe(true);
  });

  test("generateDailySlots produces sorted slots with matched status", () => {
    const schedule: MedicationSchedule = {
      id: "sched_1",
      userId: "user_1",
      medicationId: "med_1",
      frequencyType: "DAILY",
      doseTimes: ["20:00", "08:00"], // Deliberately unsorted
      dosageQuantity: "1 tablet",
      timeZone: "UTC",
      active: true,
      createdAt: "2026-01-01T00:00:00Z",
      updatedAt: "2026-01-01T00:00:00Z",
    };

    const doseLogs: DoseLog[] = [
      {
        id: "log_1",
        userId: "user_1",
        medicationId: "med_1",
        scheduleId: "sched_1",
        medicationName: "Metformin",
        scheduledTime: "08:00",
        scheduledDate: "2026-05-15",
        status: "TAKEN",
        loggedAt: "2026-05-15T08:05:00Z",
      },
    ];

    const slots = generateDailySlots([sampleMed], [schedule], "2026-05-15", doseLogs);
    expect(slots.length).toBe(2);
    // Chronological order
    expect(slots[0].scheduledTime).toBe("08:00");
    expect(slots[0].status).toBe("TAKEN");
    expect(slots[1].scheduledTime).toBe("20:00");
    expect(slots[1].status).toBeUndefined();
  });

  test("calculateAdherenceMetrics handles zero division and percentage math", () => {
    const emptyMetrics = calculateAdherenceMetrics(0, 0, 0);
    expect(emptyMetrics.adherencePercentage).toBe(100);

    const metrics = calculateAdherenceMetrics(4, 3, 1);
    // Denominator = 4 - 1 = 3; Taken = 3 -> 100%
    expect(metrics.adherencePercentage).toBe(100);
    expect(metrics.pendingCount).toBe(0);

    const halfMetrics = calculateAdherenceMetrics(4, 2, 0);
    expect(halfMetrics.adherencePercentage).toBe(50);
    expect(halfMetrics.pendingCount).toBe(2);
  });

  test("generateDailySlots scopes dose log status strictly by scheduleId when present", () => {
    const schedA: MedicationSchedule = {
      id: "sched_morning",
      userId: "user_1",
      medicationId: "med_1",
      frequencyType: "DAILY",
      doseTimes: ["08:00"],
      dosageQuantity: "1 tablet",
      timeZone: "UTC",
      active: true,
      createdAt: "2026-01-01T00:00:00Z",
      updatedAt: "2026-01-01T00:00:00Z",
    };
    const schedB: MedicationSchedule = {
      ...schedA,
      id: "sched_secondary",
    };
    const logs: DoseLog[] = [
      {
        id: "log_a",
        userId: "user_1",
        medicationId: "med_1",
        scheduleId: "sched_morning",
        medicationName: "Metformin",
        scheduledTime: "08:00",
        scheduledDate: "2026-05-15",
        status: "TAKEN",
        loggedAt: "2026-05-15T08:02:00Z",
      },
    ];

    const slots = generateDailySlots([sampleMed], [schedA, schedB], "2026-05-15", logs);
    expect(slots.length).toBe(2);
    expect(slots.find((s) => s.scheduleId === "sched_morning")?.status).toBe("TAKEN");
    expect(slots.find((s) => s.scheduleId === "sched_secondary")?.status).toBeUndefined();
  });
});
