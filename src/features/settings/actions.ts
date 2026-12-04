/**
 * User Profile & Notification Preferences Persistence Actions
 * Supports Cloud Firestore and Demo Mode localStorage.
 */

import { doc, getDoc, setDoc } from "firebase/firestore";
import { db } from "@/lib/firebase/client";
import { recordAuditEvent } from "@/lib/audit/logger";
import type { NotificationPreferences, UserProfile } from "@/types";
import type {
  NotificationPreferencesInput,
  UpdateProfileInput,
} from "@/lib/validation/schemas";

const DEMO_PROFILE_PREFIX = "smart_med_demo_profile_";
const DEMO_NOTIF_PREFS_PREFIX = "smart_med_demo_notif_prefs_";

export const DEFAULT_NOTIFICATION_PREFERENCES: NotificationPreferences = {
  enableInApp: true,
  enableWebPush: false,
  pushSubscription: null,
  reminderLeadMinutes: 15,
  missedDoseEscalationMinutes: 60,
  notifyCaregiverOnMissed: true,
  quietHoursStart: "22:00",
  quietHoursEnd: "07:00",
  privacyMaskContent: false,
};

export async function getUserProfile(
  userId: string,
  fallback?: { email?: string | null; displayName?: string | null }
): Promise<UserProfile> {
  const defaultTz =
    typeof Intl !== "undefined" ? Intl.DateTimeFormat().resolvedOptions().timeZone : "UTC";
  const baseProfile: UserProfile = {
    uid: userId,
    email: fallback?.email || "",
    displayName: fallback?.displayName || "Patient User",
    timeZone: defaultTz || "UTC",
    emergencyContact: userId === "demo_patient_eleanor" ? "Sarah Vance" : "",
    emergencyPhone: userId === "demo_patient_eleanor" ? "+1 (555) 234-8910" : "",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    accountStatus: "ACTIVE",
  };

  if (userId.startsWith("demo_")) {
    if (typeof window === "undefined") return baseProfile;
    try {
      const raw = localStorage.getItem(`${DEMO_PROFILE_PREFIX}${userId}`);
      if (raw) {
        return { ...baseProfile, ...(JSON.parse(raw) as Partial<UserProfile>) };
      }
    } catch {
      // Ignore corrupt local profile
    }
    return baseProfile;
  }

  try {
    const snap = await getDoc(doc(db, "users", userId));
    if (!snap.exists()) return baseProfile;
    return { ...baseProfile, ...(snap.data() as Partial<UserProfile>), uid: userId };
  } catch (err) {
    console.warn("[settings] Failed reading user profile:", err);
    return baseProfile;
  }
}

export async function updateUserProfile(
  userId: string,
  input: UpdateProfileInput,
  email?: string
): Promise<UserProfile> {
  const nowIso = new Date().toISOString();
  const existing = await getUserProfile(userId, { email, displayName: input.displayName });

  const updated: UserProfile = {
    ...existing,
    displayName: input.displayName,
    timeZone: input.timeZone,
    emergencyContact: input.emergencyContact || "",
    emergencyPhone: input.emergencyPhone || "",
    updatedAt: nowIso,
  };

  if (userId.startsWith("demo_")) {
    if (typeof window !== "undefined") {
      localStorage.setItem(`${DEMO_PROFILE_PREFIX}${userId}`, JSON.stringify(updated));
    }
    await recordAuditEvent({
      actorUserId: userId,
      targetPatientId: userId,
      action: "PROFILE_UPDATED",
      recordType: "SETTINGS",
      summary: `Updated profile settings (timezone: ${input.timeZone}).`,
    });
    return updated;
  }

  await setDoc(
    doc(db, "users", userId),
    {
      uid: userId,
      email: email || existing.email,
      displayName: updated.displayName,
      timeZone: updated.timeZone,
      emergencyContact: updated.emergencyContact || "",
      emergencyPhone: updated.emergencyPhone || "",
      accountStatus: "ACTIVE",
      updatedAt: nowIso,
    },
    { merge: true }
  );

  await recordAuditEvent({
    actorUserId: userId,
    targetPatientId: userId,
    action: "PROFILE_UPDATED",
    recordType: "SETTINGS",
    summary: `Updated profile settings (timezone: ${input.timeZone}).`,
  });

  return updated;
}

export async function getNotificationPreferences(
  userId: string
): Promise<NotificationPreferences> {
  if (userId.startsWith("demo_")) {
    if (typeof window === "undefined") return DEFAULT_NOTIFICATION_PREFERENCES;
    try {
      const raw = localStorage.getItem(`${DEMO_NOTIF_PREFS_PREFIX}${userId}`);
      if (raw) {
        return {
          ...DEFAULT_NOTIFICATION_PREFERENCES,
          ...(JSON.parse(raw) as Partial<NotificationPreferences>),
        };
      }
    } catch {
      // Ignore corrupt stored preferences
    }
    return DEFAULT_NOTIFICATION_PREFERENCES;
  }

  try {
    const snap = await getDoc(doc(db, "users", userId, "notificationPreferences", "default"));
    if (!snap.exists()) return DEFAULT_NOTIFICATION_PREFERENCES;
    return {
      ...DEFAULT_NOTIFICATION_PREFERENCES,
      ...(snap.data() as Partial<NotificationPreferences>),
    };
  } catch (err) {
    console.warn("[settings] Failed reading notification preferences:", err);
    return DEFAULT_NOTIFICATION_PREFERENCES;
  }
}

export async function saveNotificationPreferences(
  userId: string,
  input: NotificationPreferencesInput
): Promise<NotificationPreferences> {
  const nowIso = new Date().toISOString();
  const existing = await getNotificationPreferences(userId);
  const payload: NotificationPreferences = {
    enableInApp: input.enableInApp,
    enableWebPush: input.enableWebPush,
    pushSubscription:
      input.pushSubscription !== undefined
        ? input.pushSubscription
        : existing.pushSubscription || null,
    reminderLeadMinutes: input.reminderLeadMinutes,
    missedDoseEscalationMinutes: input.missedDoseEscalationMinutes,
    notifyCaregiverOnMissed: input.notifyCaregiverOnMissed,
    quietHoursStart: input.quietHoursStart || null,
    quietHoursEnd: input.quietHoursEnd || null,
    privacyMaskContent: Boolean(input.privacyMaskContent),
    updatedAt: nowIso,
  };

  if (userId.startsWith("demo_")) {
    if (typeof window !== "undefined") {
      localStorage.setItem(`${DEMO_NOTIF_PREFS_PREFIX}${userId}`, JSON.stringify(payload));
    }
    await recordAuditEvent({
      actorUserId: userId,
      targetPatientId: userId,
      action: "NOTIFICATION_PREFS_UPDATED",
      recordType: "SETTINGS",
      summary: `Saved notification preferences (lead: ${payload.reminderLeadMinutes}m, caregiver escalation: ${
        payload.notifyCaregiverOnMissed ? "ON" : "OFF"
      }).`,
    });
    return payload;
  }

  await setDoc(
    doc(db, "users", userId, "notificationPreferences", "default"),
    payload,
    { merge: true }
  );

  await recordAuditEvent({
    actorUserId: userId,
    targetPatientId: userId,
    action: "NOTIFICATION_PREFS_UPDATED",
    recordType: "SETTINGS",
    summary: `Saved notification preferences (lead: ${payload.reminderLeadMinutes}m, caregiver escalation: ${
      payload.notifyCaregiverOnMissed ? "ON" : "OFF"
    }).`,
  });

  return payload;
}
