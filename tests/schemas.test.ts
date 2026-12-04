import {
  CreateMedicationSchema,
  LogDoseSchema,
  ConfirmLabResultsSchema,
  CreateCaregiverInvitationSchema,
} from "../src/lib/validation/schemas";

describe("Runtime Zod Validation Schemas", () => {
  test("Validates valid medication creation input", () => {
    const valid = {
      name: "Metformin",
      form: "TABLET",
      strength: "500 mg",
      instructions: "Take with food",
      colorTag: "#0f766e",
      startDate: "2026-01-01",
      schedule: {
        frequencyType: "DAILY",
        doseTimes: ["08:00", "20:00"],
        dosageQuantity: "1 tablet",
      },
    };

    const parsed = CreateMedicationSchema.safeParse(valid);
    expect(parsed.success).toBe(true);
  });

  test("Rejects medication creation with invalid date or empty name", () => {
    const invalid = {
      name: "",
      form: "TABLET",
      strength: "500 mg",
      startDate: "invalid-date",
    };

    const parsed = CreateMedicationSchema.safeParse(invalid);
    expect(parsed.success).toBe(false);
  });

  test("Validates dose logging schema with valid status and reason", () => {
    const valid = {
      medicationId: "med_1",
      scheduleId: "sched_1",
      medicationName: "Metformin",
      scheduledTime: "08:00",
      scheduledDate: "2026-10-14",
      status: "SKIPPED",
      skipReason: "FASTING",
    };

    const parsed = LogDoseSchema.safeParse(valid);
    expect(parsed.success).toBe(true);
  });

  test("Rejects caregiver invitation with invalid email", () => {
    const invalid = {
      caregiverEmail: "not-an-email",
      permissions: ["VIEW_SCHEDULE"],
    };

    const parsed = CreateCaregiverInvitationSchema.safeParse(invalid);
    expect(parsed.success).toBe(false);
  });
});
