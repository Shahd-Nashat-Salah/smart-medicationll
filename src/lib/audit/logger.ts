/**
 * Audit Logging Utility
 * Records immutable safety, clinical confirmation, caregiver consent, and privacy events.
 * Supports both Firestore subcollections and Demo Mode localStorage.
 */

import { collection, addDoc, getDocs, query, orderBy, limit } from "firebase/firestore";
import { db } from "../firebase/client";
import type { AuditActionType, AuditLogEntry } from "@/types";

const DEMO_AUDIT_KEY = "smart_med_demo_audit_logs";

const INITIAL_DEMO_AUDIT_LOGS: AuditLogEntry[] = [
  {
    id: "audit_demo_1",
    actorUserId: "demo_patient_eleanor",
    targetPatientId: "demo_patient_eleanor",
    action: "CAREGIVER_ACCEPTED",
    recordType: "CAREGIVER",
    recordId: "rel_demo_sarah",
    summary: "Caregiver Sarah Vance accepted VIEW_SCHEDULE and VIEW_DOSE_LOGS consent scopes.",
    timestamp: new Date(Date.now() - 86400000 * 14).toISOString(),
  },
  {
    id: "audit_demo_2",
    actorUserId: "demo_patient_eleanor",
    targetPatientId: "demo_patient_eleanor",
    action: "LAB_RESULTS_VERIFIED",
    recordType: "LAB_RESULT",
    recordId: "rep_demo_1",
    summary: "Patient verified 3 extracted biomarkers from Q1 Comprehensive Metabolic & Lipid Panel.",
    timestamp: new Date(Date.now() - 86400000 * 14).toISOString(),
  },
];

function getDemoAuditStore(): AuditLogEntry[] {
  if (typeof window === "undefined") return INITIAL_DEMO_AUDIT_LOGS;
  try {
    const raw = localStorage.getItem(DEMO_AUDIT_KEY);
    if (!raw) {
      localStorage.setItem(DEMO_AUDIT_KEY, JSON.stringify(INITIAL_DEMO_AUDIT_LOGS));
      return INITIAL_DEMO_AUDIT_LOGS;
    }
    return JSON.parse(raw) as AuditLogEntry[];
  } catch {
    return INITIAL_DEMO_AUDIT_LOGS;
  }
}

function saveDemoAuditStore(logs: AuditLogEntry[]) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(DEMO_AUDIT_KEY, JSON.stringify(logs.slice(0, 200)));
  } catch {
    // Ignore storage quota errors in demo mode
  }
}

export async function recordAuditEvent(params: {
  actorUserId: string;
  targetPatientId: string;
  action: AuditActionType;
  recordType: AuditLogEntry["recordType"];
  recordId?: string;
  summary: string;
  metadata?: Record<string, unknown>;
}): Promise<void> {
  const timestamp = new Date().toISOString();

  if (params.targetPatientId.startsWith("demo_") || params.actorUserId.startsWith("demo_")) {
    const logs = getDemoAuditStore();
    const newEntry: AuditLogEntry = {
      id: `audit_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      actorUserId: params.actorUserId,
      targetPatientId: params.targetPatientId,
      action: params.action,
      recordType: params.recordType,
      recordId: params.recordId,
      summary: params.summary,
      metadata: params.metadata,
      timestamp,
    };
    saveDemoAuditStore([newEntry, ...logs]);
    return;
  }

  try {
    await addDoc(collection(db, "users", params.targetPatientId, "auditLogs"), {
      actorUserId: params.actorUserId,
      targetPatientId: params.targetPatientId,
      action: params.action,
      recordType: params.recordType,
      recordId: params.recordId || null,
      summary: params.summary,
      metadata: params.metadata || null,
      timestamp,
    });
  } catch (err) {
    // Audit write failures should be surfaced to telemetry without blocking critical patient dose logging
    console.warn("[audit] Unable to record audit event:", err);
  }
}

export async function getAuditLogs(patientUserId: string, maxItems = 50): Promise<AuditLogEntry[]> {
  if (patientUserId.startsWith("demo_")) {
    return getDemoAuditStore()
      .filter((entry) => entry.targetPatientId === patientUserId || entry.actorUserId === patientUserId)
      .slice(0, maxItems);
  }

  try {
    const q = query(
      collection(db, "users", patientUserId, "auditLogs"),
      orderBy("timestamp", "desc"),
      limit(maxItems)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() } as AuditLogEntry));
  } catch (err) {
    console.warn("[audit] Failed to read audit logs:", err);
    return [];
  }
}
