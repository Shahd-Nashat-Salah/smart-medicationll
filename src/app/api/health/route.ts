import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  const aiServiceUrl = process.env.AI_SERVICE_URL;
  let aiServiceStatus: "UP" | "DOWN" | "UNCONFIGURED" = "UNCONFIGURED";

  if (aiServiceUrl) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 1500);
      const res = await fetch(`${aiServiceUrl}/health`, { signal: controller.signal });
      clearTimeout(timeout);
      aiServiceStatus = res.ok ? "UP" : "DOWN";
    } catch {
      aiServiceStatus = "DOWN";
    }
  }

  const firebaseConfigured = Boolean(
    process.env.NEXT_PUBLIC_FIREBASE_API_KEY && process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID
  );
  const adminConfigured = Boolean(
    process.env.FIREBASE_ADMIN_PROJECT_ID &&
      process.env.FIREBASE_ADMIN_CLIENT_EMAIL &&
      process.env.FIREBASE_ADMIN_PRIVATE_KEY
  );

  return NextResponse.json({
    status: "HEALTHY",
    service: "smart-medication-web",
    version: "1.0.0",
    timestamp: new Date().toISOString(),
    uptimeSeconds: process.uptime(),
    checks: {
      firebaseClientConfigured: firebaseConfigured,
      firebaseAdminConfigured: adminConfigured,
      aiService: aiServiceStatus,
    },
  });
}
