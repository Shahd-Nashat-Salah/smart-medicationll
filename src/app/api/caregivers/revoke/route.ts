import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAuthenticatedUser } from "@/lib/api/auth-guard";
import { adminDb } from "@/lib/firebase/admin";

const RevokeSchema = z.object({
  relationshipId: z.string().min(1),
});

/**
 * Revokes an active caregiver relationship; strictly restricted to the patient owner.
 */
export async function POST(req: NextRequest) {
  const auth = await requireAuthenticatedUser(req);
  if (!auth.ok) return auth.response;

  try {
    const body = await req.json();
    const parsed = RevokeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "relationshipId is required." }, { status: 400 });
    }

    const relRef = adminDb.collection("caregiverRelationships").doc(parsed.data.relationshipId);
    const snap = await relRef.get();
    if (!snap.exists) {
      return NextResponse.json({ error: "Caregiver relationship not found." }, { status: 404 });
    }

    const data = snap.data();
    if (data?.patientUserId !== auth.context.uid) {
      return NextResponse.json(
        { error: "Only the patient owner can revoke caregiver access." },
        { status: 403 }
      );
    }

    const nowIso = new Date().toISOString();
    await relRef.update({
      status: "REVOKED",
      updatedAt: nowIso,
    });

    await adminDb
      .collection("users")
      .doc(auth.context.uid)
      .collection("auditLogs")
      .add({
        actorUserId: auth.context.uid,
        targetPatientId: auth.context.uid,
        action: "CAREGIVER_REVOKED",
        recordType: "CAREGIVER",
        recordId: parsed.data.relationshipId,
        summary: `Revoked caregiver access for ${data?.caregiverEmail || "caregiver"}.`,
        timestamp: nowIso,
      });

    return NextResponse.json({ ok: true, relationshipId: parsed.data.relationshipId, status: "REVOKED" });
  } catch (err) {
    console.error("[api/caregivers/revoke] Error:", err);
    return NextResponse.json({ error: "Unable to revoke caregiver access." }, { status: 500 });
  }
}
