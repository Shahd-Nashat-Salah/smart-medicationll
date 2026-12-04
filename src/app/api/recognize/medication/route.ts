/**
 * Next.js API Route: Medicine Package OCR / Barcode Recognition (FR-11)
 * Protected by Firebase authentication and rate limiting.
 */

import { NextRequest, NextResponse } from "next/server";
import {
  extractPackageDraftFromOcr,
  lookupByBarcode,
} from "@/lib/catalog/medicine-catalog";
import {
  enforceRateLimit,
  requireAuthenticatedUser,
  validateUploadedFile,
} from "@/lib/api/auth-guard";

const ALLOWED_IMAGE_MIMES = ["image/jpeg", "image/png", "image/webp"] as const;

export async function POST(req: NextRequest) {
  const auth = await requireAuthenticatedUser(req);
  if (!auth.ok) return auth.response;

  const rateLimited = enforceRateLimit(`recognize_med:${auth.context.uid}`, 30, 60_000);
  if (rateLimited) return rateLimited;

  try {
    const contentType = req.headers.get("content-type") || "";
    let barcode = "";
    let ocrText = "";
    let uploadedFile: File | null = null;
    let fileBuffer: ArrayBuffer | null = null;

    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();
      const bField = formData.get("barcode");
      const tField = formData.get("ocrText");
      const fileField = formData.get("file");
      if (typeof bField === "string") barcode = bField.trim();
      if (typeof tField === "string") ocrText = tField.trim();
      if (fileField instanceof File) {
        const validationErr = validateUploadedFile(fileField, ALLOWED_IMAGE_MIMES);
        if (validationErr) return validationErr;
        uploadedFile = fileField;
        fileBuffer = await fileField.arrayBuffer();
      }
    } else {
      const body = await req.json();
      barcode = typeof body?.barcode === "string" ? body.barcode.trim() : "";
      ocrText = typeof body?.ocrText === "string" ? body.ocrText.trim() : "";
    }

    if (!barcode && !ocrText && !uploadedFile) {
      return NextResponse.json(
        { error: "Provide a barcode number, package image, or extracted package text." },
        { status: 400 }
      );
    }

    if (barcode) {
      const match = lookupByBarcode(barcode);
      if (match) {
        return NextResponse.json({
          matched: true,
          sourceOfEntry: "BARCODE",
          name: match.brandName,
          activeIngredient: match.activeIngredient,
          catalogId: match.catalogId,
          strength: match.strength,
          form: match.form,
          releaseType: match.releaseType,
          confidence: 0.99,
          candidates: [{ item: match, confidence: 0.99, matchedTerms: ["Barcode", barcode] }],
          ambiguities: [],
        });
      }
    }

    // Try optional Python microservice recognition if available
    const aiServiceUrl = process.env.AI_SERVICE_URL;
    const internalSecret = process.env.INTERNAL_SERVICE_SECRET || "";
    if (aiServiceUrl && (ocrText || (uploadedFile && fileBuffer))) {
      try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 5000);
        let res: Response;

        if (uploadedFile && fileBuffer) {
          const forwardForm = new FormData();
          forwardForm.append(
            "file",
            new Blob([fileBuffer], { type: uploadedFile.type || "image/jpeg" }),
            uploadedFile.name
          );
          res = await fetch(`${aiServiceUrl}/recognize/medication`, {
            method: "POST",
            headers: internalSecret ? { "X-Internal-Secret": internalSecret } : {},
            body: forwardForm,
            signal: controller.signal,
          });
        } else {
          res = await fetch(`${aiServiceUrl}/recognize/medication/text`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              ...(internalSecret ? { "X-Internal-Secret": internalSecret } : {}),
            },
            body: JSON.stringify({ ocr_text: ocrText, barcode }),
            signal: controller.signal,
          });
        }

        clearTimeout(timeout);
        if (res.ok) {
          const py = await res.json();
          const candidateText = typeof py.extracted_text === "string" ? py.extracted_text : ocrText;
          if (py && (py.name || py.matched || candidateText)) {
            const enriched = candidateText ? extractPackageDraftFromOcr(candidateText) : null;
            return NextResponse.json({
              matched: Boolean(py.matched || py.name || enriched?.catalogMatch || enriched?.name),
              sourceOfEntry: barcode ? "BARCODE" : "OCR",
              name: py.name || enriched?.name || "",
              activeIngredient: py.activeIngredient || enriched?.activeIngredient || "",
              catalogId: py.catalogId || enriched?.catalogMatch?.catalogId,
              strength: py.strength || enriched?.strength || "",
              form: py.form || enriched?.form || "TABLET",
              releaseType: py.releaseType || enriched?.releaseType,
              confidence: py.confidence ?? enriched?.confidence ?? 0.5,
              candidates: py.candidates || enriched?.candidates || [],
              ambiguities: py.ambiguities || enriched?.ambiguities || [],
            });
          }
        }
      } catch {
        // Fallback smoothly to TypeScript catalog engine
      }
    }

    const draft = extractPackageDraftFromOcr(ocrText || barcode);
    return NextResponse.json({
      matched: Boolean(draft.catalogMatch || draft.name),
      sourceOfEntry: barcode ? "BARCODE" : "OCR",
      name: draft.name || "",
      activeIngredient: draft.activeIngredient || "",
      catalogId: draft.catalogMatch?.catalogId,
      strength: draft.strength || "",
      form: draft.form || "TABLET",
      releaseType: draft.releaseType,
      confidence: draft.confidence,
      candidates: draft.candidates,
      ambiguities: draft.ambiguities,
    });
  } catch (err) {
    console.error("[api/recognize/medication] Error:", err);
    return NextResponse.json(
      { error: "Unable to process medication recognition request." },
      { status: 400 }
    );
  }
}
