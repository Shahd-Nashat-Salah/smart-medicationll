/**
 * Next.js API Route: Grounded Clinical Health Chatbot
 * Verifies authentication, enforces caregiver consent scopes, loads authoritative
 * Firestore records when available, and optionally enriches with Gemini LLM
 * while falling back seamlessly to deterministic grounded synthesis.
 */

import { NextRequest, NextResponse } from "next/server";
import {
  buildGroundedChatResponse,
  type HealthChatContext,
} from "@/lib/ai/health-chatbot";
import {
  enforceRateLimit,
  requireAuthenticatedUser,
  verifyPatientDataAccess,
} from "@/lib/api/auth-guard";
import { adminDb } from "@/lib/firebase/admin";
import { HealthChatQuerySchema } from "@/lib/validation/schemas";
import type {
  DoseLog,
  LabResult,
  Medication,
  MedicationSchedule,
} from "@/types";

export async function POST(req: NextRequest) {
  const auth = await requireAuthenticatedUser(req);
  if (!auth.ok) return auth.response;

  const rateLimited = enforceRateLimit(
    `health_chat:${auth.context.uid}`,
    25,
    60_000
  );
  if (rateLimited) return rateLimited;

  try {
    const body = await req.json();
    const parsed = HealthChatQuerySchema.safeParse({
      message: body?.message,
      lang: body?.lang === "ar" ? "ar" : "en",
      history: Array.isArray(body?.history) ? body.history.slice(-12) : [],
    });

    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message || "Invalid chat query parameters.",
        },
        { status: 400 }
      );
    }

    const requestedPatientId =
      typeof body?.patientUserId === "string" && body.patientUserId.trim()
        ? body.patientUserId.trim()
        : auth.context.uid;

    const isCrossTenant =
      !auth.context.isDemo && requestedPatientId !== auth.context.uid;

    let canSchedule = true;
    let canLogs = true;
    let canLabs = true;

    if (isCrossTenant) {
      const [s, l, r] = await Promise.all([
        verifyPatientDataAccess(
          auth.context.uid,
          requestedPatientId,
          "VIEW_SCHEDULE"
        ),
        verifyPatientDataAccess(
          auth.context.uid,
          requestedPatientId,
          "VIEW_DOSE_LOGS"
        ),
        verifyPatientDataAccess(
          auth.context.uid,
          requestedPatientId,
          "VIEW_LAB_RESULTS"
        ),
      ]);
      canSchedule = s;
      canLogs = l;
      canLabs = r;

      if (!canSchedule && !canLogs && !canLabs) {
        return NextResponse.json(
          { error: "Access denied for requested patient health records." },
          { status: 403 }
        );
      }
    }

    const clientContext = body?.context || {};
    let medications: Medication[] =
      canSchedule && Array.isArray(clientContext.medications)
        ? clientContext.medications
        : [];
    let schedules: MedicationSchedule[] =
      canSchedule && Array.isArray(clientContext.schedules)
        ? clientContext.schedules
        : [];
    let doseLogs: DoseLog[] =
      canLogs && Array.isArray(clientContext.doseLogs)
        ? clientContext.doseLogs
        : [];
    let labResults: LabResult[] =
      canLabs && Array.isArray(clientContext.labResults)
        ? clientContext.labResults
        : [];
    const timeZone =
      typeof clientContext.timeZone === "string"
        ? clientContext.timeZone
        : undefined;

    // Load authoritative Firestore records for non-demo accounts
    if (!auth.context.isDemo && !requestedPatientId.startsWith("demo_")) {
      try {
        const userRef = adminDb.collection("users").doc(requestedPatientId);
        const [medsSnap, schedsSnap, logsSnap, labsSnap] = await Promise.all([
          canSchedule
            ? userRef.collection("medications").get()
            : Promise.resolve(null),
          canSchedule
            ? userRef.collection("schedules").get()
            : Promise.resolve(null),
          canLogs
            ? userRef
                .collection("doseLogs")
                .orderBy("loggedAt", "desc")
                .limit(60)
                .get()
            : Promise.resolve(null),
          canLabs
            ? userRef
                .collection("labResults")
                .orderBy("collectionDate", "desc")
                .limit(50)
                .get()
            : Promise.resolve(null),
        ]);

        if (medsSnap) {
          medications = medsSnap.docs.map(
            (d: { id: string; data: () => unknown }) => ({
              id: d.id,
              ...(d.data() as Omit<Medication, "id">),
            })
          );
        }
        if (schedsSnap) {
          schedules = schedsSnap.docs.map(
            (d: { id: string; data: () => unknown }) => ({
              id: d.id,
              ...(d.data() as Omit<MedicationSchedule, "id">),
            })
          );
        }
        if (logsSnap) {
          doseLogs = logsSnap.docs.map(
            (d: { id: string; data: () => unknown }) => ({
              id: d.id,
              ...(d.data() as Omit<DoseLog, "id">),
            })
          );
        }
        if (labsSnap) {
          labResults = labsSnap.docs.map(
            (d: { id: string; data: () => unknown }) => ({
              id: d.id,
              ...(d.data() as Omit<LabResult, "id">),
            })
          );
        }
      } catch {
        // Proceed with validated client context if Firestore admin read is unavailable
      }
    }

    const chatContext: HealthChatContext = {
      medications,
      schedules,
      doseLogs,
      labResults,
      timeZone,
    };

    const { message, lang, history } = parsed.data;
    const grounded = buildGroundedChatResponse(message, chatContext, lang);

    // Optional Gemini LLM enrichment when GEMINI_API_KEY is configured
    const geminiKey = process.env.GEMINI_API_KEY;
    if (geminiKey && !geminiKey.includes("Placeholder")) {
      try {
        const compactContext = {
          activeMedications: medications
            .filter((m) => m.status === "ACTIVE")
            .slice(0, 15)
            .map((m) => ({
              name: m.name,
              strength: m.strength,
              form: m.form,
              instructions: m.instructions,
            })),
          recentDoseSummary: {
            totalLogged: doseLogs.length,
            taken: doseLogs.filter((l) => l.status === "TAKEN").length,
            skipped: doseLogs.filter((l) => l.status === "SKIPPED").length,
            missed: doseLogs.filter((l) => l.status === "MISSED").length,
          },
          verifiedLabResults: labResults.slice(0, 15).map((r) => ({
            testName: r.testName,
            value: `${r.numericValue} ${r.unit}`,
            referenceRange:
              typeof r.referenceLow === "number" &&
              typeof r.referenceHigh === "number"
                ? `${r.referenceLow}-${r.referenceHigh} ${r.unit}`
                : "N/A",
            isOutOfRange: r.isOutOfRange,
            collectionDate: r.collectionDate,
          })),
          groundedSummary: grounded.reply,
        };

        const systemInstruction = [
          "You are a helpful, cautious clinical medication & lab assistant for the Smart Medication Adherence Platform.",
          "Rules:",
          "1. Answer ONLY using the verified patient data provided in the context below. Never invent dosages, lab values, or schedules.",
          "2. Never diagnose conditions or tell the patient to stop/change prescribed medications without consulting their doctor.",
          `3. Respond clearly and concisely in ${lang === "ar" ? "Arabic (natural, respectful)" : "English"}.`,
          "4. End with a brief reminder to consult a licensed clinician for medical decisions.",
          `Verified Patient Context JSON: ${JSON.stringify(compactContext)}`,
        ].join("\n");

        const contents = [
          ...history.slice(-6).map((h) => ({
            role: h.role === "assistant" ? "model" : "user",
            parts: [{ text: h.content }],
          })),
          { role: "user", parts: [{ text: message }] },
        ];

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
              systemInstruction: { parts: [{ text: systemInstruction }] },
              contents,
              generationConfig: { temperature: 0.25, maxOutputTokens: 500 },
            }),
            signal: controller.signal,
          }
        );
        clearTimeout(timer);

        if (llmRes.ok) {
          const llmJson = await llmRes.json();
          const candidateText =
            llmJson?.candidates?.[0]?.content?.parts?.[0]?.text;
          if (typeof candidateText === "string" && candidateText.trim().length > 10) {
            return NextResponse.json({
              ...grounded,
              reply: candidateText.trim(),
              engine: "EXTERNAL_LLM",
            });
          }
        }
      } catch {
        // Fallback seamlessly to deterministic grounded synthesis
      }
    }

    return NextResponse.json(grounded);
  } catch (err) {
    console.error("[api/ai/chat] Error:", err);
    return NextResponse.json(
      { error: "Unable to process chat request." },
      { status: 500 }
    );
  }
}
