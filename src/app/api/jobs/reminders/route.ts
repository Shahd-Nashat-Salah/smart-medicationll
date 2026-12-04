import { timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { runReminderDispatchJob } from "@/lib/notifications/reminder-worker";

export const dynamic = "force-dynamic";

function isAuthorizedCron(req: NextRequest): boolean {
  const expected = process.env.CRON_SECRET || "";
  if (!expected) return false;

  const headerSecret =
    req.headers.get("x-cron-secret") ||
    (req.headers.get("authorization")?.startsWith("Bearer ")
      ? req.headers.get("authorization")!.slice(7).trim()
      : "");

  if (!headerSecret || headerSecret.length !== expected.length) {
    return false;
  }

  return timingSafeEqual(Buffer.from(headerSecret), Buffer.from(expected));
}

export async function POST(req: NextRequest) {
  if (!isAuthorizedCron(req)) {
    return NextResponse.json({ error: "Unauthorized reminder job trigger." }, { status: 401 });
  }

  try {
    const summary = await runReminderDispatchJob();
    return NextResponse.json({ ok: true, ...summary, executedAt: new Date().toISOString() });
  } catch (err) {
    console.error("[api/jobs/reminders] Execution failed:", err);
    return NextResponse.json(
      { ok: false, error: "Reminder dispatch worker failed." },
      { status: 500 }
    );
  }
}
