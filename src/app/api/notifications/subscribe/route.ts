import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAuthenticatedUser } from "@/lib/api/auth-guard";
import { adminDb } from "@/lib/firebase/admin";

export const dynamic = "force-dynamic";

const PushSubscriptionSchema = z.object({
  endpoint: z.string().url("Valid push endpoint URL is required"),
  expirationTime: z.number().nullable().optional(),
  keys: z.object({
    p256dh: z.string().min(10),
    auth: z.string().min(5),
  }),
});

export async function GET() {
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || null;
  return NextResponse.json({
    vapidPublicKeyConfigured: Boolean(publicKey),
    vapidPublicKey: publicKey,
  });
}

export async function POST(req: NextRequest) {
  const auth = await requireAuthenticatedUser(req);
  if (!auth.ok) return auth.response;

  try {
    const body = await req.json();
    const parsed = PushSubscriptionSchema.safeParse(body?.subscription ?? body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid Web Push subscription payload." },
        { status: 400 }
      );
    }

    const nowIso = new Date().toISOString();
    await adminDb
      .collection("users")
      .doc(auth.context.uid)
      .collection("notificationPreferences")
      .doc("default")
      .set(
        {
          enableWebPush: true,
          pushSubscription: parsed.data,
          updatedAt: nowIso,
        },
        { merge: true }
      );

    return NextResponse.json({ ok: true, subscribed: true, updatedAt: nowIso });
  } catch (err) {
    console.error("[api/notifications/subscribe] Error:", err);
    return NextResponse.json(
      { error: "Unable to persist Web Push subscription." },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  const auth = await requireAuthenticatedUser(req);
  if (!auth.ok) return auth.response;

  try {
    const nowIso = new Date().toISOString();
    await adminDb
      .collection("users")
      .doc(auth.context.uid)
      .collection("notificationPreferences")
      .doc("default")
      .set(
        {
          enableWebPush: false,
          pushSubscription: null,
          updatedAt: nowIso,
        },
        { merge: true }
      );

    return NextResponse.json({ ok: true, subscribed: false });
  } catch (err) {
    console.error("[api/notifications/subscribe] Delete error:", err);
    return NextResponse.json(
      { error: "Unable to remove Web Push subscription." },
      { status: 500 }
    );
  }
}
