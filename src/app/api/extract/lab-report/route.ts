/**
 * Next.js API Route: Laboratory Report Extraction (PDF/Image/Text)
 * Enforces Firebase auth, sliding-window rate limits, and 10 MB MIME validation.
 */

import { NextRequest, NextResponse } from "next/server";
import { parseLabTextFallback } from "@/lib/ai/fallback-extractor";
import {
  enforceRateLimit,
  requireAuthenticatedUser,
  validateUploadedFile,
} from "@/lib/api/auth-guard";

const ALLOWED_LAB_MIMES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
  "text/plain",
] as const;

async function extractPdfTextServer(buffer: ArrayBuffer): Promise<string> {
  try {
    const { extractText, getDocumentProxy } = await import("unpdf");
    const pdf = await getDocumentProxy(new Uint8Array(buffer));
    const { text } = await extractText(pdf, { mergePages: true });
    const raw: unknown = text;
    return typeof raw === "string"
      ? raw
      : Array.isArray(raw)
      ? raw.map((item) => String(item)).join("\n")
      : "";
  } catch (err) {
    console.warn("[api/extract/lab-report] Native PDF text extraction failed:", err);
    return "";
  }
}

export async function POST(req: NextRequest) {
  const auth = await requireAuthenticatedUser(req);
  if (!auth.ok) return auth.response;

  const rateLimited = enforceRateLimit(`extract_lab:${auth.context.uid}`, 20, 60_000);
  if (rateLimited) return rateLimited;

  try {
    const contentType = req.headers.get("content-type") || "";
    let reportId = `rep_${Date.now()}`;
    let rawText = "";
    let uploadedFile: File | null = null;
    let fileBuffer: ArrayBuffer | null = null;

    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();
      const idField = formData.get("reportId");
      const textField = formData.get("rawText");
      const fileField = formData.get("file");

      if (typeof idField === "string" && idField.trim()) reportId = idField.trim();
      if (typeof textField === "string") rawText = textField;
      if (fileField instanceof File) {
        const validationErr = validateUploadedFile(fileField, ALLOWED_LAB_MIMES);
        if (validationErr) return validationErr;
        uploadedFile = fileField;
        fileBuffer = await fileField.arrayBuffer();
      }
    } else {
      const body = await req.json();
      if (typeof body?.reportId === "string" && body.reportId.trim()) reportId = body.reportId.trim();
      if (typeof body?.rawText === "string") rawText = body.rawText;
    }

    if (rawText.length > 200_000) {
      return NextResponse.json({ error: "Report text payload too large." }, { status: 413 });
    }

    const aiServiceUrl = process.env.AI_SERVICE_URL;
    const internalSecret = process.env.INTERNAL_SERVICE_SECRET || "";

    // 1. Try Python FastAPI ai_service if configured & reachable
    if (aiServiceUrl) {
      try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 8000);
        let pyRes: Response;

        if (uploadedFile && fileBuffer) {
          const forwardForm = new FormData();
          forwardForm.append(
            "file",
            new Blob([fileBuffer], { type: uploadedFile.type || "application/octet-stream" }),
            uploadedFile.name
          );
          forwardForm.append("reportId", reportId);
          if (rawText) forwardForm.append("rawText", rawText);
          pyRes = await fetch(`${aiServiceUrl}/extract/lab-report/upload`, {
            method: "POST",
            headers: internalSecret ? { "X-Internal-Secret": internalSecret } : {},
            body: forwardForm,
            signal: controller.signal,
          });
        } else {
          pyRes = await fetch(`${aiServiceUrl}/extract/lab-report`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              ...(internalSecret ? { "X-Internal-Secret": internalSecret } : {}),
            },
            body: JSON.stringify({ reportId, rawText }),
            signal: controller.signal,
          });
        }

        clearTimeout(timeout);

        if (pyRes.ok) {
          const pyData = await pyRes.json();
          if (Array.isArray(pyData.candidates) && pyData.candidates.length > 0) {
            return NextResponse.json({
              reportId,
              candidates: pyData.candidates,
              detectedFacility: pyData.detectedFacility || pyData.detected_facility,
              collectionDate: pyData.collectionDate || pyData.collection_date,
              overallConfidence: pyData.overallConfidence ?? pyData.overall_confidence ?? 0.85,
              extractedText: pyData.extractedText || pyData.extracted_text || rawText,
              engine: "PYTHON_SERVICE",
            });
          }
          if (typeof pyData.extracted_text === "string" && pyData.extracted_text.trim() && !rawText) {
            rawText = pyData.extracted_text;
          }
        }
      } catch {
        // Fall through cleanly to native Node/Next extractor
      }
    }

    // 2. Native PDF extraction fallback if a PDF file was provided
    if (uploadedFile && fileBuffer && (uploadedFile.type === "application/pdf" || uploadedFile.name.toLowerCase().endsWith(".pdf"))) {
      const pdfText = await extractPdfTextServer(fileBuffer);
      if (pdfText.trim()) {
        rawText = rawText ? `${rawText}\n${pdfText}` : pdfText;
      }
    } else if (uploadedFile && fileBuffer && uploadedFile.type.startsWith("text/")) {
      const decoded = new TextDecoder().decode(fileBuffer);
      if (decoded.trim()) rawText = rawText ? `${rawText}\n${decoded}` : decoded;
    }

    const parsed = parseLabTextFallback(rawText, reportId);
    return NextResponse.json({
      reportId,
      candidates: parsed.candidates,
      detectedFacility: parsed.detectedFacility,
      collectionDate: parsed.collectionDate,
      overallConfidence: parsed.overallConfidence,
      extractedText: rawText,
      engine: "NATIVE_FALLBACK",
    });
  } catch (error) {
    console.error("[api/extract/lab-report] Error:", error);
    return NextResponse.json(
      { error: "Unable to parse laboratory report payload." },
      { status: 400 }
    );
  }
}
