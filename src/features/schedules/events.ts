/**
 * Persistent Daily DoseEvent Synchronization, Overdue Detection & Caregiver Alerts
 * Smart Medication Adherence Platform (FR-04, FR-05)
 */

import {
  collection,
  doc,
  getDocs,
  setDoc,
  updateDoc,
  query,
  where,
  orderBy,
  limit,
} from "firebase/firestore";
import { db } from "@/lib/firebase/client";
import { generateDailySlots } from "@/lib/dates/timezone";
import type {
  CaregiverRelationship,
  DoseEvent,
  DoseLog,
  Medication,
  MedicationSchedule,
  NotificationPreferences,
  UserNotification,
} from "@/types";

const DEMO_DOSE_EVENTS_KEY = "smart_med_demo_dose_events";
const DEMO_NOTIFICATIONS_KEY = "smart_med_demo_notifications";

const INITIAL_DEMO_NOTIFICATIONS: UserNotification[] = [
  {
    id: "notif_demo_1",
    recipientUserId: "demo_caregiver_sarah",
    patientUserId: "demo_patient_eleanor",
    patientName: "Eleanor Vance",
    type: "DOSE_REMINDER",
    title: "Caregiver Monitoring Active",
    message: "Daily adherence schedule synced for Eleanor Vance.",
    read: false,
    createdAt: new Date(Date.now() - 3600 * 1000).toISOString(),
    actionUrl: "/dashboard",
  },
];

function getDemoEventsStore(): DoseEvent[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(DEMO_DOSE_EVENTS_KEY);
    return raw ? (JSON.parse(raw) as DoseEvent[]) : [];
  } catch {
    return [];
  }
}

function saveDemoEventsStore(events: DoseEvent[]) {
  if (typeof window !== "undefined") {
    localStorage.setItem(DEMO_DOSE_EVENTS_KEY, JSON.stringify(events.slice(0, 300)));
  }
}

function getDemoNotificationsStore(): UserNotification[] {
  if (typeof window === "undefined") return INITIAL_DEMO_NOTIFICATIONS;
  try {
    const raw = localStorage.getItem(DEMO_NOTIFICATIONS_KEY);
    if (!raw) {
      localStorage.setItem(DEMO_NOTIFICATIONS_KEY, JSON.stringify(INITIAL_DEMO_NOTIFICATIONS));
      return INITIAL_DEMO_NOTIFICATIONS;
    }
    return JSON.parse(raw) as UserNotification[];
  } catch {
    return INITIAL_DEMO_NOTIFICATIONS;
  }
}

function saveDemoNotificationsStore(notifications: UserNotification[]) {
  if (typeof window !== "undefined") {
    localStorage.setItem(DEMO_NOTIFICATIONS_KEY, JSON.stringify(notifications.slice(0, 100)));
  }
}

function toLocalDateAndMinutes(date: Date, timeZone: string): { localDate: string; minutesNow: number } {
  try {
    const fmt = new Intl.DateTimeFormat("en-CA", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });
    const parts = fmt.formatToParts(date);
    const get = (t: string) => parts.find((p) => p.type === t)?.value || "00";
    const localDate = `${get("year")}-${get("month")}-${get("day")}`;
    const hour = Number(get("hour")) % 24;
    const min = Number(get("minute"));
    return { localDate, minutesNow: hour * 60 + min };
  } catch {
    const iso = date.toISOString();
    return {
      localDate: iso.split("T")[0],
      minutesNow: date.getUTCHours() * 60 + date.getUTCMinutes(),
    };
  }
}

/**
 * Generates persistent DoseEvent entries for the day, marks overdue unlogged doses as
 * UNCONFIRMED or MISSED, and dispatches caregiver escalation notifications when enabled.
 */
export async function syncDailyDoseEvents(params: {
  patientUserId: string;
  patientName: string;
  medications: Medication[];
  schedules: MedicationSchedule[];
  doseLogs: DoseLog[];
  preferences: NotificationPreferences;
  caregivers: CaregiverRelationship[];
  timeZone?: string;
  now?: Date;
}): Promise<{ events: DoseEvent[]; overdueEvents: DoseEvent[] }> {
  const now = params.now || new Date();
  const tz = params.timeZone || Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  const { localDate, minutesNow } = toLocalDateAndMinutes(now, tz);
  const slots = generateDailySlots(
    params.medications,
    params.schedules,
    localDate,
    params.doseLogs
  );

  const isDemo = params.patientUserId.startsWith("demo_");
  const existingEvents = isDemo
    ? getDemoEventsStore()
    : await getDocs(
        query(
          collection(db, "users", params.patientUserId, "doseEvents"),
          where("scheduledDate", "==", localDate)
        )
      )
        .then((s) => s.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<DoseEvent, "id">) })))
        .catch(() => [] as DoseEvent[]);

  const existingMap = new Map(existingEvents.map((e) => [e.id, e]));
  const escalationThreshold = params.preferences.missedDoseEscalationMinutes || 60;
  const syncedToday: DoseEvent[] = [];
  const overdueEvents: DoseEvent[] = [];

  for (const slot of slots) {
    const timeKey = slot.scheduledTime.replace(/[^a-zA-Z0-9]/g, "");
    const eventId = `dose_${params.patientUserId}_${slot.medicationId}_${localDate}_${timeKey}`;
    const [hh, mm] = slot.scheduledTime.split(":").map(Number);
    const slotMinutes = (hh || 0) * 60 + (mm || 0);
    const prev = existingMap.get(eventId);

    let derivedStatus: DoseEvent["status"] = slot.status || "PENDING";
    if (derivedStatus === "PENDING") {
      const elapsed = minutesNow - slotMinutes;
      if (elapsed >= 240) {
        derivedStatus = "MISSED";
      } else if (elapsed >= escalationThreshold) {
        derivedStatus = "UNCONFIRMED";
      }
    }

    const shouldEscalate =
      (derivedStatus === "UNCONFIRMED" || derivedStatus === "MISSED") &&
      params.preferences.notifyCaregiverOnMissed &&
      !prev?.escalatedToCaregiver;

    const eventRecord: DoseEvent = {
      id: eventId,
      userId: params.patientUserId,
      medicationId: slot.medicationId,
      scheduleId: slot.scheduleId,
      medicationName: slot.medicationName,
      strength: slot.strength,
      dosageQuantity: slot.dosageQuantity,
      scheduledDate: localDate,
      scheduledTime: slot.scheduledTime,
      scheduledAtUtc: slot.scheduledDateTime,
      status: derivedStatus,
      reminderSent: prev?.reminderSent || minutesNow >= slotMinutes - (params.preferences.reminderLeadMinutes || 15),
      escalatedToCaregiver: Boolean(prev?.escalatedToCaregiver || shouldEscalate),
      updatedAt: now.toISOString(),
    };

    syncedToday.push(eventRecord);
    if (derivedStatus === "UNCONFIRMED" || derivedStatus === "MISSED") {
      overdueEvents.push(eventRecord);
    }

    if (!isDemo) {
      const needsWrite =
        !prev ||
        prev.status !== eventRecord.status ||
        prev.escalatedToCaregiver !== eventRecord.escalatedToCaregiver;
      if (needsWrite) {
        await setDoc(doc(db, "users", params.patientUserId, "doseEvents", eventId), eventRecord, {
          merge: true,
        }).catch(() => {});
      }
    }

    if (shouldEscalate) {
      const activeCaregivers = params.caregivers.filter((c) => c.status === "ACTIVE");
      for (const cg of activeCaregivers) {
        const notifId = `missed_${eventId}_${cg.caregiverUserId}`;
        const messageText = params.preferences.privacyMaskContent
          ? `${params.patientName} has an unconfirmed scheduled dose (${slot.scheduledTime}).`
          : `${params.patientName} missed or has not confirmed ${slot.medicationName} (${slot.strength}) scheduled for ${slot.scheduledTime}.`;

        await createNotification({
          id: notifId,
          recipientUserId: cg.caregiverUserId,
          patientUserId: params.patientUserId,
          patientName: params.patientName,
          type: "MISSED_DOSE_ALERT",
          title: `Unconfirmed Dose Alert (${slot.scheduledTime})`,
          message: messageText,
          actionUrl: "/dashboard",
        });
      }
    }
  }

  if (isDemo) {
    const merged = [
      ...syncedToday,
      ...existingEvents.filter((e) => !syncedToday.some((s) => s.id === e.id)),
    ];
    saveDemoEventsStore(merged);
  }

  return { events: syncedToday, overdueEvents };
}

export async function createNotification(
  input: Omit<UserNotification, "read" | "createdAt"> & { id?: string }
): Promise<void> {
  const notifId = input.id || `notif_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const record: UserNotification = {
    id: notifId,
    recipientUserId: input.recipientUserId,
    patientUserId: input.patientUserId,
    patientName: input.patientName,
    type: input.type,
    title: input.title,
    message: input.message,
    read: false,
    createdAt: new Date().toISOString(),
    actionUrl: input.actionUrl,
  };

  if (input.recipientUserId.startsWith("demo_") || input.patientUserId.startsWith("demo_")) {
    const list = getDemoNotificationsStore();
    if (!list.some((n) => n.id === notifId)) {
      saveDemoNotificationsStore([record, ...list]);
    }
    return;
  }

  try {
    await setDoc(doc(db, "users", input.recipientUserId, "notifications", notifId), record, {
      merge: true,
    });
  } catch (err) {
    console.warn("[notifications] Failed writing notification:", err);
  }
}

export async function getNotificationsForUser(userId: string): Promise<UserNotification[]> {
  if (userId.startsWith("demo_")) {
    return getDemoNotificationsStore().filter(
      (n) => n.recipientUserId === userId || n.patientUserId === userId
    );
  }

  try {
    const q = query(
      collection(db, "users", userId, "notifications"),
      orderBy("createdAt", "desc"),
      limit(30)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<UserNotification, "id">) }));
  } catch {
    return [];
  }
}

export async function markNotificationRead(userId: string, notificationId: string): Promise<void> {
  if (userId.startsWith("demo_")) {
    const list = getDemoNotificationsStore();
    const idx = list.findIndex((n) => n.id === notificationId);
    if (idx !== -1) {
      list[idx].read = true;
      saveDemoNotificationsStore(list);
    }
    return;
  }

  try {
    await updateDoc(doc(db, "users", userId, "notifications", notificationId), { read: true });
  } catch {
    // Ignore errors when notification no longer exists
  }
}
