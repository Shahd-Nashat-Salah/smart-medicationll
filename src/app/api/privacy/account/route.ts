/**
 * Next.js API Route: Cascading Account Deletion (FR-14)
 * Strictly verifies Firebase ID tokens, deletes all subcollections in <=400-doc batches,
 * purges Cloud Storage artifacts under users/{uid}/, removes caregiver links, and deletes Auth user.
 */

import { NextRequest, NextResponse } from "next/server";
import { adminAuth, adminDb, adminStorage } from "@/lib/firebase/admin";
import { extractBearerToken } from "@/lib/api/auth-guard";

const USER_SUBCOLLECTIONS = [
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

const BATCH_LIMIT = 400;

async function deleteDocsInChunks(
  docs: Array<{ ref: FirebaseFirestore.DocumentReference }>
): Promise<number> {
  let deleted = 0;
  for (let i = 0; i < docs.length; i += BATCH_LIMIT) {
    const chunk = docs.slice(i, i + BATCH_LIMIT);
    const batch = adminDb.batch();
    chunk.forEach((doc) => batch.delete(doc.ref));
    await batch.commit();
    deleted += chunk.length;
  }
  return deleted;
}

export async function DELETE(req: NextRequest) {
  const token = extractBearerToken(req);
  if (!token) {
    return NextResponse.json({ error: "Missing authorization bearer token." }, { status: 401 });
  }

  let uid: string;
  try {
    const decoded = await adminAuth.verifyIdToken(token);
    uid = decoded.uid;
  } catch {
    return NextResponse.json({ error: "Invalid or expired authorization token." }, { status: 401 });
  }

  try {
    let deletedDocs = 0;

    for (const sub of USER_SUBCOLLECTIONS) {
      const snap = await adminDb.collection("users").doc(uid).collection(sub).get();
      if (!snap.empty) {
        deletedDocs += await deleteDocsInChunks(snap.docs);
      }
    }

    const [relPatient, relCaregiver, invPatient] = await Promise.all([
      adminDb.collection("caregiverRelationships").where("patientUserId", "==", uid).get(),
      adminDb.collection("caregiverRelationships").where("caregiverUserId", "==", uid).get(),
      adminDb.collection("caregiverInvitations").where("patientUserId", "==", uid).get(),
    ]);

    const linkDocs = [...relPatient.docs, ...relCaregiver.docs, ...invPatient.docs];
    if (linkDocs.length > 0) {
      deletedDocs += await deleteDocsInChunks(linkDocs);
    }

    await adminDb.collection("users").doc(uid).delete();

    // Purge Cloud Storage files uploaded by this user (tolerate missing/empty bucket only)
    try {
      const bucket = adminStorage.bucket();
      await bucket.deleteFiles({ prefix: `users/${uid}/`, force: true });
    } catch (storageErr: unknown) {
      const code = (storageErr as { code?: number | string } | null)?.code;
      if (code !== 404 && code !== "storage/bucket-not-found") {
        throw storageErr;
      }
    }

    await adminAuth.deleteUser(uid);

    return NextResponse.json({
      ok: true,
      mode: "admin",
      uid,
      deletedDocuments: deletedDocs,
    });
  } catch (err) {
    console.error("[api/privacy/account] Cascading account erasure failed:", err);
    return NextResponse.json(
      { ok: false, error: "Server-side account erasure failed. Please retry." },
      { status: 500 }
    );
  }
}
