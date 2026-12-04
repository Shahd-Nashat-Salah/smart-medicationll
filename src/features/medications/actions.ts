/**
 * Medication Data Access & Actions
 * Smart Medication Adherence Platform
 */

import {
  collection,
  doc,
  getDocs,
  getDoc,
  addDoc,
  updateDoc,
  query,
  where,
  orderBy,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "@/lib/firebase/client";
import { Medication, MedicationSchedule, MedicationStatus } from "@/types";
import { CreateMedicationInput, UpdateMedicationInput } from "@/lib/validation/schemas";
import { inferActiveIngredientFromName } from "@/lib/catalog/medicine-catalog";
import { recordAuditEvent } from "@/lib/audit/logger";

// In-memory synthetic demo store for Eleanor Vance (Offline/Demo Mode)
const INITIAL_DEMO_MEDICATIONS: Medication[] = [
  {
    id: "med_metformin_01",
    userId: "demo_patient_eleanor",
    name: "Metformin HCl",
    form: "TABLET",
    strength: "500 mg",
    instructions: "Take 1 tablet twice daily with morning and evening meals.",
    prescribedBy: "Dr. Evelyn Reed, MD",
    rxNumber: "RX-8849201",
    colorTag: "#0f766e",
    status: "ACTIVE",
    startDate: "2026-01-01",
    createdAt: "2026-01-01T08:00:00Z",
    updatedAt: "2026-10-15T10:00:00Z",
  },
  {
    id: "med_lisinopril_02",
    userId: "demo_patient_eleanor",
    name: "Lisinopril",
    form: "TABLET",
    strength: "10 mg",
    instructions: "Take 1 tablet once daily in the morning.",
    prescribedBy: "Dr. Evelyn Reed, MD",
    rxNumber: "RX-4491023",
    colorTag: "#2563eb",
    status: "ACTIVE",
    startDate: "2026-02-15",
    createdAt: "2026-02-15T09:00:00Z",
    updatedAt: "2026-09-20T14:00:00Z",
  },
  {
    id: "med_atorvastatin_03",
    userId: "demo_patient_eleanor",
    name: "Atorvastatin Calcium",
    form: "TABLET",
    strength: "20 mg",
    instructions: "Take 1 tablet at bedtime.",
    prescribedBy: "Dr. Evelyn Reed, MD",
    rxNumber: "RX-7731920",
    colorTag: "#7c3aed",
    status: "ACTIVE",
    startDate: "2026-03-01",
    createdAt: "2026-03-01T20:00:00Z",
    updatedAt: "2026-10-01T12:00:00Z",
  },
];

const INITIAL_DEMO_SCHEDULES: MedicationSchedule[] = [
  {
    id: "sched_metformin_01",
    userId: "demo_patient_eleanor",
    medicationId: "med_metformin_01",
    medicationName: "Metformin HCl",
    frequencyType: "DAILY",
    doseTimes: ["08:00", "20:00"],
    dosageQuantity: "1 tablet",
    timeZone: "America/New_York",
    active: true,
    createdAt: "2026-01-01T08:00:00Z",
    updatedAt: "2026-01-01T08:00:00Z",
  },
  {
    id: "sched_lisinopril_02",
    userId: "demo_patient_eleanor",
    medicationId: "med_lisinopril_02",
    medicationName: "Lisinopril",
    frequencyType: "DAILY",
    doseTimes: ["08:00"],
    dosageQuantity: "1 tablet",
    timeZone: "America/New_York",
    active: true,
    createdAt: "2026-02-15T09:00:00Z",
    updatedAt: "2026-02-15T09:00:00Z",
  },
  {
    id: "sched_atorvastatin_03",
    userId: "demo_patient_eleanor",
    medicationId: "med_atorvastatin_03",
    medicationName: "Atorvastatin Calcium",
    frequencyType: "DAILY",
    doseTimes: ["21:00"],
    dosageQuantity: "1 tablet",
    timeZone: "America/New_York",
    active: true,
    createdAt: "2026-03-01T20:00:00Z",
    updatedAt: "2026-03-01T20:00:00Z",
  },
];

function getDemoStore() {
  if (typeof window === "undefined") {
    return { meds: INITIAL_DEMO_MEDICATIONS, scheds: INITIAL_DEMO_SCHEDULES };
  }
  const storedMeds = localStorage.getItem("smart_med_demo_medications");
  const storedScheds = localStorage.getItem("smart_med_demo_schedules");
  return {
    meds: storedMeds ? JSON.parse(storedMeds) : INITIAL_DEMO_MEDICATIONS,
    scheds: storedScheds ? JSON.parse(storedScheds) : INITIAL_DEMO_SCHEDULES,
  };
}

function saveDemoStore(meds: Medication[], scheds: MedicationSchedule[]) {
  if (typeof window !== "undefined") {
    localStorage.setItem("smart_med_demo_medications", JSON.stringify(meds));
    localStorage.setItem("smart_med_demo_schedules", JSON.stringify(scheds));
  }
}

export async function getMedications(userId: string): Promise<Medication[]> {
  if (userId.startsWith("demo_")) {
    const { meds } = getDemoStore();
    return meds.filter((m: Medication) => m.userId === userId || userId === "demo_caregiver_sarah");
  }

  try {
    const colRef = collection(db, "users", userId, "medications");
    const snap = await getDocs(query(colRef, orderBy("startDate", "desc")));
    return snap.docs.map((d: any) => ({ id: d.id, ...(d.data() as Omit<Medication, "id">) }));
  } catch (err) {
    console.error("Error fetching medications from Firestore:", err);
    return [];
  }
}

export async function getMedicationById(
  userId: string,
  medicationId: string
): Promise<Medication | null> {
  if (userId.startsWith("demo_")) {
    const { meds } = getDemoStore();
    return meds.find((m: Medication) => m.id === medicationId) || null;
  }

  try {
    const snap = await getDoc(doc(db, "users", userId, "medications", medicationId));
    if (!snap.exists()) return null;
    return { id: snap.id, ...(snap.data() as Omit<Medication, "id">) };
  } catch (err) {
    console.error("Error fetching medication by id:", err);
    return null;
  }
}

export async function getSchedules(userId: string): Promise<MedicationSchedule[]> {
  if (userId.startsWith("demo_")) {
    const { scheds } = getDemoStore();
    return scheds.filter((s: MedicationSchedule) => s.userId === userId || userId === "demo_caregiver_sarah");
  }

  try {
    const colRef = collection(db, "users", userId, "schedules");
    const snap = await getDocs(colRef);
    return snap.docs.map((d: any) => ({ id: d.id, ...(d.data() as Omit<MedicationSchedule, "id">) }));
  } catch (err) {
    console.error("Error fetching schedules from Firestore:", err);
    return [];
  }
}

export async function createMedication(
  userId: string,
  input: CreateMedicationInput
): Promise<{ medicationId: string; scheduleId?: string }> {
  const canonicalIngredient =
    input.activeIngredient?.trim() || inferActiveIngredientFromName(input.name) || undefined;
  const entrySource = input.sourceOfEntry || "MANUAL";

  if (userId.startsWith("demo_")) {
    const { meds, scheds } = getDemoStore();
    const newMedId = `med_${Date.now()}`;
    const newMed: Medication = {
      id: newMedId,
      userId,
      name: input.name,
      activeIngredient: canonicalIngredient,
      catalogId: input.catalogId,
      releaseType: input.releaseType,
      form: input.form,
      strength: input.strength,
      instructions: input.instructions,
      prescribedBy: input.prescribedBy,
      rxNumber: input.rxNumber,
      sourceOfEntry: entrySource,
      packageImageUrl: input.packageImageUrl,
      colorTag: input.colorTag || "#0f766e",
      status: "ACTIVE",
      startDate: input.startDate,
      endDate: input.endDate || null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    meds.push(newMed);

    let createdScheduleId: string | undefined;
    if (input.schedule) {
      createdScheduleId = `sched_${Date.now()}`;
      const newSched: MedicationSchedule = {
        id: createdScheduleId,
        userId,
        medicationId: newMedId,
        medicationName: input.name,
        frequencyType: input.schedule.frequencyType,
        daysOfWeek: input.schedule.daysOfWeek,
        intervalDays: input.schedule.intervalDays,
        doseTimes: input.schedule.doseTimes,
        dosageQuantity: input.schedule.dosageQuantity,
        timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
        active: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      scheds.push(newSched);
    }
    saveDemoStore(meds, scheds);
    await recordAuditEvent({
      actorUserId: userId,
      targetPatientId: userId,
      action: "MEDICATION_CREATED",
      recordType: "MEDICATION",
      recordId: newMedId,
      summary: `Added ${input.name} (${input.strength}) via ${entrySource}.`,
    });
    return { medicationId: newMedId, scheduleId: createdScheduleId };
  }

  // Firestore write
  const medRef = await addDoc(collection(db, "users", userId, "medications"), {
    userId,
    name: input.name,
    activeIngredient: canonicalIngredient || "",
    catalogId: input.catalogId || null,
    releaseType: input.releaseType || null,
    form: input.form,
    strength: input.strength,
    instructions: input.instructions || "",
    prescribedBy: input.prescribedBy || "",
    rxNumber: input.rxNumber || "",
    sourceOfEntry: entrySource,
    packageImageUrl: input.packageImageUrl || null,
    colorTag: input.colorTag || "#0f766e",
    status: "ACTIVE",
    startDate: input.startDate,
    endDate: input.endDate || null,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  let scheduleId: string | undefined;
  if (input.schedule) {
    const schedRef = await addDoc(collection(db, "users", userId, "schedules"), {
      userId,
      medicationId: medRef.id,
      medicationName: input.name,
      frequencyType: input.schedule.frequencyType,
      daysOfWeek: input.schedule.daysOfWeek || [],
      intervalDays: input.schedule.intervalDays || 1,
      doseTimes: input.schedule.doseTimes,
      dosageQuantity: input.schedule.dosageQuantity,
      timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
      active: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    scheduleId = schedRef.id;
  }

  await recordAuditEvent({
    actorUserId: userId,
    targetPatientId: userId,
    action: "MEDICATION_CREATED",
    recordType: "MEDICATION",
    recordId: medRef.id,
    summary: `Added ${input.name} (${input.strength}) via ${entrySource}.`,
  });

  return { medicationId: medRef.id, scheduleId };
}

export async function updateMedication(
  userId: string,
  input: UpdateMedicationInput
): Promise<void> {
  const { id, schedule, ...medUpdates } = input;
  const resolvedIngredient =
    medUpdates.activeIngredient?.trim() ||
    (medUpdates.name ? inferActiveIngredientFromName(medUpdates.name) : undefined);

  if (userId.startsWith("demo_")) {
    const { meds, scheds } = getDemoStore();
    const index = meds.findIndex((m: Medication) => m.id === id);
    if (index === -1) {
      throw new Error("Medication not found");
    }

    meds[index] = {
      ...meds[index],
      ...(medUpdates.name !== undefined ? { name: medUpdates.name } : {}),
      ...(resolvedIngredient !== undefined ? { activeIngredient: resolvedIngredient } : {}),
      ...(medUpdates.catalogId !== undefined ? { catalogId: medUpdates.catalogId } : {}),
      ...(medUpdates.releaseType !== undefined ? { releaseType: medUpdates.releaseType } : {}),
      ...(medUpdates.form !== undefined ? { form: medUpdates.form } : {}),
      ...(medUpdates.strength !== undefined ? { strength: medUpdates.strength } : {}),
      ...(medUpdates.instructions !== undefined ? { instructions: medUpdates.instructions } : {}),
      ...(medUpdates.prescribedBy !== undefined ? { prescribedBy: medUpdates.prescribedBy } : {}),
      ...(medUpdates.rxNumber !== undefined ? { rxNumber: medUpdates.rxNumber } : {}),
      ...(medUpdates.colorTag !== undefined ? { colorTag: medUpdates.colorTag } : {}),
      ...(medUpdates.startDate !== undefined ? { startDate: medUpdates.startDate } : {}),
      ...(medUpdates.endDate !== undefined ? { endDate: medUpdates.endDate } : {}),
      ...(medUpdates.status !== undefined ? { status: medUpdates.status } : {}),
      updatedAt: new Date().toISOString(),
    };

    if (schedule) {
      const schedIdx = scheds.findIndex((s: MedicationSchedule) => s.medicationId === id);
      if (schedIdx !== -1) {
        scheds[schedIdx] = {
          ...scheds[schedIdx],
          medicationName: meds[index].name,
          frequencyType: schedule.frequencyType,
          daysOfWeek: schedule.daysOfWeek || [],
          intervalDays: schedule.intervalDays || 1,
          doseTimes: schedule.doseTimes,
          dosageQuantity: schedule.dosageQuantity,
          active: meds[index].status === "ACTIVE",
          updatedAt: new Date().toISOString(),
        };
      } else {
        scheds.push({
          id: `sched_${Date.now()}`,
          userId,
          medicationId: id,
          medicationName: meds[index].name,
          frequencyType: schedule.frequencyType,
          daysOfWeek: schedule.daysOfWeek || [],
          intervalDays: schedule.intervalDays || 1,
          doseTimes: schedule.doseTimes,
          dosageQuantity: schedule.dosageQuantity,
          timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
          active: meds[index].status === "ACTIVE",
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        });
      }
    } else if (medUpdates.status !== undefined) {
      scheds.forEach((s: MedicationSchedule) => {
        if (s.medicationId === id) {
          s.active = medUpdates.status === "ACTIVE";
          s.updatedAt = new Date().toISOString();
        }
      });
    }

    saveDemoStore(meds, scheds);
    await recordAuditEvent({
      actorUserId: userId,
      targetPatientId: userId,
      action: "MEDICATION_UPDATED",
      recordType: "MEDICATION",
      recordId: id,
      summary: `Updated medication ${meds[index].name}.`,
    });
    return;
  }

  const updatePayload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (medUpdates.name !== undefined) updatePayload.name = medUpdates.name;
  if (resolvedIngredient !== undefined) updatePayload.activeIngredient = resolvedIngredient;
  if (medUpdates.catalogId !== undefined) updatePayload.catalogId = medUpdates.catalogId || null;
  if (medUpdates.releaseType !== undefined) updatePayload.releaseType = medUpdates.releaseType || null;
  if (medUpdates.form !== undefined) updatePayload.form = medUpdates.form;
  if (medUpdates.strength !== undefined) updatePayload.strength = medUpdates.strength;
  if (medUpdates.instructions !== undefined) updatePayload.instructions = medUpdates.instructions || "";
  if (medUpdates.prescribedBy !== undefined) updatePayload.prescribedBy = medUpdates.prescribedBy || "";
  if (medUpdates.rxNumber !== undefined) updatePayload.rxNumber = medUpdates.rxNumber || "";
  if (medUpdates.colorTag !== undefined) updatePayload.colorTag = medUpdates.colorTag;
  if (medUpdates.startDate !== undefined) updatePayload.startDate = medUpdates.startDate;
  if (medUpdates.endDate !== undefined) updatePayload.endDate = medUpdates.endDate || null;
  if (medUpdates.status !== undefined) updatePayload.status = medUpdates.status;

  await updateDoc(doc(db, "users", userId, "medications", id), updatePayload);

  if (schedule) {
    const schedSnap = await getDocs(
      query(collection(db, "users", userId, "schedules"), where("medicationId", "==", id))
    );
    const activeState = medUpdates.status ? medUpdates.status === "ACTIVE" : true;
    if (!schedSnap.empty) {
      await updateDoc(schedSnap.docs[0].ref, {
        ...(medUpdates.name ? { medicationName: medUpdates.name } : {}),
        frequencyType: schedule.frequencyType,
        daysOfWeek: schedule.daysOfWeek || [],
        intervalDays: schedule.intervalDays || 1,
        doseTimes: schedule.doseTimes,
        dosageQuantity: schedule.dosageQuantity,
        active: activeState,
        updatedAt: serverTimestamp(),
      });
    } else {
      await addDoc(collection(db, "users", userId, "schedules"), {
        userId,
        medicationId: id,
        medicationName: medUpdates.name || "Medication",
        frequencyType: schedule.frequencyType,
        daysOfWeek: schedule.daysOfWeek || [],
        intervalDays: schedule.intervalDays || 1,
        doseTimes: schedule.doseTimes,
        dosageQuantity: schedule.dosageQuantity,
        timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
        active: activeState,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } else if (medUpdates.status !== undefined) {
    const schedSnap = await getDocs(
      query(collection(db, "users", userId, "schedules"), where("medicationId", "==", id))
    );
    const activeState = medUpdates.status === "ACTIVE";
    for (const sDoc of schedSnap.docs) {
      await updateDoc(sDoc.ref, {
        ...(medUpdates.name ? { medicationName: medUpdates.name } : {}),
        active: activeState,
        updatedAt: serverTimestamp(),
      });
    }
  }

  await recordAuditEvent({
    actorUserId: userId,
    targetPatientId: userId,
    action: "MEDICATION_UPDATED",
    recordType: "MEDICATION",
    recordId: id,
    summary: `Updated medication record ${medUpdates.name || id}.`,
  });
}

export async function updateMedicationStatus(
  userId: string,
  medicationId: string,
  status: MedicationStatus
): Promise<void> {
  if (userId.startsWith("demo_")) {
    const { meds, scheds } = getDemoStore();
    const index = meds.findIndex((m: Medication) => m.id === medicationId);
    if (index !== -1) {
      meds[index].status = status;
      meds[index].updatedAt = new Date().toISOString();
      scheds.forEach((s: MedicationSchedule) => {
        if (s.medicationId === medicationId) {
          s.active = status === "ACTIVE";
          s.updatedAt = new Date().toISOString();
        }
      });
      saveDemoStore(meds, scheds);
      await recordAuditEvent({
        actorUserId: userId,
        targetPatientId: userId,
        action: "MEDICATION_STATUS_CHANGED",
        recordType: "MEDICATION",
        recordId: medicationId,
        summary: `Changed ${meds[index].name} status to ${status}.`,
      });
    }
    return;
  }

  await updateDoc(doc(db, "users", userId, "medications", medicationId), {
    status,
    updatedAt: serverTimestamp(),
  });

  const schedSnap = await getDocs(
    query(collection(db, "users", userId, "schedules"), where("medicationId", "==", medicationId))
  );
  for (const sDoc of schedSnap.docs) {
    await updateDoc(sDoc.ref, {
      active: status === "ACTIVE",
      updatedAt: serverTimestamp(),
    });
  }

  await recordAuditEvent({
    actorUserId: userId,
    targetPatientId: userId,
    action: "MEDICATION_STATUS_CHANGED",
    recordType: "MEDICATION",
    recordId: medicationId,
    summary: `Changed medication status to ${status}.`,
  });
}

/**
 * Seeds starter clinical prescriptions directly into the user's real Cloud Firestore database.
 * This allows real users to test live adherence features immediately without manual typing.
 */
export async function seedStarterMedications(userId: string): Promise<void> {
  const starterMeds: CreateMedicationInput[] = [
    {
      name: "Metformin HCl",
      activeIngredient: "Metformin",
      form: "TABLET",
      strength: "500 mg",
      instructions: "Take 1 tablet twice daily with morning and evening meals.",
      prescribedBy: "Dr. Evelyn Reed, MD",
      rxNumber: "RX-8849201",
      colorTag: "#0f766e",
      sourceOfEntry: "CATALOG",
      startDate: new Date().toISOString().split("T")[0],
      schedule: {
        frequencyType: "DAILY",
        doseTimes: ["08:00", "20:00"],
        dosageQuantity: "1 tablet",
      },
    },
    {
      name: "Lisinopril",
      activeIngredient: "Lisinopril",
      form: "TABLET",
      strength: "10 mg",
      instructions: "Take 1 tablet once daily in the morning.",
      prescribedBy: "Dr. Evelyn Reed, MD",
      rxNumber: "RX-4491023",
      colorTag: "#2563eb",
      sourceOfEntry: "CATALOG",
      startDate: new Date().toISOString().split("T")[0],
      schedule: {
        frequencyType: "DAILY",
        doseTimes: ["08:00"],
        dosageQuantity: "1 tablet",
      },
    },
    {
      name: "Atorvastatin Calcium",
      activeIngredient: "Atorvastatin",
      form: "TABLET",
      strength: "20 mg",
      instructions: "Take 1 tablet at bedtime.",
      prescribedBy: "Dr. Evelyn Reed, MD",
      rxNumber: "RX-7731920",
      colorTag: "#7c3aed",
      sourceOfEntry: "CATALOG",
      startDate: new Date().toISOString().split("T")[0],
      schedule: {
        frequencyType: "DAILY",
        doseTimes: ["21:00"],
        dosageQuantity: "1 tablet",
      },
    },
  ];

  for (const med of starterMeds) {
    await createMedication(userId, med);
  }
}
