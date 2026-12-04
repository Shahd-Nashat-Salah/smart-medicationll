import { createHash } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAuthenticatedUser } from "@/lib/api/auth-guard";
import { adminDb } from "@/lib/firebase/admin";
import type { CaregiverInvitation, CaregiverRelationship } from "@/types";

const RespondInviteSchema = z.object({
  inviteId: z.string().min(1),
  token: z.string().min(1),
  decision: z.enum(["ACCEPT", "DECLINE"]).default("ACCEPT"),
});

function sha256Hex(raw: string): string {
  return createHash("sha256").update(raw).digest("hex");
}

/**
 * Verifies invitation token hash server-side and atomically accepts or declines caregiver consent.
 */
export async function POST(req: NextRequest) {
  const auth = await requireAuthenticatedUser(req);
  if (!auth.ok) return auth.response;

  try {
    const body = await req.json();
    const parsed = RespondInviteSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid invitation payload." },
        { status: 400 }
      );
    }

    const { inviteId, token, decision } = parsed.data;
    const invRef = adminDb.collection("caregiverInvitations").doc(inviteId);
    const invSnap = await invRef.get();
    if (!invSnap.exists) {
      return NextResponse.json({ error: "Invitation not found." }, { status: 404 });
    }

    const inv = { id: invSnap.id, ...(invSnap.data() as Omit<CaregiverInvitation, "id">) };
    if (inv.status !== "PENDING") {
      return NextResponse.json(
        { error: `Invitation has already been ${inv.status.toLowerCase()}.` },
        { status: 409 }
      );
    }

    if (Date.parse(inv.expiresAt) < Date.now()) {
      return NextResponse.json({ error: "Invitation link has expired." }, { status: 410 });
    }

    const expectedHash = sha256Hex(token);
    if (inv.tokenHash !== expectedHash && inv.tokenHash !== token) {
      return NextResponse.json({ error: "Invalid invitation security token." }, { status: 403 });
    }

    const actorEmail = (auth.context.email || "").trim().toLowerCase();
    if (!actorEmail || inv.caregiverEmail.toLowerCase() !== actorEmail) {
      return NextResponse.json(
        { error: `Invitation was issued to ${inv.caregiverEmail}.` },
        { status: 403 }
      );
    }

    const nowIso = new Date().toISOString();
    if (decision === "DECLINE") {
      await invRef.update({
        status: "DECLINED",
        acceptedAt: nowIso,
        acceptedByUid: auth.context.uid,
      });
      await adminDb
        .collection("users")
        .doc(inv.patientUserId)
        .collection("auditLogs")
        .add({
          actorUserId: auth.context.uid,
          targetPatientId: inv.patientUserId,
          action: "CAREGIVER_DECLINED",
          recordType: "CAREGIVER",
          recordId: inviteId,
          summary: `${actorEmail} declined caregiver invitation.`,
          timestamp: nowIso,
        });
      return NextResponse.json({ ok: true, status: "DECLINED" });
    }

    const relId = `rel_${inv.patientUserId}_${auth.context.uid}`;
    const relPayload: Omit<CaregiverRelationship, "id"> = {
      invitationId: inv.id,
      patientUserId: inv.patientUserId,
      caregiverUserId: auth.context.uid,
      caregiverEmail: actorEmail,
      patientName: inv.patientName,
      permissions: inv.permissions,
      status: "ACTIVE",
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    const batch = adminDb.batch();
    batch.set(adminDb.collection("caregiverRelationships").doc(relId), relPayload);
    batch.update(invRef, {
      status: "ACCEPTED",
      acceptedAt: nowIso,
      acceptedByUid: auth.context.uid,
    });
    batch.set(
      adminDb
        .collection("users")
        .doc(inv.patientUserId)
        .collection("auditLogs")
        .doc(`audit_${Date.now()}`),
      {
        actorUserId: auth.context.uid,
        targetPatientId: inv.patientUserId,
        action: "CAREGIVER_ACCEPTED",
        recordType: "CAREGIVER",
        recordId: relId,
        summary: `${actorEmail} accepted caregiver access for ${inv.patientName}.`,
        timestamp: nowIso,
      }
    );
    await batch.commit();

    return NextResponse.json({ ok: true, relationship: { id: relId, ...relPayload } });
  } catch (err) {
    console.error("[api/caregivers/respond] Error:", err);
    return NextResponse.json(
      { error: "Unable to process caregiver invitation response." },
      { status: 500 }
    );
  }
}
