/**
 * Adherence Dose Logging Actions
 * Smart Medication Adherence Platform
 */

import {
  collection,
  doc,
  getDocs,
  setDoc,
  deleteDoc,
  query,
  orderBy,
  limit,
  startAfter,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "@/lib/firebase/client";
import { DoseLog } from "@/types";
import { LogDoseInput } from "@/lib/validation/schemas";
import { recordAuditEvent } from "@/lib/audit/logger";

// Initial synthetic historical adherence logs for demo persona Eleanor Vance
const INITIAL_DEMO_DOSE_LOGS: DoseLog[] = [
  {
    id: "log_demo_01",
    userId: "demo_patient_eleanor",
    medicationId: "med_metformin_01",
    scheduleId: "sched_metformin_01",
    medicationName: "Metformin HCl",
    scheduledTime: "08:00",
    scheduledDate: new Date().toISOString().split("T")[0],
    status: "TAKEN",
    loggedAt: new Date(Date.now() - 3600000 * 2).toISOString(),
    actualTakenAt: new Date(Date.now() - 3600000 * 2).toISOString(),
  },
  {
    id: "log_demo_02",
    userId: "demo_patient_eleanor",
    medicationId: "med_lisinopril_02",
    scheduleId: "sched_lisinopril_02",
    medicationName: "Lisinopril",
    scheduledTime: "08:00",
    scheduledDate: new Date().toISOString().split("T")[0],
    status: "TAKEN",
    loggedAt: new Date(Date.now() - 3600000 * 2).toISOString(),
    actualTakenAt: new Date(Date.now() - 3600000 * 2).toISOString(),
  },
  {
    id: "log_demo_03",
    userId: "demo_patient_eleanor",
    medicationId: "med_metformin_01",
    scheduleId: "sched_metformin_01",
    medicationName: "Metformin HCl",
    scheduledTime: "20:00",
    scheduledDate: new Date(Date.now() - 86400000).toISOString().split("T")[0],
    status: "TAKEN",
    loggedAt: new Date(Date.now() - 86400000 + 3600000 * 20).toISOString(),
  },
  {
    id: "log_demo_04",
    userId: "demo_patient_eleanor",
    medicationId: "med_atorvastatin_03",
    scheduleId: "sched_atorvastatin_03",
    medicationName: "Atorvastatin Calcium",
    scheduledTime: "21:00",
    scheduledDate: new Date(Date.now() - 86400000).toISOString().split("T")[0],
    status: "SKIPPED",
    skipReason: "FASTING",
    notes: "Fasting for morning blood draw",
    loggedAt: new Date(Date.now() - 86400000 + 3600000 * 21).toISOString(),
  },
];

function getDemoLogs(): DoseLog[] {
  if (typeof window === "undefined") return INITIAL_DEMO_DOSE_LOGS;
  const stored = localStorage.getItem("smart_med_demo_doselogs");
  return stored ? JSON.parse(stored) : INITIAL_DEMO_DOSE_LOGS;
}

function saveDemoLogs(logs: DoseLog[]) {
  if (typeof window !== "undefined") {
    localStorage.setItem("smart_med_demo_doselogs", JSON.stringify(logs));
  }
}

export async function getDoseLogs(userId: string, maxLogs: number = 50): Promise<DoseLog[]> {
  if (userId.startsWith("demo_")) {
    const logs = getDemoLogs();
    return logs
      .filter((l) => l.userId === userId || userId === "demo_caregiver_sarah")
      .slice(0, maxLogs);
  }

  try {
    const colRef = collection(db, "users", userId, "doseLogs");
    const snap = await getDocs(query(colRef, orderBy("scheduledDate", "desc"), limit(maxLogs)));
    return snap.docs.map((d: any) => ({ id: d.id, ...(d.data() as Omit<DoseLog, "id">) }));
  } catch (err) {
    console.error("Error fetching dose logs:", err);
    return [];
  }
}

export async function getDoseLogsPage(
  userId: string,
  pageSize: number = 25,
  cursorDoc?: unknown
): Promise<{ logs: DoseLog[]; lastDoc: unknown | null; hasMore: boolean }> {
  if (userId.startsWith("demo_")) {
    const all = getDemoLogs().filter(
      (l) => l.userId === userId || userId === "demo_caregiver_sarah"
    );
    const offset = typeof cursorDoc === "number" ? cursorDoc : 0;
    const slice = all.slice(offset, offset + pageSize);
    const nextOffset = offset + slice.length;
    return {
      logs: slice,
      lastDoc: nextOffset < all.length ? nextOffset : null,
      hasMore: nextOffset < all.length,
    };
  }

  try {
    const colRef = collection(db, "users", userId, "doseLogs");
    const q = cursorDoc
      ? query(colRef, orderBy("scheduledDate", "desc"), startAfter(cursorDoc), limit(pageSize + 1))
      : query(colRef, orderBy("scheduledDate", "desc"), limit(pageSize + 1));
    const snap = await getDocs(q);
    const hasMore = snap.docs.length > pageSize;
    const docs = hasMore ? snap.docs.slice(0, pageSize) : snap.docs;
    return {
      logs: docs.map((d: any) => ({ id: d.id, ...(d.data() as Omit<DoseLog, "id">) })),
      lastDoc: docs.length > 0 ? docs[docs.length - 1] : null,
      hasMore,
    };
  } catch (err) {
    console.error("Error fetching paginated dose logs:", err);
    return { logs: [], lastDoc: null, hasMore: false };
  }
}

export async function logDose(userId: string, input: LogDoseInput): Promise<{ doseLogId: string }> {
  // Deterministic Idempotency Key
  const timeKey = input.scheduledTime.replace(/[^a-zA-Z0-9]/g, "");
  const logKey = `log_${userId}_${input.medicationId}_${input.scheduledDate}_${timeKey}`;
  const eventKey = `dose_${userId}_${input.medicationId}_${input.scheduledDate}_${timeKey}`;
  const nowIso = new Date().toISOString();

  if (userId.startsWith("demo_")) {
    const logs = getDemoLogs();
    const existingIndex = logs.findIndex((l) => l.id === logKey);
    const newLog: DoseLog = {
      id: logKey,
      userId,
      medicationId: input.medicationId,
      scheduleId: input.scheduleId,
      medicationName: input.medicationName,
      scheduledTime: input.scheduledTime,
      scheduledDate: input.scheduledDate,
      status: input.status,
      loggedAt: nowIso,
      actualTakenAt: input.actualTakenAt || nowIso,
      skipReason: input.skipReason,
      notes: input.notes,
      isUserReported: true,
    };

    if (existingIndex !== -1) {
      logs[existingIndex] = newLog;
    } else {
      logs.unshift(newLog);
    }
    saveDemoLogs(logs);
    await recordAuditEvent({
      actorUserId: userId,
      targetPatientId: userId,
      action: "DOSE_LOGGED",
      recordType: "DOSE_LOG",
      recordId: logKey,
      summary: `Recorded ${input.status} for ${input.medicationName} (${input.scheduledTime} on ${input.scheduledDate}).`,
    });
    return { doseLogId: logKey };
  }

  // Cloud Firestore Write (DoseLog + DoseEvent sync)
  const docRef = doc(db, "users", userId, "doseLogs", logKey);
  await setDoc(
    docRef,
    {
      userId,
      medicationId: input.medicationId,
      scheduleId: input.scheduleId,
      medicationName: input.medicationName,
      scheduledTime: input.scheduledTime,
      scheduledDate: input.scheduledDate,
      status: input.status,
      loggedAt: serverTimestamp(),
      actualTakenAt: input.actualTakenAt || nowIso,
      skipReason: input.skipReason || null,
      notes: input.notes || null,
      isUserReported: true,
    },
    { merge: true }
  );

  await setDoc(
    doc(db, "users", userId, "doseEvents", eventKey),
    {
      userId,
      medicationId: input.medicationId,
      scheduleId: input.scheduleId,
      medicationName: input.medicationName,
      scheduledDate: input.scheduledDate,
      scheduledTime: input.scheduledTime,
      status: input.status,
      updatedAt: nowIso,
    },
    { merge: true }
  );

  await recordAuditEvent({
    actorUserId: userId,
    targetPatientId: userId,
    action: "DOSE_LOGGED",
    recordType: "DOSE_LOG",
    recordId: logKey,
    summary: `Recorded ${input.status} for ${input.medicationName} (${input.scheduledTime} on ${input.scheduledDate}).`,
  });

  return { doseLogId: logKey };
}

export async function revertDoseLog(
  userId: string,
  input: Pick<LogDoseInput, "medicationId" | "scheduleId" | "medicationName" | "scheduledTime" | "scheduledDate">
): Promise<void> {
  const timeKey = input.scheduledTime.replace(/[^a-zA-Z0-9]/g, "");
  const logKey = `log_${userId}_${input.medicationId}_${input.scheduledDate}_${timeKey}`;
  const eventKey = `dose_${userId}_${input.medicationId}_${input.scheduledDate}_${timeKey}`;
  const nowIso = new Date().toISOString();

  if (userId.startsWith("demo_")) {
    const logs = getDemoLogs().filter((l) => l.id !== logKey);
    saveDemoLogs(logs);
    await recordAuditEvent({
      actorUserId: userId,
      targetPatientId: userId,
      action: "DOSE_LOG_REVERTED",
      recordType: "DOSE_LOG",
      recordId: logKey,
      summary: `Reverted dose log for ${input.medicationName} (${input.scheduledTime} on ${input.scheduledDate}).`,
    });
    return;
  }

  await deleteDoc(doc(db, "users", userId, "doseLogs", logKey));
  await setDoc(
    doc(db, "users", userId, "doseEvents", eventKey),
    {
      userId,
      medicationId: input.medicationId,
      scheduleId: input.scheduleId,
      medicationName: input.medicationName,
      scheduledDate: input.scheduledDate,
      scheduledTime: input.scheduledTime,
      status: "PENDING",
      updatedAt: nowIso,
    },
    { merge: true }
  );
  await recordAuditEvent({
    actorUserId: userId,
    targetPatientId: userId,
    action: "DOSE_LOG_REVERTED",
    recordType: "DOSE_LOG",
    recordId: logKey,
    summary: `Reverted dose log for ${input.medicationName} (${input.scheduledTime} on ${input.scheduledDate}).`,
  });
}
