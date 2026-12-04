/**
 * Grounded AI Report Assistant
 * Generates strict citation-grounded educational explanations from verified lab results (FR-10, Section 7.7).
 * Never invents values, never claims treatment causation, and enforces clinical consultation disclaimers.
 */

import type { LabReport, LabResult } from "../../types/index";

export interface ReportAssistantCitation {
  resultId: string;
  reportId: string;
  testName: string;
  valueLabel: string;
  referenceLabel: string;
  statusLabel: string;
  collectionDate: string;
  reportFileName?: string;
}

export interface ReportAssistantResponse {
  summary: string;
  highlights: Array<{
    testName: string;
    explanation: string;
    doctorQuestion: string;
    isOutOfRange: boolean;
    citation: ReportAssistantCitation;
  }>;
  missingContextWarnings: string[];
  disclaimer: string;
  citations: ReportAssistantCitation[];
  engine: "GROUNDED_TEMPLATE" | "EXTERNAL_LLM";
}

const BIOMARKER_EDUCATION: Record<
  string,
  { en: string; ar: string; questionEn: string; questionAr: string }
> = {
  hba1c: {
    en: "HbA1c reflects average blood sugar over the past 2 to 3 months. Physicians compare it against individualized glycemic targets rather than single meal readings.",
    ar: "يعكس تحليل السكر التراكمي (HbA1c) متوسط مستوى السكر في الدم خلال آخر شهرين إلى ثلاثة أشهر، ويُقيّمه الطبيب بناءً على الهدف العلاجي الخاص بك.",
    questionEn: "How does this HbA1c reading compare with my target glycemic range?",
    questionAr: "كيف تقارن قراءة السكر التراكمي هذه بالهدف العلاجي المناسب لحالتي؟",
  },
  glucose: {
    en: "Fasting blood glucose measures circulating blood sugar at the time of collection; fasting duration, illness, and meal timing can influence a single reading.",
    ar: "يقيس جلوكوز الصائم مستوى السكر وقت السحب، وقد يتأثر بعدد ساعات الصيام أو الحالة الصحية المؤقتة.",
    questionEn: "Was this glucose value consistent with fasting instructions and my current schedule?",
    questionAr: "هل تتوافق قراءة السكر هذه مع ساعات الصيام والجرعات الحالية؟",
  },
  ldl: {
    en: "LDL cholesterol transports cholesterol particles in blood; clinicians interpret LDL alongside total cardiovascular risk, age, and diet/medication context.",
    ar: "ينقل الكوليسترول الضار (LDL) الدهون في الدم، ويُفسّر ضمن تقييم الطبيب الشامل لصحة القلب والأوعية الدموية.",
    questionEn: "Does my LDL level warrant any routine lifestyle or lipid monitoring follow-up?",
    questionAr: "هل تستدعي نتيجة LDL أي متابعة روتينية أو تعديل في الخطة الصحية مع الطبيب؟",
  },
  hdl: {
    en: "HDL cholesterol assists in transporting excess cholesterol away from tissues.",
    ar: "يساعد الكوليسترول الجيد (HDL) في إزالة الفائض من الكوليسترول من أنسجة الجسم.",
    questionEn: "How does my HDL fit within my overall lipid panel?",
    questionAr: "كيف يندرج مستوى HDL ضمن التقييم العام لتحليل الدهون؟",
  },
  creatinine: {
    en: "Serum creatinine is a routine marker used alongside eGFR, hydration status, and age to monitor kidney filtration function.",
    ar: "الكرياتينين مؤشر روتيني يُستخدم مع معدل الترشيح الكلوي (eGFR) وحالة السوائل لمتابعة وظائف الكلى.",
    questionEn: "Do any of my current prescriptions require routine kidney-function checks alongside this creatinine level?",
    questionAr: "هل تتطلب أدويتي الحالية متابعة دورية لوظائف الكلى مع هذا المستوى للكرياتينين؟",
  },
  tsh: {
    en: "TSH (Thyroid-Stimulating Hormone) reflects pituitary signaling to the thyroid gland.",
    ar: "هرمون TSH ينظم نشاط الغدة الدرقية ويعكس توازنها.",
    questionEn: "Does my TSH stay steady at the time of day I take my thyroid regimen?",
    questionAr: "هل مستوى TSH مستقر مع التوقيت المعتاد لتناول دواء الغدة الدرقية؟",
  },
};

function findEducation(testName: string) {
  const lower = testName.toLowerCase();
  for (const [key, value] of Object.entries(BIOMARKER_EDUCATION)) {
    if (lower.includes(key)) return value;
  }
  return {
    en: "This verified laboratory measurement should be reviewed together with its laboratory reference interval, symptom context, and previous baseline tests.",
    ar: "ينبغي مراجعة هذا التحليل الموثّق مع المدى المرجعي للمختبر والأعراض والنتائج السابقة.",
    questionEn: `Can you explain what my ${testName} result means in context of my overall health history?`,
    questionAr: `هل يمكنكم توضيح دلالة نتيجة ${testName} في سياق ملفي الصحي؟`,
  };
}

export function buildGroundedReportExplanation(
  report: LabReport | null,
  results: LabResult[],
  question?: string,
  lang: "en" | "ar" = "en"
): ReportAssistantResponse {
  if (!results || results.length === 0) {
    return {
      summary:
        lang === "ar"
          ? "لا توجد نتائج تحاليل مؤكدة حتى الآن. يرجى التحقق من القيم المستخرجة وحفظها أولاً."
          : "No verified biomarker results are available for this report yet. Confirm extracted measurements before requesting an explanation.",
      highlights: [],
      missingContextWarnings: [
        lang === "ar" ? "لا توجد سجلات رقمية مؤكدة مرتبطة بهذا التقرير." : "No verified numeric records found.",
      ],
      disclaimer:
        lang === "ar"
          ? "توضيح تعليمي فقط ولا يُعد تشخيصاً طبياً. راجع طبيبك لتفسير النتائج."
          : "Educational summary only — not medical diagnosis or treatment advice. Discuss every laboratory report with your licensed clinician.",
      citations: [],
      engine: "GROUNDED_TEMPLATE",
    };
  }

  const flagged = results.filter((r) => r.isOutOfRange);
  const missingRanges = results.filter(
    (r) => typeof r.referenceLow !== "number" && typeof r.referenceHigh !== "number"
  );

  // If the user asked a focused question, rank matching biomarkers first
  const qLower = (question || "").toLowerCase().trim();
  const focused = qLower
    ? results.filter((r) => {
        const nameLower = r.testName.toLowerCase();
        if (qLower.includes(nameLower)) return true;
        if ((qLower.includes("abnormal") || qLower.includes("high") || qLower.includes("flag") || qLower.includes("مرتفع")) && r.isOutOfRange) {
          return true;
        }
        return false;
      })
    : [];

  const targetResults = focused.length > 0 ? focused : results;

  const citations: ReportAssistantCitation[] = results.map((r) => ({
    resultId: r.id,
    reportId: r.reportId,
    testName: r.testName,
    valueLabel: `${r.numericValue} ${r.unit}`,
    referenceLabel:
      typeof r.referenceLow === "number" || typeof r.referenceHigh === "number"
        ? `${r.referenceLow ?? "—"} to ${r.referenceHigh ?? "—"} ${r.unit}`
        : lang === "ar"
        ? "المدى المرجعي غير متوفر"
        : "Reference range unavailable",
    statusLabel: r.isOutOfRange
      ? lang === "ar"
        ? "خارج المدى المرجعي"
        : "Out of reference range"
      : lang === "ar"
      ? "ضمن المدى المرجعي"
      : "Within reference range",
    collectionDate: r.collectionDate,
    reportFileName: r.reportFileName || report?.fileName,
  }));

  const highlights = targetResults.map((r) => {
    const edu = findEducation(r.testName);
    const citation = citations.find((c) => c.resultId === r.id)!;
    const refText =
      typeof r.referenceLow === "number" || typeof r.referenceHigh === "number"
        ? `${r.referenceLow ?? "—"}–${r.referenceHigh ?? "—"} ${r.unit}`
        : lang === "ar"
        ? "غير محددة في التقرير"
        : "not specified in report";

    const observation =
      lang === "ar"
        ? `القيمة المسجلة: ${r.numericValue} ${r.unit} (المدى المرجعي: ${refText}) بتاريخ ${r.collectionDate}. ${
            r.isOutOfRange ? "معلّمة كقيمة خارج المدى المرجعي." : "تقع ضمن المدى المرجعي."
          } ${edu.ar}`
        : `Recorded measurement: ${r.numericValue} ${r.unit} (Ref: ${refText}) collected on ${r.collectionDate}. ${
            r.isOutOfRange ? "Flagged outside the listed reference range." : "Within the listed reference range."
          } ${edu.en}`;

    return {
      testName: r.testName,
      explanation: observation,
      doctorQuestion: lang === "ar" ? edu.questionAr : edu.questionEn,
      isOutOfRange: r.isOutOfRange,
      citation,
    };
  });

  const summary =
    lang === "ar"
      ? `تم تحليل ${results.length} نتائج مؤكدة${report?.labFacility ? ` من ${report.labFacility}` : ""}: ${flagged.length} نتيجة خارج المدى المرجعي و${
          results.length - flagged.length
        } ضمن المدى.${question ? ` استناداً إلى سؤالك ("${question}"):` : ""}`
      : `Grounded summary across ${results.length} verified measurements${
          report?.labFacility ? ` (${report.labFacility})` : ""
        }: ${flagged.length} flagged outside reference bounds and ${
          results.length - flagged.length
        } within reference bounds.${question ? ` Focused on your question: "${question}".` : ""}`;

  const missingContextWarnings: string[] = [];
  if (missingRanges.length > 0) {
    missingContextWarnings.push(
      lang === "ar"
        ? `المدى المرجعي غير مكتمل لـ: ${missingRanges.map((m) => m.testName).join("، ")}.`
        : `Reference interval missing for: ${missingRanges.map((m) => m.testName).join(", ")}. Interpretation depends on the originating laboratory standard.`
    );
  }
  if (flagged.length > 0) {
    missingContextWarnings.push(
      lang === "ar"
        ? "لا يمكن استنتاج سبب التغير المخبرِي أو تعديل الدواء آلياً؛ شارك هذه القيم مع طبيبك."
        : "Automated summaries cannot infer clinical causation or recommend medication changes; review flagged results directly with your clinician."
    );
  }

  return {
    summary,
    highlights,
    missingContextWarnings,
    disclaimer:
      lang === "ar"
        ? "مساعد الذكاء الاصطناعي للأغراض التثقيفية فقط ويلتزم حرفياً بقيم التقرير المؤكدة دون تشخيص أو وصف علاج."
        : "Grounded AI Assistant — Educational only. Every value is cited from your verified report. This assistant never diagnoses conditions or alters prescriptions.",
    citations,
    engine: "GROUNDED_TEMPLATE",
  };
}
