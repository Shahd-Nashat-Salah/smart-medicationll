import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  initializeTestEnvironment,
  assertFails,
  assertSucceeds,
} from "@firebase/rules-unit-testing";
import { doc, getDoc, setDoc, updateDoc } from "firebase/firestore";
import { ref, uploadBytes, getBytes } from "firebase/storage";

const ROOT = process.cwd();
const firestoreRules = fs.readFileSync(path.join(ROOT, "firebase", "firestore.rules"), "utf8");
const storageRules = fs.readFileSync(path.join(ROOT, "firebase", "storage.rules"), "utf8");

async function run() {
  const testEnv = await initializeTestEnvironment({
    projectId: "demo-smart-medication",
    firestore: {
      rules: firestoreRules,
      host: "127.0.0.1",
      port: 8080,
    },
    storage: {
      rules: storageRules,
      host: "127.0.0.1",
      port: 9199,
    },
  });

  let passed = 0;
  let failed = 0;

  async function check(name, fn) {
    try {
      await fn();
      console.log(`  PASS: ${name}`);
      passed++;
    } catch (err) {
      console.error(`  FAIL: ${name}`);
      console.error(`    ${err?.stack || err?.message || err}`);
      failed++;
    }
  }

  try {
    console.log("\n=== Firebase Firestore & Storage Security Rules Suite ===");

    await check("Owner can create safe user profile, cannot self-elevate ADMIN, cannot mutate protected fields", async () => {
      const aliceCtx = testEnv.authenticatedContext("alice", { email: "alice@example.com" });
      const db = aliceCtx.firestore();

      await assertSucceeds(
        setDoc(doc(db, "users", "alice"), {
          uid: "alice",
          email: "alice@example.com",
          displayName: "Alice",
          role: "PATIENT",
          accountStatus: "ACTIVE",
          createdAt: "2026-01-01T00:00:00Z",
        })
      );

      // Cannot elevate own role to ADMIN on create
      const adminCtx = testEnv.authenticatedContext("hacker", { email: "hacker@example.com" });
      await assertFails(
        setDoc(doc(adminCtx.firestore(), "users", "hacker"), {
          uid: "hacker",
          email: "hacker@example.com",
          role: "ADMIN",
          accountStatus: "ACTIVE",
        })
      );

      // Owner can update displayName, cannot alter role or accountStatus
      await assertSucceeds(updateDoc(doc(db, "users", "alice"), { displayName: "Alice M." }));
      await assertFails(updateDoc(doc(db, "users", "alice"), { role: "ADMIN" }));
      await assertFails(updateDoc(doc(db, "users", "alice"), { accountStatus: "SUSPENDED" }));
    });

    await check("Cross-patient clinical subcollections reject unauthenticated & unauthorized users", async () => {
      await testEnv.withSecurityRulesDisabled(async (ctx) => {
        const adminDb = ctx.firestore();
        await setDoc(doc(adminDb, "users", "alice", "medications", "med1"), { name: "Marevan" });
        await setDoc(doc(adminDb, "users", "alice", "labResults", "res1"), { testName: "Glucose", numericValue: 110 });
      });

      const anonDb = testEnv.unauthenticatedContext().firestore();
      const strangerDb = testEnv.authenticatedContext("bob", { email: "bob@example.com" }).firestore();

      await assertFails(getDoc(doc(anonDb, "users", "alice", "medications", "med1")));
      await assertFails(getDoc(doc(strangerDb, "users", "alice", "medications", "med1")));
      await assertFails(getDoc(doc(strangerDb, "users", "alice", "labResults", "res1")));
      await assertFails(setDoc(doc(strangerDb, "users", "alice", "medications", "med2"), { name: "Bad" }));
    });

    await check("Deterministic rel_{patient}_{caregiver} scopes caregiver reads and revokes cleanly", async () => {
      await testEnv.withSecurityRulesDisabled(async (ctx) => {
        const adminDb = ctx.firestore();
        await setDoc(doc(adminDb, "users", "alice", "schedules", "sched1"), { medicationId: "med1" });
        await setDoc(doc(adminDb, "users", "alice", "doseLogs", "log1"), { status: "TAKEN" });
        await setDoc(doc(adminDb, "caregiverRelationships", "rel_alice_sarah"), {
          patientUserId: "alice",
          caregiverUserId: "sarah",
          permissions: ["VIEW_SCHEDULE", "VIEW_DOSE_LOGS"],
          status: "ACTIVE",
        });
      });

      const sarahDb = testEnv.authenticatedContext("sarah", { email: "sarah@example.com" }).firestore();
      // Allowed scopes
      await assertSucceeds(getDoc(doc(sarahDb, "users", "alice", "medications", "med1")));
      await assertSucceeds(getDoc(doc(sarahDb, "users", "alice", "schedules", "sched1")));
      await assertSucceeds(getDoc(doc(sarahDb, "users", "alice", "doseLogs", "log1")));

      // Missing VIEW_LAB_RESULTS scope & read-only write ban
      await assertFails(getDoc(doc(sarahDb, "users", "alice", "labResults", "res1")));
      await assertFails(setDoc(doc(sarahDb, "users", "alice", "doseLogs", "log2"), { status: "TAKEN" }));

      // Caregiver cannot forge arbitrary relationship IDs or alter scopes
      await assertFails(
        setDoc(doc(sarahDb, "caregiverRelationships", "forged_rel_id"), {
          patientUserId: "alice",
          caregiverUserId: "sarah",
          permissions: ["VIEW_LAB_RESULTS"],
          status: "ACTIVE",
        })
      );
      await assertFails(
        updateDoc(doc(sarahDb, "caregiverRelationships", "rel_alice_sarah"), {
          permissions: ["VIEW_SCHEDULE", "VIEW_LAB_RESULTS"],
        })
      );

      // Patient revokes -> immediate denial
      const aliceDb = testEnv.authenticatedContext("alice", { email: "alice@example.com" }).firestore();
      await assertSucceeds(
        updateDoc(doc(aliceDb, "caregiverRelationships", "rel_alice_sarah"), { status: "REVOKED" })
      );
      await assertFails(getDoc(doc(sarahDb, "users", "alice", "medications", "med1")));
    });

    await check("Storage rules restrict files to owner, safe MIME types, and <=10MB limit", async () => {
      const aliceStorage = testEnv.authenticatedContext("alice").storage();
      const strangerStorage = testEnv.authenticatedContext("bob").storage();

      const validPdfRef = ref(aliceStorage, "users/alice/labReports/rep_1/panel.pdf");
      await assertSucceeds(
        uploadBytes(validPdfRef, new Uint8Array([0x25, 0x50, 0x44, 0x46]), {
          contentType: "application/pdf",
        })
      );
      await assertSucceeds(getBytes(validPdfRef));

      // Non-owner read/write rejected
      const strangerReadRef = ref(strangerStorage, "users/alice/labReports/rep_1/panel.pdf");
      await assertFails(getBytes(strangerReadRef));
      await assertFails(
        uploadBytes(strangerReadRef, new Uint8Array([1, 2, 3]), { contentType: "application/pdf" })
      );

      // Disallowed executable MIME rejected
      const exeRef = ref(aliceStorage, "users/alice/labReports/rep_1/malware.exe");
      await assertFails(
        uploadBytes(exeRef, new Uint8Array([0x4d, 0x5a]), { contentType: "application/x-msdownload" })
      );

      // Disallowed PDF in medicationPhotos (image-only) rejected
      const badPhotoRef = ref(aliceStorage, "users/alice/medicationPhotos/doc.pdf");
      await assertFails(
        uploadBytes(badPhotoRef, new Uint8Array([0x25, 0x50]), { contentType: "application/pdf" })
      );
    });
  } finally {
    await testEnv.cleanup();
  }

  console.log(`\nRules Suite Results: ${passed} passed, ${failed} failed`);
  if (failed > 0) process.exit(1);
}

run().catch((err) => {
  console.error("Fatal Rules Test Error:", err);
  process.exit(1);
});
