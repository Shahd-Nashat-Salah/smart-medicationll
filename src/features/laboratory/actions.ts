/**
 * Laboratory Report Processing & Results Actions
 * Smart Medication Adherence Platform
 */

import {
  collection,
  doc,
  getDocs,
  getDoc,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  startAfter,
  serverTimestamp,
} from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { db, storage } from "@/lib/firebase/client";
import { getClientAuthHeaders } from "@/lib/firebase/auth-headers";
import { LabReport, LabResult, BiomarkerCandidate } from "@/types";
import { ConfirmLabResultsInput } from "@/lib/validation/schemas";
import { parseLabTextFallback } from "@/lib/ai/fallback-extractor";
import { recomputeOutOfRange } from "@/lib/laboratory/analytics";
import { recordAuditEvent } from "@/lib/audit/logger";

// Initial synthetic lab records for demo user Eleanor Vance
const INITIAL_DEMO_REPORTS: LabReport[] = [
  {
    id: "rep_quest_01",
    userId: "demo_patient_eleanor",
    fileName: "Quest_Diagnostics_Quarterly_Panel_2026.pdf",
    fileSize: 428000,
    mimeType: "application/pdf",
    storagePath: "users/demo_patient_eleanor/labReports/rep_quest_01/Quest_Diagnostics_Quarterly_Panel_2026.pdf",
    status: "VERIFIED",
    labFacility: "Quest Diagnostics",
    collectionDate: "2026-10-14",
    uploadedAt: "2026-10-14T10:30:00Z",
    verifiedAt: "2026-10-14T11:00:00Z",
  },
];

const INITIAL_DEMO_RESULTS: LabResult[] = [
  // HbA1c trajectory (3 quarterly data points for charting)
  {
    id: "res_hba1c_01",
    userId: "demo_patient_eleanor",
    reportId: "rep_quest_hist_01",
    testName: "Hemoglobin A1c",
    testCode: "4548-4",
    numericValue: 6.8,
    unit: "%",
    referenceLow: 4.0,
    referenceHigh: 5.6,
    isOutOfRange: true,
    collectionDate: "2026-04-10",
    verifiedAt: "2026-04-10T12:00:00Z",
  },
  {
    id: "res_hba1c_02",
    userId: "demo_patient_eleanor",
    reportId: "rep_quest_hist_02",
    testName: "Hemoglobin A1c",
    testCode: "4548-4",
    numericValue: 6.4,
    unit: "%",
    referenceLow: 4.0,
    referenceHigh: 5.6,
    isOutOfRange: true,
    collectionDate: "2026-07-12",
    verifiedAt: "2026-07-12T12:00:00Z",
  },
  {
    id: "res_hba1c_03",
    userId: "demo_patient_eleanor",
    reportId: "rep_quest_01",
    testName: "Hemoglobin A1c",
    testCode: "4548-4",
    numericValue: 6.1,
    unit: "%",
    referenceLow: 4.0,
    referenceHigh: 5.6,
    isOutOfRange: true,
    collectionDate: "2026-10-14",
    verifiedAt: "2026-10-14T11:00:00Z",
  },
  // Fasting Glucose
  {
    id: "res_glucose_01",
    userId: "demo_patient_eleanor",
    reportId: "rep_quest_01",
    testName: "Fasting Glucose",
    testCode: "1558-6",
    numericValue: 94.0,
    unit: "mg/dL",
    referenceLow: 70.0,
    referenceHigh: 99.0,
    isOutOfRange: false,
    collectionDate: "2026-10-14",
    verifiedAt: "2026-10-14T11:00:00Z",
  },
  // Total Cholesterol
  {
    id: "res_chol_01",
    userId: "demo_patient_eleanor",
    reportId: "rep_quest_01",
    testName: "Total Cholesterol",
    testCode: "2093-3",
    numericValue: 184.0,
    unit: "mg/dL",
    referenceLow: null,
    referenceHigh: 200.0,
    isOutOfRange: false,
    collectionDate: "2026-10-14",
    verifiedAt: "2026-10-14T11:00:00Z",
  },
  // Serum Creatinine
  {
    id: "res_creat_01",
    userId: "demo_patient_eleanor",
    reportId: "rep_quest_01",
    testName: "Serum Creatinine",
    testCode: "2160-0",
    numericValue: 0.9,
    unit: "mg/dL",
    referenceLow: 0.7,
    referenceHigh: 1.3,
    isOutOfRange: false,
    collectionDate: "2026-10-14",
    verifiedAt: "2026-10-14T11:00:00Z",
  },
];

function getDemoLabStore() {
  if (typeof window === "undefined") {
    return { reports: INITIAL_DEMO_REPORTS, results: INITIAL_DEMO_RESULTS };
  }
  const storedRep = localStorage.getItem("smart_med_demo_lab_reports");
  const storedRes = localStorage.getItem("smart_med_demo_lab_results");
  return {
    reports: storedRep ? JSON.parse(storedRep) : INITIAL_DEMO_REPORTS,
    results: storedRes ? JSON.parse(storedRes) : INITIAL_DEMO_RESULTS,
  };
}

function saveDemoLabStore(reports: LabReport[], results: LabResult[]) {
  if (typeof window !== "undefined") {
    localStorage.setItem("smart_med_demo_lab_reports", JSON.stringify(reports));
    localStorage.setItem("smart_med_demo_lab_results", JSON.stringify(results));
  }
}

export async function getLabReports(userId: string): Promise<LabReport[]> {
  if (userId.startsWith("demo_")) {
    const { reports } = getDemoLabStore();
    return reports.filter((r: LabReport) => r.userId === userId || userId === "demo_caregiver_sarah");
  }

  try {
    const colRef = collection(db, "users", userId, "labReports");
    const snap = await getDocs(query(colRef, orderBy("uploadedAt", "desc")));
    return snap.docs.map((d: any) => ({ id: d.id, ...(d.data() as Omit<LabReport, "id">) }));
  } catch (err) {
    console.error("Error fetching lab reports:", err);
    return [];
  }
}

export async function getLabReportById(userId: string, reportId: string): Promise<LabReport | null> {
  if (userId.startsWith("demo_")) {
    const { reports } = getDemoLabStore();
    return reports.find((r: LabReport) => r.id === reportId) || null;
  }

  try {
    const docRef = doc(db, "users", userId, "labReports", reportId);
    const snap = await getDoc(docRef);
    if (!snap.exists()) return null;
    return { id: snap.id, ...(snap.data() as Omit<LabReport, "id">) };
  } catch (err) {
    console.error("Error fetching report by ID:", err);
    return null;
  }
}

export interface ProcessLabReportOptions {
  file?: File | null;
  fileName?: string;
  mimeType?: string;
  fileSize?: number;
  clientOcrText?: string;
  clientEngine?: LabReport["extractionEngine"];
}

export async function processLabReportExtraction(
  userId: string,
  reportId: string,
  rawText: string,
  options?: ProcessLabReportOptions
): Promise<{
  candidates: BiomarkerCandidate[];
  facility?: string;
  collectionDate?: string;
  rawText: string;
  fileUrl?: string;
  extractionEngine: NonNullable<LabReport["extractionEngine"]>;
}> {
  const file = options?.file || null;
  const fileName = options?.fileName || file?.name || `Lab_Report_${reportId}.txt`;
  const mimeType = options?.mimeType || file?.type || "text/plain";
  const fileSize = options?.fileSize ?? file?.size ?? rawText.length;

  let extractedText = rawText.trim() || options?.clientOcrText?.trim() || "";
  let candidates: BiomarkerCandidate[] = [];
  let detectedFacility: string | undefined;
  let collectionDate: string | undefined;
  let overallConfidence = 0;
  let extractionEngine: NonNullable<LabReport["extractionEngine"]> =
    options?.clientEngine || "NATIVE_FALLBACK";

  // 1. Call server extraction endpoint when running in browser
  if (typeof window !== "undefined") {
    try {
      const authHeaders = await getClientAuthHeaders();
      let res: Response;
      if (file) {
        const formData = new FormData();
        formData.append("file", file);
        if (extractedText) formData.append("rawText", extractedText);
        formData.append("reportId", reportId);
        res = await fetch("/api/extract/lab-report", {
          method: "POST",
          headers: authHeaders,
          body: formData,
        });
      } else {
        res = await fetch("/api/extract/lab-report", {
          method: "POST",
          headers: { "Content-Type": "application/json", ...authHeaders },
          body: JSON.stringify({ reportId, rawText: extractedText }),
        });
      }

      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.candidates) && data.candidates.length > 0) {
          candidates = data.candidates;
          detectedFacility = data.detectedFacility || undefined;
          collectionDate = data.collectionDate || undefined;
          overallConfidence = typeof data.overallConfidence === "number" ? data.overallConfidence : 0.75;
          if (typeof data.extractedText === "string" && data.extractedText.trim()) {
            extractedText = data.extractedText.trim();
          }
          if (data.engine === "PYTHON_SERVICE" || data.engine === "CLIENT_OCR" || data.engine === "NATIVE_FALLBACK") {
            extractionEngine = data.engine;
          }
        } else if (typeof data.extractedText === "string" && data.extractedText.trim() && !extractedText) {
          extractedText = data.extractedText.trim();
        }
      }
    } catch (apiErr) {
      console.warn("[lab] /api/extract/lab-report unavailable, using local fallback:", apiErr);
    }
  }

  // 2. Deterministic fallback parser if API returned no candidates or wasn't reachable
  if (candidates.length === 0) {
    const fallback = parseLabTextFallback(extractedText, reportId);
    candidates = fallback.candidates;
    detectedFacility = detectedFacility || fallback.detectedFacility;
    collectionDate = collectionDate || fallback.collectionDate;
    overallConfidence = fallback.overallConfidence;
    if (!options?.clientEngine) extractionEngine = "NATIVE_FALLBACK";
  }

  // 3. Upload/preserve original document
  let storagePath = "";
  let fileUrl: string | undefined;

  if (file && !userId.startsWith("demo_")) {
    const safeName = fileName.replace(/[^a-zA-Z0-9._-]/g, "_");
    storagePath = `users/${userId}/labReports/${reportId}/${safeName}`;
    try {
      const storageRef = ref(storage, storagePath);
      await uploadBytes(storageRef, file, { contentType: mimeType });
      fileUrl = await getDownloadURL(storageRef);
    } catch (uploadErr) {
      console.warn("[lab] Firebase Storage upload failed, continuing with text persistence:", uploadErr);
    }
  } else if (file && userId.startsWith("demo_") && typeof FileReader !== "undefined" && file.size <= 350_000) {
    storagePath = `demo/labReports/${reportId}_${fileName}`;
    fileUrl = await new Promise<string | undefined>((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(typeof reader.result === "string" ? reader.result : undefined);
      reader.onerror = () => resolve(undefined);
      reader.readAsDataURL(file);
    });
  }

  const nowIso = new Date().toISOString();

  if (userId.startsWith("demo_")) {
    const { reports, results } = getDemoLabStore();
    const rep = reports.find((r: LabReport) => r.id === reportId);
    if (rep) {
      rep.fileName = fileName;
      rep.fileSize = fileSize;
      rep.mimeType = mimeType;
      rep.storagePath = storagePath || rep.storagePath;
      rep.fileUrl = fileUrl || rep.fileUrl;
      rep.rawText = extractedText;
      rep.status = "EXTRACTED";
      rep.labFacility = detectedFacility;
      rep.collectionDate = collectionDate;
      rep.extractionEngine = extractionEngine;
      rep.rawExtraction = { candidates, overallConfidence };
    } else {
      const createdReport: LabReport = {
        id: reportId,
        userId,
        fileName,
        fileSize,
        mimeType,
        storagePath: storagePath || `demo/labReports/${reportId}`,
        fileUrl,
        rawText: extractedText,
        status: "EXTRACTED",
        labFacility: detectedFacility,
        collectionDate,
        extractionEngine,
        rawExtraction: { candidates, overallConfidence },
        uploadedAt: nowIso,
      };
      reports.unshift(createdReport);
    }
    saveDemoLabStore(reports, results);
  } else {
    // Upsert with merge so creating a new reportId never fails with NOT_FOUND (DEF-01)
    await setDoc(
      doc(db, "users", userId, "labReports", reportId),
      {
        userId,
        fileName,
        fileSize,
        mimeType,
        storagePath: storagePath || `users/${userId}/labReports/${reportId}`,
        fileUrl: fileUrl || null,
        rawText: extractedText,
        status: "EXTRACTED",
        labFacility: detectedFacility || null,
        collectionDate: collectionDate || null,
        extractionEngine,
        rawExtraction: {
          candidates,
          overallConfidence,
        },
        uploadedAt: nowIso,
      },
      { merge: true }
    );
  }

  await recordAuditEvent({
    actorUserId: userId,
    targetPatientId: userId,
    action: "LAB_REPORT_UPLOADED",
    recordType: "LAB_REPORT",
    recordId: reportId,
    summary: `Uploaded and extracted ${candidates.length} biomarker candidates from ${fileName} (${extractionEngine}).`,
  });

  return {
    candidates,
    facility: detectedFacility,
    collectionDate,
    rawText: extractedText,
    fileUrl,
    extractionEngine,
  };
}

export async function confirmLabResults(
  userId: string,
  input: ConfirmLabResultsInput
): Promise<void> {
  const nowIso = new Date().toISOString();
  const existingReport = await getLabReportById(userId, input.reportId);
  const reportFileName = existingReport?.fileName || input.labFacility || input.reportId;

  if (userId.startsWith("demo_")) {
    const { reports, results } = getDemoLabStore();

    // Prevent duplicate rows on re-confirmation of same report
    const filteredResults = results.filter((r: LabResult) => r.reportId !== input.reportId);

    for (const item of input.results) {
      const computedOutOfRange = recomputeOutOfRange(
        item.numericValue,
        item.referenceLow,
        item.referenceHigh
      );
      const newResult: LabResult = {
        id: `res_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
        userId,
        reportId: input.reportId,
        reportFileName,
        testName: item.testName,
        testCode: item.testCode,
        numericValue: item.numericValue,
        unit: item.unit,
        referenceLow: item.referenceLow,
        referenceHigh: item.referenceHigh,
        isOutOfRange:
          typeof item.referenceLow === "number" || typeof item.referenceHigh === "number"
            ? computedOutOfRange
            : item.isOutOfRange,
        collectionDate: input.collectionDate,
        verifiedAt: nowIso,
      };
      filteredResults.push(newResult);
    }

    const rep = reports.find((r: LabReport) => r.id === input.reportId);
    if (rep) {
      rep.status = "VERIFIED";
      rep.verifiedAt = nowIso;
      rep.collectionDate = input.collectionDate;
      if (input.labFacility) rep.labFacility = input.labFacility;
    }

    saveDemoLabStore(reports, filteredResults);
    await recordAuditEvent({
      actorUserId: userId,
      targetPatientId: userId,
      action: "LAB_RESULTS_VERIFIED",
      recordType: "LAB_RESULT",
      recordId: input.reportId,
      summary: `Verified ${input.results.length} laboratory results for report ${reportFileName}.`,
    });
    return;
  }

  // Prevent duplicate rows on re-confirmation of same report in Firestore
  const existingSnap = await getDocs(
    query(collection(db, "users", userId, "labResults"), where("reportId", "==", input.reportId))
  );
  for (const oldDoc of existingSnap.docs) {
    await deleteDoc(oldDoc.ref);
  }

  for (const item of input.results) {
    const computedOutOfRange = recomputeOutOfRange(
      item.numericValue,
      item.referenceLow,
      item.referenceHigh
    );
    await addDoc(collection(db, "users", userId, "labResults"), {
      userId,
      reportId: input.reportId,
      reportFileName,
      testName: item.testName,
      testCode: item.testCode || null,
      numericValue: item.numericValue,
      unit: item.unit,
      referenceLow: item.referenceLow ?? null,
      referenceHigh: item.referenceHigh ?? null,
      confidence: item.confidence ?? null,
      isOutOfRange:
        typeof item.referenceLow === "number" || typeof item.referenceHigh === "number"
          ? computedOutOfRange
          : item.isOutOfRange,
      collectionDate: input.collectionDate,
      verifiedAt: nowIso,
    });
  }

  await updateDoc(doc(db, "users", userId, "labReports", input.reportId), {
    status: "VERIFIED",
    collectionDate: input.collectionDate,
    ...(input.labFacility ? { labFacility: input.labFacility } : {}),
    verifiedAt: nowIso,
  });

  await recordAuditEvent({
    actorUserId: userId,
    targetPatientId: userId,
    action: "LAB_RESULTS_VERIFIED",
    recordType: "LAB_RESULT",
    recordId: input.reportId,
    summary: `Verified ${input.results.length} laboratory results for report ${reportFileName}.`,
  });
}

export async function getConfirmedLabResults(userId: string): Promise<LabResult[]> {
  if (userId.startsWith("demo_")) {
    const { results } = getDemoLabStore();
    return results.filter((r: LabResult) => r.userId === userId || userId === "demo_caregiver_sarah");
  }

  try {
    const colRef = collection(db, "users", userId, "labResults");
    const snap = await getDocs(query(colRef, orderBy("collectionDate", "asc")));
    return snap.docs.map((d: any) => ({ id: d.id, ...(d.data() as Omit<LabResult, "id">) }));
  } catch (err) {
    console.error("Error fetching lab results:", err);
    return [];
  }
}

export async function getConfirmedLabResultsPage(
  userId: string,
  pageSize: number = 25,
  cursorDoc?: unknown
): Promise<{ results: LabResult[]; lastDoc: unknown | null; hasMore: boolean }> {
  if (userId.startsWith("demo_")) {
    const { results } = getDemoLabStore();
    const all = results
      .filter((r: LabResult) => r.userId === userId || userId === "demo_caregiver_sarah")
      .slice()
      .sort((a: LabResult, b: LabResult) => b.collectionDate.localeCompare(a.collectionDate));
    const offset = typeof cursorDoc === "number" ? cursorDoc : 0;
    const slice = all.slice(offset, offset + pageSize);
    const nextOffset = offset + slice.length;
    return {
      results: slice,
      lastDoc: nextOffset < all.length ? nextOffset : null,
      hasMore: nextOffset < all.length,
    };
  }

  try {
    const colRef = collection(db, "users", userId, "labResults");
    const q = cursorDoc
      ? query(colRef, orderBy("collectionDate", "desc"), startAfter(cursorDoc), limit(pageSize + 1))
      : query(colRef, orderBy("collectionDate", "desc"), limit(pageSize + 1));
    const snap = await getDocs(q);
    const hasMore = snap.docs.length > pageSize;
    const docs = hasMore ? snap.docs.slice(0, pageSize) : snap.docs;
    return {
      results: docs.map((d: any) => ({ id: d.id, ...(d.data() as Omit<LabResult, "id">) })),
      lastDoc: docs.length > 0 ? docs[docs.length - 1] : null,
      hasMore,
    };
  } catch (err) {
    console.error("Error fetching paginated lab results:", err);
    return { results: [], lastDoc: null, hasMore: false };
  }
}
