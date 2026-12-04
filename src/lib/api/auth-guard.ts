import { NextRequest, NextResponse } from "next/server";
import { adminAuth, adminDb } from "@/lib/firebase/admin";

export interface AuthenticatedContext {
  uid: string;
  email?: string;
  role?: string;
  isDemo: boolean;
}

type AuthResult =
  | { ok: true; context: AuthenticatedContext }
  | { ok: false; response: NextResponse };

const rateBuckets = new Map<string, number[]>();

export function extractBearerToken(req: NextRequest): string | null {
  const header = req.headers.get("authorization") || "";
  if (!header.startsWith("Bearer ")) return null;
  const token = header.slice(7).trim();
  return token || null;
}

/**
 * Verifies Firebase ID tokens on API route handlers.
 * Demo tokens are rejected unless ALLOW_DEMO_API_TOKEN=true is explicitly set.
 */
export async function requireAuthenticatedUser(req: NextRequest): Promise<AuthResult> {
  const token = extractBearerToken(req);
  if (!token) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Missing authorization bearer token." },
        { status: 401 }
      ),
    };
  }

  if (token === "demo_token") {
    if (process.env.ALLOW_DEMO_API_TOKEN === "true") {
      return {
        ok: true,
        context: {
          uid: "demo_patient_eleanor",
          email: "eleanor.vance@example.com",
          role: "PATIENT",
          isDemo: true,
        },
      };
    }
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Demo token is disabled in this environment." },
        { status: 401 }
      ),
    };
  }

  try {
    const decoded = await adminAuth.verifyIdToken(token);
    return {
      ok: true,
      context: {
        uid: decoded.uid,
        email: typeof decoded.email === "string" ? decoded.email : undefined,
        role: typeof decoded.role === "string" ? decoded.role : undefined,
        isDemo: false,
      },
    };
  } catch {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Invalid or expired authorization token." },
        { status: 401 }
      ),
    };
  }
}

/**
 * Ensures the caller holds an ADMIN role (custom claim or Firestore user document).
 */
export async function requireAdminUser(req: NextRequest): Promise<AuthResult> {
  const authResult = await requireAuthenticatedUser(req);
  if (!authResult.ok) return authResult;

  if (authResult.context.role === "ADMIN") {
    return authResult;
  }

  if (!authResult.context.isDemo) {
    try {
      const userSnap = await adminDb.collection("users").doc(authResult.context.uid).get();
      if (userSnap.exists && userSnap.data()?.role === "ADMIN") {
        return {
          ok: true,
          context: { ...authResult.context, role: "ADMIN" },
        };
      }
    } catch {
      // Fall through to 403
    }
  }

  return {
    ok: false,
    response: NextResponse.json(
      { error: "Administrator privileges are required for this operation." },
      { status: 403 }
    ),
  };
}

/**
 * Verifies patient ownership or an active caregiver relationship with required scope.
 */
export async function verifyPatientDataAccess(
  actorUid: string,
  patientUserId: string,
  requiredScope: "VIEW_SCHEDULE" | "VIEW_DOSE_LOGS" | "VIEW_LAB_RESULTS"
): Promise<boolean> {
  if (!actorUid || !patientUserId) return false;
  if (actorUid === patientUserId) return true;

  try {
    const relId = `rel_${patientUserId}_${actorUid}`;
    const snap = await adminDb.collection("caregiverRelationships").doc(relId).get();
    if (!snap.exists) return false;
    const data = snap.data();
    return (
      data?.status === "ACTIVE" &&
      Array.isArray(data?.permissions) &&
      data.permissions.includes(requiredScope)
    );
  } catch {
    return false;
  }
}

/**
 * Sliding-window in-memory rate limiter keyed by endpoint + UID/IP.
 */
export function enforceRateLimit(
  bucketKey: string,
  maxRequests: number,
  windowMs: number
): NextResponse | null {
  const now = Date.now();
  const windowStart = now - windowMs;
  const timestamps = (rateBuckets.get(bucketKey) || []).filter((t) => t > windowStart);

  if (timestamps.length >= maxRequests) {
    const oldest = timestamps[0] || now;
    const retryAfter = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
    return NextResponse.json(
      { error: "Too many requests. Please wait briefly before retrying." },
      {
        status: 429,
        headers: { "Retry-After": String(retryAfter) },
      }
    );
  }

  timestamps.push(now);
  rateBuckets.set(bucketKey, timestamps);
  if (rateBuckets.size > 5000) {
    // Periodic cleanup of stale buckets
    rateBuckets.forEach((list, key) => {
      if (list.every((t: number) => t <= windowStart)) {
        rateBuckets.delete(key);
      }
    });
  }
  return null;
}

export function clearRateLimitBuckets() {
  rateBuckets.clear();
}

export function validateUploadedFile(
  file: File,
  allowedMimeTypes: readonly string[],
  maxBytes = 10 * 1024 * 1024
): NextResponse | null {
  if (file.size <= 0) {
    return NextResponse.json({ error: "Uploaded file is empty." }, { status: 400 });
  }
  if (file.size > maxBytes) {
    return NextResponse.json(
      { error: `File exceeds the ${Math.round(maxBytes / (1024 * 1024))} MB maximum size limit.` },
      { status: 413 }
    );
  }
  const normalizedType = (file.type || "").toLowerCase();
  const ext = file.name.toLowerCase().split(".").pop() || "";
  const isAllowedByMime = normalizedType && allowedMimeTypes.includes(normalizedType);
  const isPdfFallback = normalizedType === "" && ext === "pdf" && allowedMimeTypes.includes("application/pdf");
  const isTextFallback =
    normalizedType === "" &&
    (ext === "txt" || ext === "text") &&
    allowedMimeTypes.includes("text/plain");
  if (!isAllowedByMime && !isPdfFallback && !isTextFallback) {
    return NextResponse.json(
      { error: `Unsupported file type: ${normalizedType || ext || "unknown"}.` },
      { status: 415 }
    );
  }
  return null;
}
