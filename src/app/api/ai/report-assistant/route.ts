/**
 * Next.js API Route: Grounded AI Report Assistant (FR-10, Section 7.7)
 * Verifies auth, checks caregiver/patient authorization, grounds against authoritative
 * Firestore records when present, and validates external LLM responses via validateAssistantOutput.
 */

import { NextRequest, NextResponse } from "next/server";
import { buildGroundedReportExplanation } from "@/lib/ai/report-assistant";
import { validateAssistantOutput } from "@/lib/ai/report-validator";
import {
  enforceRateLimit,
  requireAuthenticatedUser,
  verifyPatientDataAccess,
} from "@/lib/api/auth-guard";
import { adminDb } from "@/lib/firebase/admin";
import { ReportAssistantQuerySchema } from "@/lib/validation/schemas";
import type { LabReport, LabResult } from "@/types";

export async function POST(req: NextRequest) {
  const auth = await requireAuthenticatedUser(req);
  if (!auth.ok) return auth.response;

  const rateLimited = enforceRateLimit(`report_assistant:${auth.context.uid}`, 15, 60_000);
  if (rateLimited) return rateLimited;

  try {
    const body = await req.json();
    const parsedQuery = ReportAssistantQuerySchema.safeParse({
      question: body?.question,
      lang: body?.lang === "ar" ? "ar" : "en",
    });

    if (!parsedQuery.success) {
      return NextResponse.json(
        { error: parsedQuery.error.issues[0]?.message || "Invalid query parameters." },
        { status: 400 }
      );
    }

    let report: LabReport | null = body?.report || null;
    let results: LabResult[] = Array.isArray(body?.results) ? body.results : [];
    const requestedPatientId =
      typeof body?.patientUserId === "string" && body.patientUserId.trim()
        ? body.patientUserId.trim()
        : report?.userId || auth.context.uid;
    const requestedReportId =
      typeof body?.reportId === "string" && body.reportId.trim()
        ? body.reportId.trim()
        : report?.id;

    // Cross-tenant & caregiver consent check
    if (!auth.context.isDemo && requestedPatientId !== auth.context.uid) {
      const allowed = await verifyPatientDataAccess(
        auth.context.uid,
        requestedPatientId,
        "VIEW_LAB_RESULTS"
      );
      if (!allowed) {
        return NextResponse.json(
          { error: "Access denied for requested patient laboratory records." },
          { status: 403 }
        );
      }
    }

    // Load authoritative verified records from Firestore when non-demo reportId is queried
    if (!auth.context.isDemo && requestedReportId && !requestedPatientId.startsWith("demo_")) {
      try {
        const repSnap = await adminDb
          .collection("users")
          .doc(requestedPatientId)
          .collection("labReports")
          .doc(requestedReportId)
          .get();
        if (repSnap.exists) {
          report = { id: repSnap.id, ...(repSnap.data() as Omit<LabReport, "id">) };
        }
        const resSnap = await adminDb
          .collection("users")
          .doc(requestedPatientId)
          .collection("labResults")
          .where("reportId", "==", requestedReportId)
          .get();
        if (!resSnap.empty) {
          results = resSnap.docs.map((d: { id: string; data: () => unknown }) => ({
            id: d.id,
            ...(d.data() as Omit<LabResult, "id">),
          }));
        }
      } catch {
        // Proceed with validated caller payload if report isn't persisted yet (pre-save review)
      }
    }

    const { question, lang } = parsedQuery.data;

    // Grounded base synthesis (guaranteed zero hallucinated values + full citations)
    const grounded = buildGroundedReportExplanation(report, results, question, lang);

    // Optional external LLM enrichment if GEMINI_API_KEY is configured in environment
    const geminiKey = process.env.GEMINI_API_KEY;
    if (geminiKey && results.length > 0 && question) {
      try {
        const prompt = [
          "You are a cautious clinical education assistant. Explain ONLY the verified lab measurements provided below.",
          "Rules: Do NOT invent any measurement, unit, date, or range not explicitly present below. Do NOT claim a medication caused a lab value. Include a non-diagnostic physician-review reminder.",
          `Language: ${lang === "ar" ? "Arabic" : "English"}.`,
          `User question: ${question}`,
          `Verified Results JSON: ${JSON.stringify(grounded.citations)}`,
        ].join("\n\n");

        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 8000);
        const llmRes = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
            geminiKey
          )}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              contents: [{ role: "user", parts: [{ text: prompt }] }],
              generationConfig: { temperature: 0.2, maxOutputTokens: 450 },
            }),
            signal: controller.signal,
          }
        );
        clearTimeout(timer);

        if (llmRes.ok) {
          const llmJson = await llmRes.json();
          const candidateText = llmJson?.candidates?.[0]?.content?.parts?.[0]?.text;
          if (typeof candidateText === "string") {
            const validation = validateAssistantOutput(candidateText, results);
            if (validation.valid) {
              return NextResponse.json({
                ...grounded,
                summary: candidateText.trim(),
                engine: "EXTERNAL_LLM",
              });
            }
            console.warn(
              "[api/ai/report-assistant] Rejected ungrounded external LLM output:",
              validation.reason
            );
          }
        }
      } catch {
        // Fallback seamlessly to deterministic grounded synthesis
      }
    }

    return NextResponse.json(grounded);
  } catch (err) {
    console.error("[api/ai/report-assistant] Error:", err);
    return NextResponse.json(
      { error: "Unable to generate report explanation." },
      { status: 500 }
    );
  }
}
