import { NextRequest, NextResponse } from "next/server";
import { requireAuthenticatedUser, verifyPatientDataAccess } from "@/lib/api/auth-guard";
import { adminDb, adminStorage } from "@/lib/firebase/admin";

export const dynamic = "force-dynamic";

/**
 * Authorized source-document download proxy for original lab reports.
 * Supports patient owner and caregivers holding active VIEW_LAB_RESULTS scope.
 */
export async function GET(
  req: NextRequest,
  context: { params: { id: string } }
) {
  const auth = await requireAuthenticatedUser(req);
  if (!auth.ok) return auth.response;

  const reportId = context.params?.id;
  if (!reportId) {
    return NextResponse.json({ error: "Missing report ID." }, { status: 400 });
  }

  const targetPatientId =
    req.nextUrl.searchParams.get("patientUserId")?.trim() || auth.context.uid;

  const allowed = await verifyPatientDataAccess(
    auth.context.uid,
    targetPatientId,
    "VIEW_LAB_RESULTS"
  );
  if (!allowed) {
    return NextResponse.json(
      { error: "Access denied for requested laboratory source document." },
      { status: 403 }
    );
  }

  try {
    const reportSnap = await adminDb
      .collection("users")
      .doc(targetPatientId)
      .collection("labReports")
      .doc(reportId)
      .get();

    if (!reportSnap.exists) {
      return NextResponse.json({ error: "Laboratory report not found." }, { status: 404 });
    }

    const report = reportSnap.data() || {};
    const storagePath = typeof report.storagePath === "string" ? report.storagePath : "";
    const expectedPrefix = `users/${targetPatientId}/labReports/`;

    if (!storagePath || !storagePath.startsWith(expectedPrefix)) {
      return NextResponse.json(
        { error: "Original binary file is not stored in Cloud Storage for this report." },
        { status: 404 }
      );
    }

    const bucket = adminStorage.bucket();
    const [buffer] = await bucket.file(storagePath).download();
    const safeFileName = String(report.fileName || `${reportId}.pdf`).replace(/"/g, "");
    const contentType = String(report.mimeType || "application/pdf");

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Content-Disposition": `inline; filename="${safeFileName}"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (err) {
    console.error("[api/lab-reports/file] Error:", err);
    return NextResponse.json(
      { error: "Unable to retrieve laboratory source document." },
      { status: 500 }
    );
  }
}
