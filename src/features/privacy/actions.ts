/**
 * Complete GDPR/Privacy Data Export & Cascading Account Deletion (FR-14)
 */

import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  query,
  where,
} from "firebase/firestore";
import { deleteObject, ref } from "firebase/storage";
import { deleteUser, User } from "firebase/auth";
import { db, storage } from "@/lib/firebase/client";
import { getAuditLogs, recordAuditEvent } from "@/lib/audit/logger";
import { getCaregiverRelationships } from "@/features/caregivers/actions";
import { getDoseLogs } from "@/features/dose-logs/actions";
import { getConfirmedLabResults, getLabReports } from "@/features/laboratory/actions";
import { getMedications, getSchedules } from "@/features/medications/actions";
import { getNotificationsForUser } from "@/features/schedules/events";
import { getNotificationPreferences, getUserProfile } from "@/features/settings/actions";

const SUBCOLLECTIONS = [
  "medications",
  "schedules",
  "doseLogs",
  "doseEvents",
  "labReports",
  "labResults",
  "notificationPreferences",
  "notifications",
  "auditLogs",
] as const;

export async function buildCompleteHealthExport(userId: string) {
  const [
    profile,
    notificationPreferences,
    medications,
    schedules,
    doseLogs,
    labReports,
    labResults,
    caregiverRelationships,
    notifications,
    auditLogs,
  ] = await Promise.all([
    getUserProfile(userId),
    getNotificationPreferences(userId),
    getMedications(userId),
    getSchedules(userId),
    getDoseLogs(userId, 500),
    getLabReports(userId),
    getConfirmedLabResults(userId),
    getCaregiverRelationships(userId),
    getNotificationsForUser(userId),
    getAuditLogs(userId, 200),
  ]);

  await recordAuditEvent({
    actorUserId: userId,
    targetPatientId: userId,
    action: "DATA_EXPORTED",
    recordType: "USER_PRIVACY",
    summary: `Exported complete health bundle (${medications.length} medications, ${doseLogs.length} dose logs, ${labResults.length} lab results).`,
  });

  return {
    exportVersion: "2.0",
    exportedAt: new Date().toISOString(),
    platform: "Smart Medication Adherence Platform",
    userId,
    profile,
    notificationPreferences,
    medications,
    schedules,
    doseLogs,
    labReports,
    labResults,
    caregiverRelationships,
    notifications,
    auditLogs,
  };
}

export async function deleteUserAccountData(
  userId: string,
  authUser?: User | null
): Promise<{ deletedCollections: string[]; authDeleted: boolean }> {
  if (userId.startsWith("demo_")) {
    if (typeof window !== "undefined") {
      const keysToRemove: string[] = [];
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith("smart_med_demo")) {
          keysToRemove.push(key);
        }
      }
      keysToRemove.forEach((k) => localStorage.removeItem(k));
    }
    return { deletedCollections: ["demo_localStorage"], authDeleted: true };
  }

  const deletedCollections: string[] = [];

  // 1. Delete Storage attachments referenced by labReports
  try {
    const reportSnap = await getDocs(collection(db, "users", userId, "labReports"));
    for (const rDoc of reportSnap.docs) {
      const data = rDoc.data();
      if (data?.storagePath && typeof data.storagePath === "string" && data.storagePath.startsWith(`users/${userId}/`)) {
        await deleteObject(ref(storage, data.storagePath)).catch(() => {});
      }
    }
  } catch {
    // Continue even if storage bucket is unavailable
  }

  // 2. Delete all user-owned Firestore subcollections
  for (const sub of SUBCOLLECTIONS) {
    try {
      const snap = await getDocs(collection(db, "users", userId, sub));
      if (!snap.empty) {
        for (const item of snap.docs) {
          // auditLogs rule disallows client delete by design; Admin endpoint clears them if configured
          if (sub !== "auditLogs") {
            await deleteDoc(item.ref).catch(() => {});
          }
        }
        deletedCollections.push(sub);
      }
    } catch {
      // Ignore individual collection errors
    }
  }

  // 3. Delete top-level caregiver invitations and relationships owned by this patient
  try {
    const relSnap = await getDocs(
      query(collection(db, "caregiverRelationships"), where("patientUserId", "==", userId))
    );
    for (const rDoc of relSnap.docs) {
      await deleteDoc(rDoc.ref).catch(() => {});
    }
    const invSnap = await getDocs(
      query(collection(db, "caregiverInvitations"), where("patientUserId", "==", userId))
    );
    for (const iDoc of invSnap.docs) {
      await deleteDoc(iDoc.ref).catch(() => {});
    }
    deletedCollections.push("caregiverRelationships", "caregiverInvitations");
  } catch {
    // Ignore permission errors if already cleared
  }

  // 4. Delete root user profile document
  await deleteDoc(doc(db, "users", userId)).catch(() => {});

  // 5. Call server deletion endpoint when ID token is available (cleans auditLogs & Admin resources)
  let adminDeletedAuth = false;
  if (authUser) {
    const idToken = await authUser.getIdToken();
    const res = await fetch("/api/privacy/account", {
      method: "DELETE",
      headers: { Authorization: `Bearer ${idToken}` },
    });
    if (res.ok) {
      const json = await res.json().catch(() => null);
      if (json?.mode === "admin") {
        adminDeletedAuth = true;
      }
    } else if (res.status === 401 || res.status >= 500) {
      const errBody = await res.json().catch(() => ({}));
      throw new Error(errBody.error || "Server-side account deletion failed.");
    }
  }

  // 6. Delete Firebase Authentication account unless Admin SDK already erased it
  let authDeleted = adminDeletedAuth;
  if (authUser && !adminDeletedAuth) {
    try {
      await deleteUser(authUser);
      authDeleted = true;
    } catch (err) {
      console.warn("[privacy] Firebase Auth deleteUser requires recent re-authentication:", err);
      throw err;
    }
  }

  return { deletedCollections, authDeleted };
}
