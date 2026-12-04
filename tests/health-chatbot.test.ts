import { buildGroundedChatResponse, type HealthChatContext } from "../src/lib/ai/health-chatbot";
import { HealthChatQuerySchema } from "../src/lib/validation/schemas";
import { getLocalDateString } from "../src/lib/dates/timezone";

const todayStr = getLocalDateString(new Date(), "UTC");

const sampleContext: HealthChatContext = {
  timeZone: "UTC",
  medications: [
    {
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
    },
  ],
  schedules: [
    {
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
    },
  ],
  doseLogs: [
    {
      id: "log_1",
      userId: "user_1",
      medicationId: "med_1",
      scheduleId: "sched_1",
      medicationName: "Metformin",
      scheduledTime: "08:00",
      scheduledDate: todayStr,
      status: "TAKEN",
      loggedAt: `${todayStr}T08:05:00Z`,
    },
    {
      id: "log_2",
      userId: "user_1",
      medicationId: "med_1",
      scheduleId: "sched_1",
      medicationName: "Metformin",
      scheduledTime: "20:00",
      scheduledDate: "2026-01-02",
      status: "MISSED",
      loggedAt: "2026-01-02T21:00:00Z",
    },
  ],
  labResults: [
    {
      id: "lab_1",
      userId: "user_1",
      reportId: "rep_1",
      testName: "Hemoglobin A1c",
      numericValue: 6.8,
      unit: "%",
      referenceLow: 4.0,
      referenceHigh: 5.6,
      isOutOfRange: true,
      collectionDate: "2026-10-14",
      verifiedAt: "2026-10-14T11:00:00Z",
    },
  ],
};

describe("Health Chatbot Grounded Engine", () => {
  test("answers today's doses in English with citations", () => {
    const res = buildGroundedChatResponse("What are my doses today?", sampleContext, "en");
    expect(res.engine).toBe("GROUNDED_TEMPLATE");
    expect(res.reply).toContain("Metformin");
    expect(res.reply).toContain("08:00");
    expect(res.citations.length).toBeGreaterThan(0);
    expect(res.disclaimer).toContain("Educational");
  });

  test("answers adherence question in Arabic", () => {
    const res = buildGroundedChatResponse("ما هي نسبة التزامي بالأدوية؟", sampleContext, "ar");
    expect(res.reply).toContain("50%");
    expect(res.citations[0]?.kind).toBe("DOSE");
    expect(res.disclaimer).toContain("تنبيه طبي");
  });

  test("answers lab results question and flags out-of-range biomarkers", () => {
    const res = buildGroundedChatResponse("Explain my lab results", sampleContext, "en");
    expect(res.reply).toContain("Hemoglobin A1c");
    expect(res.reply).toContain("6.8 %");
    expect(res.citations[0]?.status).toBe("DANGER");
  });

  test("answers active medications question in Arabic", () => {
    const res = buildGroundedChatResponse("لخص أدويتي الحالية", sampleContext, "ar");
    expect(res.reply).toContain("Metformin");
    expect(res.citations[0]?.kind).toBe("MEDICATION");
  });

  test("validates HealthChatQuerySchema", () => {
    const valid = HealthChatQuerySchema.safeParse({
      message: "What are my doses today?",
      lang: "en",
      history: [{ role: "user", content: "hi" }],
    });
    expect(valid.success).toBe(true);

    const empty = HealthChatQuerySchema.safeParse({
      message: "   ",
      lang: "ar",
    });
    expect(empty.success).toBe(false);
  });
});
