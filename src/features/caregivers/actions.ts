/**
 * Caregiver Network & Invitation Actions
 * Smart Medication Adherence Platform
 */

import {
  collection,
  doc,
  getDocs,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "@/lib/firebase/client";
import { getClientAuthHeaders } from "@/lib/firebase/auth-headers";
import { CaregiverRelationship, CaregiverInvitation } from "@/types";
import { CreateCaregiverInvitationInput } from "@/lib/validation/schemas";
import { recordAuditEvent } from "@/lib/audit/logger";

const DEMO_INVITES_KEY = "smart_med_demo_caregiver_invitations";

async function hashInviteToken(token: string): Promise<string> {
  if (typeof crypto !== "undefined" && crypto.subtle) {
    const bytes = new TextEncoder().encode(token);
    const digest = await crypto.subtle.digest("SHA-256", bytes);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }
  return token;
}

function getDemoInviteStore(): CaregiverInvitation[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(DEMO_INVITES_KEY);
    return raw ? (JSON.parse(raw) as CaregiverInvitation[]) : [];
  } catch {
    return [];
  }
}

function saveDemoInviteStore(invites: CaregiverInvitation[]) {
  if (typeof window !== "undefined") {
    localStorage.setItem(DEMO_INVITES_KEY, JSON.stringify(invites));
  }
}

// Initial demo caregiver relationship: Sarah Vance (daughter & caregiver)
const INITIAL_DEMO_CAREGIVERS: CaregiverRelationship[] = [
  {
    id: "demo_rel_sarah_eleanor",
    patientUserId: "demo_patient_eleanor",
    caregiverUserId: "demo_caregiver_sarah",
    caregiverEmail: "sarah.vance@example.com",
    patientName: "Eleanor Vance",
    permissions: ["VIEW_SCHEDULE", "VIEW_DOSE_LOGS"],
    status: "ACTIVE",
    createdAt: "2026-03-01T10:00:00Z",
    updatedAt: "2026-03-01T10:00:00Z",
  },
];

function getDemoCaregiverStore(): CaregiverRelationship[] {
  if (typeof window === "undefined") return INITIAL_DEMO_CAREGIVERS;
  const stored = localStorage.getItem("smart_med_demo_caregivers");
  return stored ? JSON.parse(stored) : INITIAL_DEMO_CAREGIVERS;
}

function saveDemoCaregiverStore(rels: CaregiverRelationship[]) {
  if (typeof window !== "undefined") {
    localStorage.setItem("smart_med_demo_caregivers", JSON.stringify(rels));
  }
}

export async function getCaregiverRelationships(userId: string): Promise<CaregiverRelationship[]> {
  if (userId.startsWith("demo_")) {
    const rels = getDemoCaregiverStore();
    return rels.filter((r) => r.patientUserId === userId || r.caregiverUserId === userId);
  }

  try {
    const colRef = collection(db, "caregiverRelationships");
    const snap = await getDocs(query(colRef, where("patientUserId", "==", userId)));
    return snap.docs.map((d: any) => ({ id: d.id, ...(d.data() as Omit<CaregiverRelationship, "id">) }));
  } catch (err) {
    console.error("Error fetching caregiver relationships:", err);
    return [];
  }
}

export async function getPatientsForCaregiver(caregiverUserId: string): Promise<CaregiverRelationship[]> {
  if (caregiverUserId.startsWith("demo_")) {
    const rels = getDemoCaregiverStore();
    return rels.filter((r) => r.caregiverUserId === caregiverUserId && r.status === "ACTIVE");
  }

  try {
    const colRef = collection(db, "caregiverRelationships");
    const snap = await getDocs(
      query(
        colRef,
        where("caregiverUserId", "==", caregiverUserId),
        where("status", "==", "ACTIVE")
      )
    );
    return snap.docs.map((d: any) => ({ id: d.id, ...(d.data() as Omit<CaregiverRelationship, "id">) }));
  } catch (err) {
    console.error("Error fetching dependent patients for caregiver:", err);
    return [];
  }
}

export async function createCaregiverInvitation(
  patientUserId: string,
  patientName: string,
  input: CreateCaregiverInvitationInput
): Promise<{ inviteId: string; inviteUrl: string; expiresAt: string; token: string }> {
  const token =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID().replace(/-/g, "")
      : Math.random().toString(36).substring(2) + Math.random().toString(36).substring(2);
  const tokenHash = await hashInviteToken(token);
  const inviteId = `inv_${Date.now()}`;
  const expiresAt = new Date(Date.now() + 72 * 3600 * 1000).toISOString();
  const normalizedEmail = input.caregiverEmail.trim().toLowerCase();
  const origin =
    typeof window !== "undefined"
      ? window.location.origin
      : process.env.NEXT_PUBLIC_APP_URL || "";
  const inviteUrl = `${origin}/caregivers/accept?inviteId=${inviteId}&token=${token}`;

  if (patientUserId.startsWith("demo_")) {
    const invites = getDemoInviteStore();
    invites.unshift({
      id: inviteId,
      patientUserId,
      patientName,
      caregiverEmail: normalizedEmail,
      tokenHash,
      permissions: input.permissions,
      status: "PENDING",
      expiresAt,
      createdAt: new Date().toISOString(),
    });
    saveDemoInviteStore(invites);
    await recordAuditEvent({
      actorUserId: patientUserId,
      targetPatientId: patientUserId,
      action: "CAREGIVER_INVITED",
      recordType: "CAREGIVER",
      recordId: inviteId,
      summary: `Invited caregiver ${normalizedEmail} (${input.permissions.join(", ")}).`,
    });
    return { inviteId, inviteUrl, expiresAt, token };
  }

  // Cloud Firestore Write
  await setDoc(doc(db, "caregiverInvitations", inviteId), {
    patientUserId,
    patientName,
    caregiverEmail: normalizedEmail,
    tokenHash,
    permissions: input.permissions,
    status: "PENDING",
    expiresAt,
    createdAt: new Date().toISOString(),
  });

  await recordAuditEvent({
    actorUserId: patientUserId,
    targetPatientId: patientUserId,
    action: "CAREGIVER_INVITED",
    recordType: "CAREGIVER",
    recordId: inviteId,
    summary: `Invited caregiver ${normalizedEmail} (${input.permissions.join(", ")}).`,
  });

  return { inviteId, inviteUrl, expiresAt, token };
}

export async function verifyCaregiverInvitation(
  inviteId: string,
  token: string
): Promise<{ valid: boolean; reason?: string; invitation?: CaregiverInvitation }> {
  if (!inviteId || !token) {
    return { valid: false, reason: "Missing invitation ID or security token." };
  }
  const tokenHash = await hashInviteToken(token);

  if (inviteId.startsWith("inv_")) {
    const demoInvites = getDemoInviteStore();
    const demoMatch = demoInvites.find((i) => i.id === inviteId);
    if (demoMatch) {
      if (demoMatch.status !== "PENDING") {
        return { valid: false, reason: `Invitation has already been ${demoMatch.status.toLowerCase()}.`, invitation: demoMatch };
      }
      if (Date.parse(demoMatch.expiresAt) < Date.now()) {
        return { valid: false, reason: "Invitation link has expired.", invitation: demoMatch };
      }
      if (demoMatch.tokenHash !== tokenHash && demoMatch.tokenHash !== token) {
        return { valid: false, reason: "Invalid invitation security token." };
      }
      return { valid: true, invitation: demoMatch };
    }
  }

  try {
    const snap = await getDoc(doc(db, "caregiverInvitations", inviteId));
    if (!snap.exists()) {
      return { valid: false, reason: "Invitation not found or permission denied for current account." };
    }
    const inv = { id: snap.id, ...(snap.data() as Omit<CaregiverInvitation, "id">) };
    if (inv.status !== "PENDING") {
      return { valid: false, reason: `Invitation status is ${inv.status}.`, invitation: inv };
    }
    if (Date.parse(inv.expiresAt) < Date.now()) {
      return { valid: false, reason: "Invitation has expired.", invitation: inv };
    }
    if (inv.tokenHash !== tokenHash && inv.tokenHash !== token) {
      return { valid: false, reason: "Invalid invitation token." };
    }
    return { valid: true, invitation: inv };
  } catch (err) {
    console.error("Failed verifying caregiver invitation:", err);
    return {
      valid: false,
      reason: "Unable to verify invitation. Sign in using the exact email address that was invited.",
    };
  }
}

export async function acceptCaregiverInvitation(params: {
  inviteId: string;
  token: string;
  caregiverUserId: string;
  caregiverEmail: string;
}): Promise<CaregiverRelationship> {
  const check = await verifyCaregiverInvitation(params.inviteId, params.token);
  if (!check.valid || !check.invitation) {
    throw new Error(check.reason || "Invalid caregiver invitation.");
  }

  const inv = check.invitation;
  const nowIso = new Date().toISOString();
  const normalizedCaregiverEmail = params.caregiverEmail.trim().toLowerCase();

  if (inv.caregiverEmail.toLowerCase() !== normalizedCaregiverEmail) {
    throw new Error(
      `This invitation was issued for ${inv.caregiverEmail}. Please sign in with that exact email address.`
    );
  }

  if (inv.patientUserId.startsWith("demo_") || params.caregiverUserId.startsWith("demo_")) {
    const rels = getDemoCaregiverStore();
    const relId = `demo_rel_${params.caregiverUserId}_${inv.patientUserId}_${Date.now()}`;
    const newRel: CaregiverRelationship = {
      id: relId,
      invitationId: inv.id,
      patientUserId: inv.patientUserId,
      caregiverUserId: params.caregiverUserId,
      caregiverEmail: normalizedCaregiverEmail,
      patientName: inv.patientName,
      permissions: inv.permissions,
      status: "ACTIVE",
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    rels.unshift(newRel);
    saveDemoCaregiverStore(rels);

    const demoInvites = getDemoInviteStore();
    const idx = demoInvites.findIndex((i) => i.id === inv.id);
    if (idx !== -1) {
      demoInvites[idx].status = "ACCEPTED";
      demoInvites[idx].acceptedAt = nowIso;
      demoInvites[idx].acceptedByUid = params.caregiverUserId;
      saveDemoInviteStore(demoInvites);
    }

    await recordAuditEvent({
      actorUserId: params.caregiverUserId,
      targetPatientId: inv.patientUserId,
      action: "CAREGIVER_ACCEPTED",
      recordType: "CAREGIVER",
      recordId: relId,
      summary: `${normalizedCaregiverEmail} accepted caregiver access for ${inv.patientName}.`,
    });

    return newRel;
  }

  if (typeof window !== "undefined") {
    try {
      const headers = await getClientAuthHeaders({ "Content-Type": "application/json" });
      const apiRes = await fetch("/api/caregivers/respond", {
        method: "POST",
        headers,
        body: JSON.stringify({
          inviteId: params.inviteId,
          token: params.token,
          decision: "ACCEPT",
        }),
      });
      if (apiRes.ok) {
        const json = await apiRes.json();
        if (json?.relationship) return json.relationship as CaregiverRelationship;
      } else if (apiRes.status >= 400 && apiRes.status < 500) {
        const errJson = await apiRes.json().catch(() => ({}));
        throw new Error(errJson.error || "Unable to accept caregiver invitation.");
      }
    } catch (apiErr) {
      if (apiErr instanceof Error && !apiErr.message.includes("fetch")) {
        throw apiErr;
      }
      // Fall back to direct Firestore write only if server Admin route is unreachable/unconfigured
    }
  }

  const relId = `rel_${inv.patientUserId}_${params.caregiverUserId}`;
  const relPayload: Omit<CaregiverRelationship, "id"> = {
    invitationId: inv.id,
    patientUserId: inv.patientUserId,
    caregiverUserId: params.caregiverUserId,
    caregiverEmail: normalizedCaregiverEmail,
    patientName: inv.patientName,
    permissions: inv.permissions,
    status: "ACTIVE",
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  await setDoc(doc(db, "caregiverRelationships", relId), relPayload);
  await updateDoc(doc(db, "caregiverInvitations", inv.id), {
    status: "ACCEPTED",
    acceptedAt: nowIso,
    acceptedByUid: params.caregiverUserId,
  });

  await recordAuditEvent({
    actorUserId: params.caregiverUserId,
    targetPatientId: inv.patientUserId,
    action: "CAREGIVER_ACCEPTED",
    recordType: "CAREGIVER",
    recordId: relId,
    summary: `${normalizedCaregiverEmail} accepted caregiver access for ${inv.patientName}.`,
  });

  return { id: relId, ...relPayload };
}

export async function revokeCaregiverAccess(relationshipId: string, actorUserId?: string): Promise<void> {
  if (
    relationshipId.startsWith("demo_") ||
    relationshipId.startsWith("rel_demo_") ||
    (actorUserId && actorUserId.startsWith("demo_"))
  ) {
    const rels = getDemoCaregiverStore();
    const rel = rels.find((r) => r.id === relationshipId);
    if (rel) {
      rel.status = "REVOKED";
      rel.updatedAt = new Date().toISOString();
      saveDemoCaregiverStore(rels);
      await recordAuditEvent({
        actorUserId: actorUserId || rel.patientUserId,
        targetPatientId: rel.patientUserId,
        action: "CAREGIVER_REVOKED",
        recordType: "CAREGIVER",
        recordId: relationshipId,
        summary: `Revoked caregiver access for ${rel.caregiverEmail}.`,
      });
    }
    return;
  }

  if (typeof window !== "undefined") {
    try {
      const headers = await getClientAuthHeaders({ "Content-Type": "application/json" });
      const apiRes = await fetch("/api/caregivers/revoke", {
        method: "POST",
        headers,
        body: JSON.stringify({ relationshipId }),
      });
      if (apiRes.ok) return;
      if (apiRes.status >= 400 && apiRes.status < 500) {
        const errJson = await apiRes.json().catch(() => ({}));
        throw new Error(errJson.error || "Unable to revoke caregiver access.");
      }
    } catch (apiErr) {
      if (apiErr instanceof Error && !apiErr.message.includes("fetch")) {
        throw apiErr;
      }
    }
  }

  const relRef = doc(db, "caregiverRelationships", relationshipId);
  const existing = await getDoc(relRef);
  await updateDoc(relRef, {
    status: "REVOKED",
    updatedAt: serverTimestamp(),
  });

  if (existing.exists()) {
    const data = existing.data() as CaregiverRelationship;
    await recordAuditEvent({
      actorUserId: actorUserId || data.patientUserId,
      targetPatientId: data.patientUserId,
      action: "CAREGIVER_REVOKED",
      recordType: "CAREGIVER",
      recordId: relationshipId,
      summary: `Revoked caregiver access for ${data.caregiverEmail}.`,
    });
  }
}

export async function getCaregiverInvitations(patientUserId: string): Promise<CaregiverInvitation[]> {
  if (patientUserId.startsWith("demo_")) {
    return getDemoInviteStore()
      .filter((inv) => inv.patientUserId === patientUserId && inv.status === "PENDING")
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  }

  try {
    const colRef = collection(db, "caregiverInvitations");
    const snap = await getDocs(query(colRef, where("patientUserId", "==", patientUserId)));
    return snap.docs
      .map((d: any) => ({ id: d.id, ...(d.data() as Omit<CaregiverInvitation, "id">) }))
      .filter((inv: CaregiverInvitation) => inv.status === "PENDING")
      .sort((a: CaregiverInvitation, b: CaregiverInvitation) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  } catch (err) {
    console.error("Error fetching caregiver invitations:", err);
    return [];
  }
}

export async function cancelCaregiverInvitation(invitationId: string, actorUserId?: string): Promise<void> {
  if (invitationId.startsWith("inv_") && (!actorUserId || actorUserId.startsWith("demo_"))) {
    const remaining = getDemoInviteStore().filter((inv) => inv.id !== invitationId);
    saveDemoInviteStore(remaining);
    return;
  }

  try {
    await deleteDoc(doc(db, "caregiverInvitations", invitationId));
  } catch (err) {
    console.error("Error cancelling caregiver invitation:", err);
    throw err;
  }
}
