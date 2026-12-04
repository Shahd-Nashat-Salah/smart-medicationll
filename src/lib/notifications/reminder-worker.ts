import { getLocalDateString, generateDailySlots } from "@/lib/dates/timezone";
import { adminDb } from "@/lib/firebase/admin";
import type {
  CaregiverRelationship,
  DoseLog,
  Medication,
  MedicationSchedule,
  NotificationPreferences,
  UserNotification,
  UserProfile,
} from "@/types";

export interface PushSender {
  (subscription: Record<string, unknown>, payloadJson: string): Promise<void>;
}

export interface PlannedNotificationWrite {
  recipientUid: string;
  notificationId: string;
  payload: Omit<UserNotification, "id">;
  sendPush: boolean;
  pushSubscription: Record<string, unknown> | null;
  pushPayload?: {
    title: string;
    body: string;
    url: string;
    slotId: string;
  };
}

export interface PlannedMissedEventWrite {
  patientUserId: string;
  eventKey: string;
  slotId: string;
  medicationId: string;
  scheduleId: string;
  medicationName: string;
  scheduledTime: string;
  scheduledDate: string;
}

export function getLocalTimeHHMM(date: Date, timeZone?: string): string {
  try {
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: timeZone || "UTC",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).formatToParts(date);
    const hourRaw = parts.find((p) => p.type === "hour")?.value || "00";
    const minuteRaw = parts.find((p) => p.type === "minute")?.value || "00";
    return `${hourRaw === "24" ? "00" : hourRaw}:${minuteRaw}`;
  } catch {
    return `${String(date.getUTCHours()).padStart(2, "0")}:${String(
      date.getUTCMinutes()
    ).padStart(2, "0")}`;
  }
}

export function parseHHMMToMinutes(hhmm: string): number {
  const [hStr, mStr] = hhmm.split(":");
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return 0;
  return h * 60 + m;
}

export function isWithinQuietHours(
  currentMinutes: number,
  quietStart?: string | null,
  quietEnd?: string | null
): boolean {
  if (!quietStart || !quietEnd) return false;
  const start = parseHHMMToMinutes(quietStart);
  const end = parseHHMMToMinutes(quietEnd);
  if (start === end) return false;
  if (start > end) {
    // Overnight window, e.g. 22:00 -> 07:00
    return currentMinutes >= start || currentMinutes < end;
  }
  return currentMinutes >= start && currentMinutes < end;
}

/**
 * Pure deterministic evaluator for due reminders and missed-dose caregiver escalations.
 */
export function evaluatePatientReminderActions(params: {
  profile: UserProfile;
  prefs: NotificationPreferences;
  medications: Medication[];
  schedules: MedicationSchedule[];
  doseLogs: DoseLog[];
  activeCaregivers: CaregiverRelationship[];
  now: Date;
}): {
  localDate: string;
  notifications: PlannedNotificationWrite[];
  missedEvents: PlannedMissedEventWrite[];
} {
  const tz = params.profile.timeZone || "UTC";
  const localDate = getLocalDateString(params.now, tz);
  const localHHMM = getLocalTimeHHMM(params.now, tz);
  const currentMinutes = parseHHMMToMinutes(localHHMM);
  const quiet = isWithinQuietHours(
    currentMinutes,
    params.prefs.quietHoursStart,
    params.prefs.quietHoursEnd
  );

  const lead = params.prefs.reminderLeadMinutes ?? 15;
  const escalationAfter = params.prefs.missedDoseEscalationMinutes ?? 60;
  const slots = generateDailySlots(
    params.medications,
    params.schedules,
    localDate,
    params.doseLogs
  );

  const notifications: PlannedNotificationWrite[] = [];
  const missedEvents: PlannedMissedEventWrite[] = [];
  const nowIso = params.now.toISOString();

  for (const slot of slots) {
    if (slot.status === "TAKEN" || slot.status === "SKIPPED" || slot.status === "MISSED") {
      continue;
    }

    const schedMin = parseHHMMToMinutes(slot.scheduledTime);
    const diffMinutes = currentMinutes - schedMin;

    // 1. Overdue -> mark missed + escalate to authorized caregivers
    if (diffMinutes >= escalationAfter) {
      const eventKey = `${slot.medicationId}_${localDate}_${slot.scheduledTime.replace(":", "")}`;
      missedEvents.push({
        patientUserId: params.profile.uid,
        eventKey,
        slotId: slot.slotId,
        medicationId: slot.medicationId,
        scheduleId: slot.scheduleId,
        medicationName: slot.medicationName,
        scheduledTime: slot.scheduledTime,
        scheduledDate: localDate,
      });

      const title = params.prefs.privacyMaskContent
        ? "Missed Scheduled Dose"
        : `Missed Dose: ${slot.medicationName}`;
      const message = params.prefs.privacyMaskContent
        ? `A scheduled medication dose at ${slot.scheduledTime} was not logged within ${escalationAfter} minutes.`
        : `${slot.medicationName} (${slot.strength}) scheduled for ${slot.scheduledTime} was not logged within ${escalationAfter} minutes.`;

      notifications.push({
        recipientUid: params.profile.uid,
        notificationId: `missed_${slot.slotId}`,
        payload: {
          recipientUserId: params.profile.uid,
          patientUserId: params.profile.uid,
          patientName: params.profile.displayName,
          type: "MISSED_DOSE_ALERT",
          title,
          message,
          actionUrl: "/dashboard",
          read: false,
          createdAt: nowIso,
        },
        sendPush: Boolean(
          params.prefs.enableWebPush && params.prefs.pushSubscription && !quiet
        ),
        pushSubscription: params.prefs.pushSubscription || null,
        pushPayload: {
          title,
          body: message,
          url: "/dashboard",
          slotId: slot.slotId,
        },
      });

      if (params.prefs.notifyCaregiverOnMissed) {
        for (const cg of params.activeCaregivers) {
          if (
            cg.status === "ACTIVE" &&
            cg.permissions.includes("VIEW_DOSE_LOGS") &&
            cg.caregiverUserId
          ) {
            notifications.push({
              recipientUid: cg.caregiverUserId,
              notificationId: `cg_missed_${slot.slotId}_${cg.caregiverUserId}`,
              payload: {
                recipientUserId: cg.caregiverUserId,
                patientUserId: params.profile.uid,
                patientName: params.profile.displayName,
                type: "MISSED_DOSE_ALERT",
                title: `Caregiver Alert: Missed Dose for ${params.profile.displayName}`,
                message: `${params.profile.displayName} missed ${slot.medicationName} (${slot.strength}) scheduled at ${slot.scheduledTime}.`,
                actionUrl: "/dashboard",
                read: false,
                createdAt: nowIso,
              },
              sendPush: false,
              pushSubscription: null,
            });
          }
        }
      }
      continue;
    }

    // 2. Due reminder window: [scheduledTime - leadMinutes, scheduledTime + escalationAfter)
    if (diffMinutes >= -lead && (params.prefs.enableInApp || params.prefs.enableWebPush)) {
      const title = params.prefs.privacyMaskContent
        ? "Medication Reminder"
        : `Time for ${slot.medicationName} (${slot.strength})`;
      const message = params.prefs.privacyMaskContent
        ? `Scheduled dose due at ${slot.scheduledTime}. Open SmartMed to confirm.`
        : `Scheduled dose (${slot.dosageQuantity}) due at ${slot.scheduledTime}.`;

      notifications.push({
        recipientUid: params.profile.uid,
        notificationId: `due_${slot.slotId}`,
        payload: {
          recipientUserId: params.profile.uid,
          patientUserId: params.profile.uid,
          patientName: params.profile.displayName,
          type: "DOSE_REMINDER",
          title,
          message,
          actionUrl: "/dashboard",
          read: false,
          createdAt: nowIso,
        },
        sendPush: Boolean(
          params.prefs.enableWebPush && params.prefs.pushSubscription && !quiet
        ),
        pushSubscription: params.prefs.pushSubscription || null,
        pushPayload: {
          title,
          body: message,
          url: "/dashboard",
          slotId: slot.slotId,
        },
      });
    }
  }

  return { localDate, notifications, missedEvents };
}

async function defaultPushSender(
  subscription: Record<string, unknown>,
  payloadJson: string
): Promise<void> {
  const pubKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privKey = process.env.VAPID_PRIVATE_KEY;
  if (!pubKey || !privKey) return;

  const webpush = await import("web-push");
  webpush.setVapidDetails(
    process.env.VAPID_SUBJECT || "mailto:support@smartmed.local",
    pubKey,
    privKey
  );
  await webpush.sendNotification(
    subscription as unknown as import("web-push").PushSubscription,
    payloadJson
  );
}

/**
 * Dispatches scheduled dose reminders and missed-dose caregiver escalations across active patients.
 */
export async function runReminderDispatchJob(options?: {
  now?: Date;
  pushSender?: PushSender;
}): Promise<{
  processedUsers: number;
  notificationsCreated: number;
  missedEventsUpdated: number;
  webPushesSent: number;
}> {
  const now = options?.now || new Date();
  const pushSender = options?.pushSender || defaultPushSender;
  const pushConfigured = Boolean(
    options?.pushSender ||
      (process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY)
  );

  const usersSnap = await adminDb
    .collection("users")
    .where("accountStatus", "==", "ACTIVE")
    .get();

  let processedUsers = 0;
  let notificationsCreated = 0;
  let missedEventsUpdated = 0;
  let webPushesSent = 0;

  for (const userDoc of usersSnap.docs) {
    processedUsers++;
    const uid = userDoc.id;
    const profile = {
      uid,
      ...(userDoc.data() as Omit<UserProfile, "uid">),
    };
    const tz = profile.timeZone || "UTC";
    const localDate = getLocalDateString(now, tz);

    const [prefsSnap, medsSnap, schedSnap, logsSnap, cgSnap] = await Promise.all([
      adminDb
        .collection("users")
        .doc(uid)
        .collection("notificationPreferences")
        .doc("default")
        .get(),
      adminDb.collection("users").doc(uid).collection("medications").get(),
      adminDb.collection("users").doc(uid).collection("schedules").get(),
      adminDb
        .collection("users")
        .doc(uid)
        .collection("doseLogs")
        .where("scheduledDate", "==", localDate)
        .get(),
      adminDb
        .collection("caregiverRelationships")
        .where("patientUserId", "==", uid)
        .where("status", "==", "ACTIVE")
        .get(),
    ]);

    const prefs: NotificationPreferences = {
      enableInApp: true,
      enableWebPush: false,
      pushSubscription: null,
      reminderLeadMinutes: 15,
      missedDoseEscalationMinutes: 60,
      notifyCaregiverOnMissed: true,
      quietHoursStart: "22:00",
      quietHoursEnd: "07:00",
      privacyMaskContent: false,
      ...(prefsSnap.exists ? (prefsSnap.data() as Partial<NotificationPreferences>) : {}),
    };

    const plan = evaluatePatientReminderActions({
      profile,
      prefs,
      medications: medsSnap.docs.map((d: { id: string; data: () => unknown }) => ({
        id: d.id,
        ...(d.data() as Omit<Medication, "id">),
      })),
      schedules: schedSnap.docs.map((d: { id: string; data: () => unknown }) => ({
        id: d.id,
        ...(d.data() as Omit<MedicationSchedule, "id">),
      })),
      doseLogs: logsSnap.docs.map((d: { id: string; data: () => unknown }) => ({
        id: d.id,
        ...(d.data() as Omit<DoseLog, "id">),
      })),
      activeCaregivers: cgSnap.docs.map((d: { id: string; data: () => unknown }) => ({
        id: d.id,
        ...(d.data() as Omit<CaregiverRelationship, "id">),
      })),
      now,
    });

    for (const missed of plan.missedEvents) {
      const eventRef = adminDb
        .collection("users")
        .doc(missed.patientUserId)
        .collection("doseEvents")
        .doc(missed.eventKey);
      await eventRef.set(
        {
          userId: missed.patientUserId,
          medicationId: missed.medicationId,
          scheduleId: missed.scheduleId,
          medicationName: missed.medicationName,
          scheduledDate: missed.scheduledDate,
          scheduledTime: missed.scheduledTime,
          status: "MISSED",
          updatedAt: now.toISOString(),
        },
        { merge: true }
      );
      missedEventsUpdated++;
    }

    for (const notif of plan.notifications) {
      const notifRef = adminDb
        .collection("users")
        .doc(notif.recipientUid)
        .collection("notifications")
        .doc(notif.notificationId);
      const existing = await notifRef.get();
      if (existing.exists) continue; // Deduplicated: already notified for this slot

      await notifRef.set(notif.payload);
      notificationsCreated++;

      if (notif.sendPush && notif.pushSubscription && notif.pushPayload && pushConfigured) {
        try {
          await pushSender(notif.pushSubscription, JSON.stringify(notif.pushPayload));
          webPushesSent++;
        } catch (pushErr) {
          console.warn("[reminders] Web Push delivery error:", pushErr);
        }
      }
    }
  }

  return {
    processedUsers,
    notificationsCreated,
    missedEventsUpdated,
    webPushesSent,
  };
}
