/**
 * Grounded Clinical Health Chatbot Engine
 * Answers patient and caregiver questions strictly from verified medications,
 * schedules, dose logs, and confirmed laboratory results.
 * Never invents values, never diagnoses conditions, and always includes a clinical disclaimer.
 */

import type {
  DoseLog,
  LabResult,
  Medication,
  MedicationSchedule,
  ScheduledDoseSlot,
} from "../../types/index";
import {
  calculateAdherenceMetrics,
  generateDailySlots,
  getLocalDateString,
} from "../dates/timezone";

export type ChatCitationKind = "MEDICATION" | "DOSE" | "LAB_RESULT";

export interface ChatCitation {
  id: string;
  kind: ChatCitationKind;
  title: string;
  subtitle: string;
  status?: "NORMAL" | "WARNING" | "DANGER";
}

export interface ChatHistoryTurn {
  role: "user" | "assistant";
  content: string;
}

export interface HealthChatContext {
  medications: Medication[];
  schedules: MedicationSchedule[];
  doseLogs: DoseLog[];
  labResults: LabResult[];
  timeZone?: string;
}

export interface HealthChatResponse {
  reply: string;
  citations: ChatCitation[];
  suggestedFollowUps: string[];
  disclaimer: string;
  engine: "GROUNDED_TEMPLATE" | "EXTERNAL_LLM";
}

type ChatIntent =
  | "TODAY_DOSES"
  | "ADHERENCE"
  | "MEDICATIONS"
  | "LAB_RESULTS"
  | "OVERVIEW";

const BIOMARKER_NOTES: Record<string, { en: string; ar: string }> = {
  hba1c: {
    en: "HbA1c reflects average blood sugar over the past 2–3 months.",
    ar: "يعكس السكر التراكمي (HbA1c) متوسط السكر في الدم خلال آخر شهرين إلى ثلاثة أشهر.",
  },
  glucose: {
    en: "Blood glucose reflects circulating sugar at the time of collection.",
    ar: "يقيس الجلوكوز مستوى السكر في الدم وقت سحب العينة.",
  },
  ldl: {
    en: "LDL cholesterol is interpreted alongside overall cardiovascular risk.",
    ar: "يُفسَّر الكوليسترول الضار (LDL) ضمن التقييم الشامل لصحة القلب والأوعية.",
  },
  hdl: {
    en: "HDL cholesterol helps transport excess cholesterol away from tissues.",
    ar: "يساعد الكوليسترول الجيد (HDL) في إزالة الفائض من الكوليسترول.",
  },
  creatinine: {
    en: "Serum creatinine is used to monitor kidney filtration alongside eGFR.",
    ar: "يُستخدم الكرياتينين لمتابعة وظائف الكلى إلى جانب معدل الترشيح الكلوي.",
  },
  tsh: {
    en: "TSH reflects thyroid hormone regulation.",
    ar: "يعكس هرمون TSH توازن نشاط الغدة الدرقية.",
  },
};

function detectIntent(message: string, labResults: LabResult[]): ChatIntent {
  const q = message.toLowerCase();

  // Check if user mentions a specific lab biomarker
  const mentionsSpecificLab = labResults.some((r) =>
    q.includes(r.testName.toLowerCase())
  );

  if (
    mentionsSpecificLab ||
    /lab|result|biomarker|blood|test|hba1c|glucose|ldl|hdl|creatinine|tsh|تحليل|تحاليل|مخبر|فحص|دم|تراكمي|كوليسترول|سكر|نتائج/.test(
      q
    )
  ) {
    return "LAB_RESULTS";
  }

  if (
    /today|due|next|schedule|slot|tonight|morning|evening|اليوم|جرع|مجدول|موعد|القادم|صباح|مساء/.test(
      q
    )
  ) {
    return "TODAY_DOSES";
  }

  if (
    /adherence|missed|skip|history|rate|percent|compliance|التزام|فائت|متخط|سجل|نسبة|انتظام/.test(
      q
    )
  ) {
    return "ADHERENCE";
  }

  if (
    /med|drug|prescription|pill|tablet|dosage|strength|interaction|دواء|أدوي|ادوي|علاج|وصف|حبة|قرص|تركيز|تعارض/.test(
      q
    )
  ) {
    return "MEDICATIONS";
  }

  return "OVERVIEW";
}

function getDisclaimer(lang: "en" | "ar"): string {
  return lang === "ar"
    ? "تنبيه طبي: هذه المعلومات للتوضيح والمتابعة فقط ولا تغني عن استشارة الطبيب أو الصيدلي."
    : "Clinical notice: Educational support grounded in your saved records only — never a substitute for licensed medical advice.";
}

function getDefaultFollowUps(lang: "en" | "ar", intent: ChatIntent): string[] {
  if (lang === "ar") {
    switch (intent) {
      case "TODAY_DOSES":
        return [
          "ما هي نسبة التزامي بالأدوية؟",
          "لخّص أدويتي الحالية",
          "اشرح نتائج تحاليلي",
        ];
      case "ADHERENCE":
        return [
          "ما هي جرعاتي اليوم؟",
          "لخّص أدويتي الحالية",
          "هل توجد نتائج تحاليل غير طبيعية؟",
        ];
      case "MEDICATIONS":
        return [
          "ما هي جرعاتي اليوم؟",
          "ما هي نسبة التزامي بالأدوية؟",
          "اشرح نتائج تحاليلي",
        ];
      case "LAB_RESULTS":
        return [
          "ما هي جرعاتي اليوم؟",
          "لخّص أدويتي الحالية",
          "ما هي نسبة التزامي بالأدوية؟",
        ];
      default:
        return [
          "ما هي جرعاتي اليوم؟",
          "ما هي نسبة التزامي بالأدوية؟",
          "اشرح نتائج تحاليلي",
        ];
    }
  }

  switch (intent) {
    case "TODAY_DOSES":
      return [
        "How is my medication adherence?",
        "Summarize my active medications",
        "Explain my lab results",
      ];
    case "ADHERENCE":
      return [
        "What are my doses today?",
        "Summarize my active medications",
        "Are any of my lab results out of range?",
      ];
    case "MEDICATIONS":
      return [
        "What are my doses today?",
        "How is my medication adherence?",
        "Explain my lab results",
      ];
    case "LAB_RESULTS":
      return [
        "What are my doses today?",
        "Summarize my active medications",
        "How is my medication adherence?",
      ];
    default:
      return [
        "What are my doses today?",
        "How is my medication adherence?",
        "Explain my lab results",
      ];
  }
}

function formatSlotLine(slot: ScheduledDoseSlot, lang: "en" | "ar"): string {
  const statusMap = {
    TAKEN: lang === "ar" ? "تم تناولها" : "Taken",
    SKIPPED: lang === "ar" ? "تم تخطيها" : "Skipped",
    MISSED: lang === "ar" ? "فائتة" : "Missed",
    UNCONFIRMED: lang === "ar" ? "قيد الانتظار" : "Pending",
    PENDING: lang === "ar" ? "قيد الانتظار" : "Pending",
  };
  const statusLabel = slot.status ? statusMap[slot.status] : statusMap.PENDING;
  return `• ${slot.scheduledTime} — ${slot.medicationName} (${slot.strength}, ${slot.dosageQuantity}) [${statusLabel}]`;
}

function buildTodayDosesReply(
  ctx: HealthChatContext,
  lang: "en" | "ar"
): { reply: string; citations: ChatCitation[] } {
  const activeMeds = ctx.medications.filter((m) => m.status === "ACTIVE");
  const todayStr = getLocalDateString(new Date(), ctx.timeZone);
  const slots = generateDailySlots(
    activeMeds,
    ctx.schedules,
    todayStr,
    ctx.doseLogs
  );

  if (slots.length === 0) {
    return {
      reply:
        lang === "ar"
          ? `لا توجد جرعات مجدولة لليوم (${todayStr}) ضمن خطتك النشطة.`
          : `You have no scheduled medication doses for today (${todayStr}).`,
      citations: [],
    };
  }

  const taken = slots.filter((s) => s.status === "TAKEN");
  const pending = slots.filter((s) => !s.status || s.status === "UNCONFIRMED");
  const skippedOrMissed = slots.filter(
    (s) => s.status === "SKIPPED" || s.status === "MISSED"
  );

  const lines = slots.slice(0, 8).map((s) => formatSlotLine(s, lang));
  const header =
    lang === "ar"
      ? `جدول جرعات اليوم (${todayStr}): إجمالي ${slots.length} جرعات — تم تناول ${taken.length}، متبقي ${pending.length}${skippedOrMissed.length > 0 ? `، متخطى/فائت ${skippedOrMissed.length}` : ""}.`
      : `Today's schedule (${todayStr}): ${slots.length} total doses — ${taken.length} taken, ${pending.length} pending${skippedOrMissed.length > 0 ? `, ${skippedOrMissed.length} skipped/missed` : ""}.`;

  const citations: ChatCitation[] = slots.slice(0, 6).map((s) => ({
    id: s.slotId,
    kind: "DOSE",
    title: `${s.medicationName} • ${s.scheduledTime}`,
    subtitle: `${s.strength} (${s.dosageQuantity})`,
    status:
      s.status === "TAKEN"
        ? "NORMAL"
        : s.status === "MISSED" || s.status === "SKIPPED"
          ? "WARNING"
          : undefined,
  }));

  return {
    reply: `${header}\n\n${lines.join("\n")}`,
    citations,
  };
}

function buildAdherenceReply(
  ctx: HealthChatContext,
  lang: "en" | "ar"
): { reply: string; citations: ChatCitation[] } {
  const logs = ctx.doseLogs || [];
  if (logs.length === 0) {
    return {
      reply:
        lang === "ar"
          ? "لا توجد سجلات جرعات مسجلة حتى الآن لحساب معدل الالتزام."
          : "There are no recorded dose logs yet to compute your adherence rate.",
      citations: [],
    };
  }

  const taken = logs.filter((l) => l.status === "TAKEN").length;
  const skipped = logs.filter((l) => l.status === "SKIPPED").length;
  const missed = logs.filter((l) => l.status === "MISSED").length;
  const metrics = calculateAdherenceMetrics(logs.length, taken, skipped);

  const reply =
    lang === "ar"
      ? `ملخص الالتزام (بناءً على آخر ${logs.length} سجل جرعة):\n• نسبة الالتزام: ${metrics.adherencePercentage}%\n• جرعات تم تناولها: ${taken}\n• جرعات تم تخطيها: ${skipped}\n• جرعات فائتة: ${missed}`
      : `Adherence summary (based on your last ${logs.length} logged doses):\n• Adherence rate: ${metrics.adherencePercentage}%\n• Taken: ${taken}\n• Skipped: ${skipped}\n• Missed: ${missed}`;

  const citations: ChatCitation[] = [
    {
      id: "adherence_summary",
      kind: "DOSE",
      title:
        lang === "ar"
          ? `معدل الالتزام: ${metrics.adherencePercentage}%`
          : `Adherence Rate: ${metrics.adherencePercentage}%`,
      subtitle:
        lang === "ar"
          ? `${taken} مأخوذة / ${missed} فائتة / ${skipped} متخطاة`
          : `${taken} taken / ${missed} missed / ${skipped} skipped`,
      status:
        metrics.adherencePercentage >= 80
          ? "NORMAL"
          : metrics.adherencePercentage >= 60
            ? "WARNING"
            : "DANGER",
    },
  ];

  return { reply, citations };
}

function buildMedicationsReply(
  ctx: HealthChatContext,
  lang: "en" | "ar"
): { reply: string; citations: ChatCitation[] } {
  const activeMeds = ctx.medications.filter((m) => m.status === "ACTIVE");
  if (activeMeds.length === 0) {
    return {
      reply:
        lang === "ar"
          ? "لا توجد أدوية نشطة مسجلة في ملفك حالياً."
          : "You do not have any active medications recorded right now.",
      citations: [],
    };
  }

  const lines = activeMeds.slice(0, 8).map((m) => {
    const sched = ctx.schedules.find((s) => s.medicationId === m.id && s.active);
    const times = sched?.doseTimes?.length
      ? sched.doseTimes.join(", ")
      : lang === "ar"
        ? "عند الحاجة"
        : "As needed";
    const instr = m.instructions ? ` — ${m.instructions}` : "";
    return `• ${m.name} (${m.strength}, ${m.form}) • ${times}${instr}`;
  });

  const header =
    lang === "ar"
      ? `لديك ${activeMeds.length} أدوية نشطة في سجلك:`
      : `You have ${activeMeds.length} active medication${activeMeds.length === 1 ? "" : "s"} on file:`;

  const citations: ChatCitation[] = activeMeds.slice(0, 6).map((m) => ({
    id: m.id,
    kind: "MEDICATION",
    title: m.name,
    subtitle: `${m.strength} • ${m.form}`,
    status: "NORMAL",
  }));

  return {
    reply: `${header}\n\n${lines.join("\n")}`,
    citations,
  };
}

function buildLabResultsReply(
  ctx: HealthChatContext,
  message: string,
  lang: "en" | "ar"
): { reply: string; citations: ChatCitation[] } {
  const results = ctx.labResults || [];
  if (results.length === 0) {
    return {
      reply:
        lang === "ar"
          ? "لا توجد نتائج تحاليل مخبرية مؤكدة حتى الآن. يمكنك رفع تقرير مخبري من صفحة التقارير المخبرية."
          : "No verified laboratory results are saved yet. You can upload a report from the Lab Reports page.",
      citations: [],
    };
  }

  const q = message.toLowerCase();
  const matched = results.filter((r) => q.includes(r.testName.toLowerCase()));
  const prioritized =
    matched.length > 0
      ? matched
      : [...results].sort(
          (a, b) => Number(b.isOutOfRange) - Number(a.isOutOfRange)
        );

  const topResults = prioritized.slice(0, 6);
  const flaggedCount = results.filter((r) => r.isOutOfRange).length;

  const lines = topResults.map((r) => {
    const refRange =
      typeof r.referenceLow === "number" && typeof r.referenceHigh === "number"
        ? `${r.referenceLow}–${r.referenceHigh} ${r.unit}`
        : lang === "ar"
          ? "غير محدد"
          : "N/A";
    const flagText = r.isOutOfRange
      ? lang === "ar"
        ? "خارج المدى"
        : "Out of range"
      : lang === "ar"
        ? "ضمن المدى"
        : "In range";

    const lowerName = r.testName.toLowerCase();
    const noteEntry = Object.entries(BIOMARKER_NOTES).find(([k]) =>
      lowerName.includes(k)
    );
    const note = noteEntry ? ` — ${noteEntry[1][lang]}` : "";

    return `• ${r.testName}: ${r.numericValue} ${r.unit} (${lang === "ar" ? "المرجعي" : "Ref"}: ${refRange}) [${flagText}]${note}`;
  });

  const header =
    lang === "ar"
      ? `تم العثور على ${results.length} نتيجة تحليل مؤكدة (${flaggedCount} خارج المدى المرجعي):`
      : `Found ${results.length} verified lab result${results.length === 1 ? "" : "s"} (${flaggedCount} flagged out of range):`;

  const citations: ChatCitation[] = topResults.map((r) => ({
    id: r.id,
    kind: "LAB_RESULT",
    title: r.testName,
    subtitle: `${r.numericValue} ${r.unit} (${r.collectionDate})`,
    status: r.isOutOfRange ? "DANGER" : "NORMAL",
  }));

  return {
    reply: `${header}\n\n${lines.join("\n")}`,
    citations,
  };
}

export function buildGroundedChatResponse(
  message: string,
  ctx: HealthChatContext,
  lang: "en" | "ar" = "en"
): HealthChatResponse {
  const intent = detectIntent(message, ctx.labResults);

  let result: { reply: string; citations: ChatCitation[] };
  switch (intent) {
    case "TODAY_DOSES":
      result = buildTodayDosesReply(ctx, lang);
      break;
    case "ADHERENCE":
      result = buildAdherenceReply(ctx, lang);
      break;
    case "MEDICATIONS":
      result = buildMedicationsReply(ctx, lang);
      break;
    case "LAB_RESULTS":
      result = buildLabResultsReply(ctx, message, lang);
      break;
    default: {
      const activeCount = ctx.medications.filter(
        (m) => m.status === "ACTIVE"
      ).length;
      const todayStr = getLocalDateString(new Date(), ctx.timeZone);
      const todaySlots = generateDailySlots(
        ctx.medications.filter((m) => m.status === "ACTIVE"),
        ctx.schedules,
        todayStr,
        ctx.doseLogs
      );
      const takenToday = todaySlots.filter((s) => s.status === "TAKEN").length;
      const flaggedLabs = ctx.labResults.filter((r) => r.isOutOfRange).length;

      const reply =
        lang === "ar"
          ? `أهلاً بك! يمكنني مساعدتك في متابعة خطتك العلاجية وتحاليلك بناءً على سجلاتك المحفوظة:\n• الأدوية النشطة: ${activeCount}\n• جرعات اليوم: ${takenToday} من ${todaySlots.length} تم تناولها\n• نتائج التحاليل المؤكدة: ${ctx.labResults.length} (${flaggedLabs} خارج المدى)\n\nاسألني عن جرعات اليوم، تفاصيل أي دواء، نسبة التزامك، أو شرح نتائج تحاليلك.`
          : `Hello! I can help you review your medications, daily schedule, adherence, and verified lab results:\n• Active medications: ${activeCount}\n• Today's doses: ${takenToday} of ${todaySlots.length} taken\n• Verified lab results: ${ctx.labResults.length} (${flaggedLabs} out of range)\n\nAsk me about today's doses, your medications, adherence rate, or lab results.`;

      result = { reply, citations: [] };
      break;
    }
  }

  return {
    reply: result.reply,
    citations: result.citations,
    suggestedFollowUps: getDefaultFollowUps(lang, intent),
    disclaimer: getDisclaimer(lang),
    engine: "GROUNDED_TEMPLATE",
  };
}
