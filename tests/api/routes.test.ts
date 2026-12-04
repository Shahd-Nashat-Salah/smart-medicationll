import { createHash } from "node:crypto";
import { NextRequest } from "next/server";

const mockVerifyIdToken = jest.fn();
const mockDeleteUser = jest.fn();
const mockBatchDelete = jest.fn();
const mockBatchSet = jest.fn();
const mockBatchUpdate = jest.fn();
const mockBatchCommit = jest.fn();
const mockDeleteFiles = jest.fn();
const mockFileDownload = jest.fn();
const mockRunReminderDispatchJob = jest.fn();

// Mutable store backing mocked adminDb calls per test
let mockDocsByPath: Record<string, Record<string, unknown> | undefined> = {};
let mockCollectionsByPath: Record<string, Array<{ id: string; data: Record<string, unknown> }>> = {};
let mockWriteSpies: {
  sets: Array<{ path: string; data: unknown }>;
  updates: Array<{ path: string; data: unknown }>;
  adds: Array<{ path: string; data: unknown }>;
  deletes: string[];
} = { sets: [], updates: [], adds: [], deletes: [] };

function makeDocSnapshot(id: string, path: string, rawData?: Record<string, unknown>) {
  return {
    id,
    exists: Boolean(rawData),
    data: () => rawData,
    ref: { path, id },
  };
}

function makeQueryNode(collectionPath: string, filters: Array<{ field: string; val: unknown }> = []) {
  return {
    where: (field: string, _op: string, val: unknown) =>
      makeQueryNode(collectionPath, [...filters, { field, val }]),
    limit: () => makeQueryNode(collectionPath, filters),
    get: async () => {
      const items = (mockCollectionsByPath[collectionPath] || []).filter((entry) =>
        filters.every((f) => entry.data[f.field] === f.val)
      );
      const docs = items.map((entry) =>
        makeDocSnapshot(entry.id, `${collectionPath}/${entry.id}`, entry.data)
      );
      return {
        empty: docs.length === 0,
        size: docs.length,
        docs,
      };
    },
  };
}

function makeCollectionNode(collectionPath: string) {
  return {
    ...makeQueryNode(collectionPath),
    doc: (docId: string) => makeDocNode(`${collectionPath}/${docId}`, docId),
    add: async (data: Record<string, unknown>) => {
      mockWriteSpies.adds.push({ path: collectionPath, data });
      return { id: `added_${mockWriteSpies.adds.length}` };
    },
  };
}

function makeDocNode(docPath: string, docId: string) {
  return {
    id: docId,
    path: docPath,
    collection: (sub: string) => makeCollectionNode(`${docPath}/${sub}`),
    get: async () => makeDocSnapshot(docId, docPath, mockDocsByPath[docPath]),
    set: async (data: unknown) => {
      mockWriteSpies.sets.push({ path: docPath, data });
    },
    update: async (data: unknown) => {
      mockWriteSpies.updates.push({ path: docPath, data });
    },
    delete: async () => {
      mockWriteSpies.deletes.push(docPath);
    },
  };
}

jest.mock("@/lib/firebase/admin", () => ({
  adminAuth: {
    verifyIdToken: (...args: unknown[]) => mockVerifyIdToken(...args),
    deleteUser: (...args: unknown[]) => mockDeleteUser(...args),
  },
  adminDb: {
    collection: (name: string) => makeCollectionNode(name),
    batch: () => ({
      delete: (...args: unknown[]) => mockBatchDelete(...args),
      set: (ref: { path: string }, data: unknown) => {
        mockBatchSet(ref, data);
        mockWriteSpies.sets.push({ path: ref.path, data });
      },
      update: (ref: { path: string }, data: unknown) => {
        mockBatchUpdate(ref, data);
        mockWriteSpies.updates.push({ path: ref.path, data });
      },
      commit: (...args: unknown[]) => mockBatchCommit(...args),
    }),
    runTransaction: async (cb: (tx: unknown) => Promise<void>) => {
      const tx = {
        update: (ref: { path: string }, data: unknown) =>
          mockWriteSpies.updates.push({ path: ref.path, data }),
        set: (ref: { path: string }, data: unknown) =>
          mockWriteSpies.sets.push({ path: ref.path, data }),
      };
      await cb(tx);
    },
  },
  adminStorage: {
    bucket: () => ({
      deleteFiles: (...args: unknown[]) => mockDeleteFiles(...args),
      file: () => ({
        download: (...args: unknown[]) => mockFileDownload(...args),
      }),
    }),
  },
}));

jest.mock("@/lib/notifications/reminder-worker", () => {
  const actual = jest.requireActual("@/lib/notifications/reminder-worker");
  return {
    ...actual,
    runReminderDispatchJob: (...args: unknown[]) => mockRunReminderDispatchJob(...args),
  };
});

import { POST as extractLabPost } from "@/app/api/extract/lab-report/route";
import { POST as recognizeMedPost } from "@/app/api/recognize/medication/route";
import { POST as assistantPost } from "@/app/api/ai/report-assistant/route";
import { DELETE as deleteAccount } from "@/app/api/privacy/account/route";
import { POST as respondCaregiverPost } from "@/app/api/caregivers/respond/route";
import { POST as revokeCaregiverPost } from "@/app/api/caregivers/revoke/route";
import { GET as labFileGet } from "@/app/api/lab-reports/[id]/file/route";
import { POST as pushSubscribePost, DELETE as pushSubscribeDelete } from "@/app/api/notifications/subscribe/route";
import { GET as adminCatalogGet, POST as adminCatalogPost } from "@/app/api/admin/catalog/route";
import { POST as reminderCronPost } from "@/app/api/jobs/reminders/route";
import { GET as healthGet } from "@/app/api/health/route";
import { clearRateLimitBuckets } from "@/lib/api/auth-guard";
import { evaluatePatientReminderActions } from "@/lib/notifications/reminder-worker";

describe("API Route Security, Authorization, Privacy & Worker Tests", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    clearRateLimitBuckets();
    mockDocsByPath = {};
    mockCollectionsByPath = {};
    mockWriteSpies = { sets: [], updates: [], adds: [], deletes: [] };
    delete process.env.ALLOW_DEMO_API_TOKEN;
    delete process.env.GEMINI_API_KEY;
    process.env.CRON_SECRET = "test-cron-secret-32-chars-minimum!!";
    mockBatchCommit.mockResolvedValue(undefined);
    mockDeleteFiles.mockResolvedValue(undefined);
    mockDeleteUser.mockResolvedValue(undefined);
  });

  test("Health endpoint reports configuration readiness checks", async () => {
    const res = await healthGet();
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.status).toBe("HEALTHY");
    expect(json.checks).toBeDefined();
    expect(typeof json.checks.firebaseAdminConfigured).toBe("boolean");
  });

  test("Protected API routes reject missing bearer token and demo_token by default with 401", async () => {
    const endpoints: Array<() => Promise<Response>> = [
      () => extractLabPost(new NextRequest("http://localhost/api/extract/lab-report", { method: "POST" })),
      () => recognizeMedPost(new NextRequest("http://localhost/api/recognize/medication", { method: "POST" })),
      () => assistantPost(new NextRequest("http://localhost/api/ai/report-assistant", { method: "POST" })),
      () => deleteAccount(new NextRequest("http://localhost/api/privacy/account", { method: "DELETE" })),
      () => respondCaregiverPost(new NextRequest("http://localhost/api/caregivers/respond", { method: "POST" })),
      () => revokeCaregiverPost(new NextRequest("http://localhost/api/caregivers/revoke", { method: "POST" })),
      () =>
        labFileGet(new NextRequest("http://localhost/api/lab-reports/rep1/file", { method: "GET" }), {
          params: { id: "rep1" },
        }),
      () => pushSubscribePost(new NextRequest("http://localhost/api/notifications/subscribe", { method: "POST" })),
      () => adminCatalogGet(new NextRequest("http://localhost/api/admin/catalog", { method: "GET" })),
    ];

    for (const call of endpoints) {
      const res = await call();
      expect(res.status).toBe(401);
    }

    const demoHeader = { Authorization: "Bearer demo_token" };
    const demoRes = await extractLabPost(
      new NextRequest("http://localhost/api/extract/lab-report", {
        method: "POST",
        headers: demoHeader,
      })
    );
    expect(demoRes.status).toBe(401);

    const demoDeleteRes = await deleteAccount(
      new NextRequest("http://localhost/api/privacy/account", {
        method: "DELETE",
        headers: demoHeader,
      })
    );
    expect(demoDeleteRes.status).toBe(401);
  });

  test("Cron reminder endpoint rejects bad secrets with 401 and dispatches with matching Bearer secret", async () => {
    const badRes = await reminderCronPost(
      new NextRequest("http://localhost/api/jobs/reminders", {
        method: "POST",
        headers: { Authorization: "Bearer wrong-secret" },
      })
    );
    expect(badRes.status).toBe(401);

    mockRunReminderDispatchJob.mockResolvedValue({
      usersScanned: 1,
      notificationsCreated: 2,
      pushesSent: 1,
      missedEventsRecorded: 0,
    });

    const okRes = await reminderCronPost(
      new NextRequest("http://localhost/api/jobs/reminders", {
        method: "POST",
        headers: { Authorization: `Bearer ${process.env.CRON_SECRET}` },
      })
    );
    expect(okRes.status).toBe(200);
    const json = await okRes.json();
    expect(json.ok).toBe(true);
    expect(json.pushesSent).toBe(1);
    expect(mockRunReminderDispatchJob).toHaveBeenCalledTimes(1);
  });

  test("Admin catalog mutations enforce ADMIN role and persist pricePerUnit", async () => {
    mockVerifyIdToken.mockResolvedValue({ uid: "patient_1", email: "p@example.com", admin: false });
    mockDocsByPath["users/patient_1"] = { uid: "patient_1", role: "PATIENT" };

    const forbidden = await adminCatalogPost(
      new NextRequest("http://localhost/api/admin/catalog", {
        method: "POST",
        headers: { Authorization: "Bearer valid_patient" },
        body: JSON.stringify({ kind: "SEED_BASELINE" }),
      })
    );
    expect(forbidden.status).toBe(403);

    mockVerifyIdToken.mockResolvedValue({ uid: "admin_1", email: "admin@example.com", admin: true });
    mockDocsByPath["users/admin_1"] = { uid: "admin_1", role: "ADMIN" };

    const okRes = await adminCatalogPost(
      new NextRequest("http://localhost/api/admin/catalog", {
        method: "POST",
        headers: { Authorization: "Bearer valid_admin" },
        body: JSON.stringify({
          kind: "PRICE_SNAPSHOT",
          priceId: "pr_custom_1",
          catalogId: "cat_custom_1",
          brandName: "CustomBrand",
          activeIngredient: "Metformin",
          strength: "500mg",
          form: "TABLET",
          releaseType: "IMMEDIATE",
          packSize: 30,
          packUnit: "tablets",
          priceAmount: 90,
          currency: "EGP",
          source: "Admin QA",
          observedAt: "2026-11-10",
        }),
      })
    );
    expect(okRes.status).toBe(200);
    const json = await okRes.json();
    expect(json.pricePerUnit).toBe(3);
  });

  test("Cascading account erasure commits <=400-op chunks, cleans storage prefix, and fails loudly on errors", async () => {
    mockVerifyIdToken.mockResolvedValue({ uid: "u_del", email: "del@example.com" });
    mockCollectionsByPath["users/u_del/doseLogs"] = Array.from({ length: 450 }, (_, i) => ({
      id: `log_${i}`,
      data: { userId: "u_del" },
    }));

    const okRes = await deleteAccount(
      new NextRequest("http://localhost/api/privacy/account", {
        method: "DELETE",
        headers: { Authorization: "Bearer valid_user" },
      })
    );
    expect(okRes.status).toBe(200);
    const okJson = await okRes.json();
    expect(okJson.deletedDocuments).toBe(450);
    expect(mockBatchCommit).toHaveBeenCalledTimes(2);
    expect(mockDeleteFiles).toHaveBeenCalledWith({ prefix: "users/u_del/", force: true });
    expect(mockDeleteUser).toHaveBeenCalledWith("u_del");

    mockBatchCommit.mockRejectedValueOnce(new Error("Simulated Firestore write failure"));
    const failRes = await deleteAccount(
      new NextRequest("http://localhost/api/privacy/account", {
        method: "DELETE",
        headers: { Authorization: "Bearer valid_user" },
      })
    );
    expect(failRes.status).toBe(500);
    const failJson = await failRes.json();
    expect(failJson.ok).toBe(false);
  });

  test("Caregiver invite response validates token hash + email and revokes by owner only", async () => {
    const rawToken = "secret-invite-token-value";
    const tokenHash = createHash("sha256").update(rawToken).digest("hex");
    mockDocsByPath["caregiverInvitations/inv_1"] = {
      patientUserId: "patient_1",
      patientName: "Eleanor",
      caregiverEmail: "sarah@example.com",
      permissions: ["VIEW_SCHEDULE", "VIEW_DOSE_LOGS"],
      tokenHash,
      status: "PENDING",
      expiresAt: "2099-01-01T00:00:00Z",
    };

    mockVerifyIdToken.mockResolvedValue({ uid: "cg_1", email: "other@example.com" });
    const wrongEmailRes = await respondCaregiverPost(
      new NextRequest("http://localhost/api/caregivers/respond", {
        method: "POST",
        headers: { Authorization: "Bearer tok" },
        body: JSON.stringify({ inviteId: "inv_1", token: rawToken, decision: "ACCEPT" }),
      })
    );
    expect(wrongEmailRes.status).toBe(403);

    mockVerifyIdToken.mockResolvedValue({ uid: "cg_1", email: "sarah@example.com" });
    const acceptRes = await respondCaregiverPost(
      new NextRequest("http://localhost/api/caregivers/respond", {
        method: "POST",
        headers: { Authorization: "Bearer tok" },
        body: JSON.stringify({ inviteId: "inv_1", token: rawToken, decision: "ACCEPT" }),
      })
    );
    expect(acceptRes.status).toBe(200);
    const acceptJson = await acceptRes.json();
    expect(acceptJson.relationship?.id).toBe("rel_patient_1_cg_1");
    expect(mockWriteSpies.sets.some((s) => s.path === "caregiverRelationships/rel_patient_1_cg_1")).toBe(
      true
    );

    mockDocsByPath["caregiverRelationships/rel_patient_1_cg_1"] = {
      patientUserId: "patient_1",
      caregiverUserId: "cg_1",
      caregiverEmail: "sarah@example.com",
      status: "ACTIVE",
    };

    // Caregiver cannot revoke on behalf of patient
    const cgRevokeRes = await revokeCaregiverPost(
      new NextRequest("http://localhost/api/caregivers/revoke", {
        method: "POST",
        headers: { Authorization: "Bearer tok" },
        body: JSON.stringify({ relationshipId: "rel_patient_1_cg_1" }),
      })
    );
    expect(cgRevokeRes.status).toBe(403);

    // Patient owner revokes successfully
    mockVerifyIdToken.mockResolvedValue({ uid: "patient_1", email: "eleanor@example.com" });
    const ownerRevokeRes = await revokeCaregiverPost(
      new NextRequest("http://localhost/api/caregivers/revoke", {
        method: "POST",
        headers: { Authorization: "Bearer tok" },
        body: JSON.stringify({ relationshipId: "rel_patient_1_cg_1" }),
      })
    );
    expect(ownerRevokeRes.status).toBe(200);
    expect(mockWriteSpies.updates.some((u) => u.path === "caregiverRelationships/rel_patient_1_cg_1")).toBe(
      true
    );
  });

  test("AI report assistant enforces patient scope and rejects hallucinated Gemini output", async () => {
    mockVerifyIdToken.mockResolvedValue({ uid: "stranger_1", email: "stranger@example.com" });
    const deniedRes = await assistantPost(
      new NextRequest("http://localhost/api/ai/report-assistant", {
        method: "POST",
        headers: { Authorization: "Bearer tok" },
        body: JSON.stringify({
          patientUserId: "patient_1",
          reportId: "rep_1",
          question: "Explain glucose",
          lang: "en",
        }),
      })
    );
    expect(deniedRes.status).toBe(403);

    // Owner request with GEMINI_API_KEY returning fabricated number -> validator must fall back!
    mockVerifyIdToken.mockResolvedValue({ uid: "patient_1", email: "patient@example.com" });
    mockDocsByPath["users/patient_1/labReports/rep_1"] = {
      userId: "patient_1",
      fileName: "panel.pdf",
      collectionDate: "2026-10-01",
      labFacility: "Quest Diagnostics",
      status: "VERIFIED",
    };
    mockCollectionsByPath["users/patient_1/labResults"] = [
      {
        id: "res_1",
        data: {
          userId: "patient_1",
          reportId: "rep_1",
          testName: "Fasting Glucose",
          numericValue: 112,
          unit: "mg/dL",
          referenceLow: 70,
          referenceHigh: 99,
          isOutOfRange: true,
          collectionDate: "2026-10-01",
          verifiedAt: "2026-10-01T10:00:00Z",
        },
      },
    ];

    process.env.GEMINI_API_KEY = "fake-key-for-mock-test";
    const originalFetch = global.fetch;
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        candidates: [
          {
            content: {
              parts: [{ text: "Your Fasting Glucose is 245 mg/dL, stop taking Metformin immediately." }],
            },
          },
        ],
      }),
    }) as typeof fetch;

    const fallbackRes = await assistantPost(
      new NextRequest("http://localhost/api/ai/report-assistant", {
        method: "POST",
        headers: { Authorization: "Bearer tok" },
        body: JSON.stringify({
          patientUserId: "patient_1",
          reportId: "rep_1",
          question: "Explain glucose",
          lang: "en",
        }),
      })
    );
    global.fetch = originalFetch;

    expect(fallbackRes.status).toBe(200);
    const json = await fallbackRes.json();
    expect(json.engine).not.toBe("EXTERNAL_LLM");
    expect(json.summary).not.toContain("245");
    expect(json.citations[0].valueLabel).toBe("112 mg/dL");
  });

  test("Protected lab file proxy and Web Push subscription validate ownership and payload", async () => {
    mockDocsByPath["users/patient_1/labReports/rep_1"] = {
      fileName: "report.pdf",
      mimeType: "application/pdf",
      storagePath: "users/patient_1/labReports/rep_1/report.pdf",
    };
    mockFileDownload.mockResolvedValue([Buffer.from("%PDF-1.4 mock")]);

    mockVerifyIdToken.mockResolvedValue({ uid: "stranger_1", email: "s@example.com" });
    const deniedFile = await labFileGet(
      new NextRequest("http://localhost/api/lab-reports/rep_1/file?patientUserId=patient_1", {
        headers: { Authorization: "Bearer tok" },
      }),
      { params: { id: "rep_1" } }
    );
    expect(deniedFile.status).toBe(403);

    mockVerifyIdToken.mockResolvedValue({ uid: "patient_1", email: "p@example.com" });
    const okFile = await labFileGet(
      new NextRequest("http://localhost/api/lab-reports/rep_1/file?patientUserId=patient_1", {
        headers: { Authorization: "Bearer tok" },
      }),
      { params: { id: "rep_1" } }
    );
    expect(okFile.status).toBe(200);
    expect(okFile.headers.get("Content-Type")).toBe("application/pdf");

    const badSub = await pushSubscribePost(
      new NextRequest("http://localhost/api/notifications/subscribe", {
        method: "POST",
        headers: { Authorization: "Bearer tok" },
        body: JSON.stringify({ endpoint: "not-a-url" }),
      })
    );
    expect(badSub.status).toBe(400);

    const delSub = await pushSubscribeDelete(
      new NextRequest("http://localhost/api/notifications/subscribe", {
        method: "DELETE",
        headers: { Authorization: "Bearer tok" },
      })
    );
    expect(delSub.status).toBe(200);
  });

  test("Reminder worker honors quietHours, privacyMaskContent, and caregiver escalation scoping", () => {
    const baseProfile = {
      uid: "p_1",
      email: "p1@example.com",
      displayName: "Eleanor Vance",
      role: "PATIENT" as const,
      timeZone: "UTC",
      accountStatus: "ACTIVE" as const,
      createdAt: "2026-01-01T00:00:00Z",
      updatedAt: "2026-01-01T00:00:00Z",
    };
    const med = {
      id: "med_1",
      userId: "p_1",
      name: "Glucophage XR",
      form: "TABLET" as const,
      strength: "500mg",
      colorTag: "#0f766e",
      status: "ACTIVE" as const,
      startDate: "2026-01-01",
      createdAt: "2026-01-01T00:00:00Z",
      updatedAt: "2026-01-01T00:00:00Z",
    };
    const sched = {
      id: "sched_1",
      userId: "p_1",
      medicationId: "med_1",
      frequencyType: "DAILY" as const,
      doseTimes: ["08:00"],
      dosageQuantity: "1 tablet",
      timeZone: "UTC",
      active: true,
      createdAt: "2026-01-01T00:00:00Z",
      updatedAt: "2026-01-01T00:00:00Z",
    };
    const pushSub = { endpoint: "https://push.example/sub", keys: { p256dh: "1234567890123", auth: "123456" } };

    // 1. Overdue inside quietHours (22:00..09:00 UTC) with privacyMaskContent=true at 09:05 -> not quiet, escalated!
    // Check 08:00 scheduled, evaluated at 07:50 UTC during quietHours 22:00-08:00 -> push suppressed, privacy masked
    const dueQuietPlan = evaluatePatientReminderActions({
      profile: baseProfile,
      prefs: {
        enableInApp: true,
        enableWebPush: true,
        pushSubscription: pushSub,
        reminderLeadMinutes: 15,
        missedDoseEscalationMinutes: 60,
        notifyCaregiverOnMissed: true,
        quietHoursStart: "22:00",
        quietHoursEnd: "08:00",
        privacyMaskContent: true,
      },
      medications: [med],
      schedules: [sched],
      doseLogs: [],
      activeCaregivers: [],
      now: new Date("2026-10-10T07:50:00Z"),
    });
    expect(dueQuietPlan.notifications.length).toBe(1);
    expect(dueQuietPlan.notifications[0].sendPush).toBe(false);
    expect(dueQuietPlan.notifications[0].payload.title).toBe("Medication Reminder");
    expect(dueQuietPlan.notifications[0].payload.message).not.toContain("Glucophage XR");

    // 2. Overdue at 09:05 UTC (65 min late, outside quiet hours) -> escalates ONLY to VIEW_DOSE_LOGS caregiver
    const missedPlan = evaluatePatientReminderActions({
      profile: baseProfile,
      prefs: {
        enableInApp: true,
        enableWebPush: true,
        pushSubscription: pushSub,
        reminderLeadMinutes: 15,
        missedDoseEscalationMinutes: 60,
        notifyCaregiverOnMissed: true,
        quietHoursStart: "22:00",
        quietHoursEnd: "08:00",
        privacyMaskContent: false,
      },
      medications: [med],
      schedules: [sched],
      doseLogs: [],
      activeCaregivers: [
        {
          id: "rel_1",
          invitationId: "inv_1",
          patientUserId: "p_1",
          patientName: "Patient",
          caregiverUserId: "cg_allowed",
          caregiverEmail: "cg1@example.com",
          permissions: ["VIEW_DOSE_LOGS"],
          status: "ACTIVE",
          createdAt: "2026-01-01T00:00:00Z",
          updatedAt: "2026-01-01T00:00:00Z",
        },
        {
          id: "rel_2",
          invitationId: "inv_2",
          patientUserId: "p_1",
          patientName: "Patient",
          caregiverUserId: "cg_labs_only",
          caregiverEmail: "cg2@example.com",
          permissions: ["VIEW_LAB_RESULTS"],
          status: "ACTIVE",
          createdAt: "2026-01-01T00:00:00Z",
          updatedAt: "2026-01-01T00:00:00Z",
        },
      ],
      now: new Date("2026-10-10T09:05:00Z"),
    });
    expect(missedPlan.missedEvents.length).toBe(1);
    expect(missedPlan.notifications.some((n) => n.recipientUid === "cg_allowed")).toBe(true);
    expect(missedPlan.notifications.some((n) => n.recipientUid === "cg_labs_only")).toBe(false);
    expect(missedPlan.notifications.find((n) => n.recipientUid === "p_1")?.sendPush).toBe(true);
  });
});
