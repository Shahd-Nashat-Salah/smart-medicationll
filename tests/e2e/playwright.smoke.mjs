import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import path from "node:path";
import { chromium } from "playwright-core";

const PORT = 3107;
const BASE_URL = `http://127.0.0.1:${PORT}`;
const CHROME_PATH = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";

async function waitForHealth(timeoutMs = 25_000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(`${BASE_URL}/api/health`);
      if (res.ok) {
        return await res.json();
      }
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 400));
  }
  throw new Error(`Timed out waiting for Next.js production server at ${BASE_URL}`);
}

async function run() {
  const nextBin = path.join(process.cwd(), "node_modules", "next", "dist", "bin", "next");
  const server = spawn(process.execPath, [nextBin, "start", "-p", String(PORT), "-H", "127.0.0.1"], {
    cwd: process.cwd(),
    env: {
      ...process.env,
      NODE_ENV: "production",
      ALLOW_DEMO_API_TOKEN: "true",
    },
    stdio: ["ignore", "pipe", "pipe"],
  });

  let stderrBuf = "";
  server.stderr?.on("data", (d) => {
    stderrBuf += d.toString();
  });

  let browser;
  try {
    const health = await waitForHealth();
    assert.equal(health.status, "HEALTHY", "Server /api/health must return HEALTHY");
    console.log(`  PASS: Production server healthy at ${BASE_URL}`);

    // 1. Live HTTP unauthenticated fail-closed API checks
    for (const [method, endpoint] of [
      ["POST", "/api/extract/lab-report"],
      ["POST", "/api/ai/report-assistant"],
      ["DELETE", "/api/privacy/account"],
      ["POST", "/api/admin/catalog"],
      ["POST", "/api/jobs/reminders"],
    ]) {
      const res = await fetch(`${BASE_URL}${endpoint}`, { method });
      assert.equal(res.status, 401, `Unauthenticated ${method} ${endpoint} must return 401`);
    }
    console.log("  PASS: Live server rejects unauthenticated protected API requests with 401");

    // 2. Launch Headless Chrome via playwright-core
    browser = await chromium.launch({
      executablePath: CHROME_PATH,
      headless: true,
    });

    const context = await browser.newContext({ viewport: { width: 1280, height: 860 } });
    const page = await context.newPage();

    const pageErrors = [];
    const consoleErrors = [];
    const server5xx = [];

    page.on("pageerror", (err) => pageErrors.push(err.message));
    page.on("console", (msg) => {
      if (msg.type() === "error") {
        consoleErrors.push(msg.text());
      }
    });
    page.on("response", (res) => {
      if (res.status() >= 500) {
        server5xx.push(`${res.status()} ${res.url()}`);
      }
    });

    // Landing page
    await page.goto(BASE_URL, { waitUntil: "domcontentloaded" });
    await page.waitForSelector("h1", { timeout: 10_000 });
    assert.ok((await page.title()).length > 0, "Landing page must have a document title");
    console.log("  PASS: Landing page renders cleanly");

    // Demo Patient Sign-in
    await page.goto(`${BASE_URL}/login`, { waitUntil: "domcontentloaded" });
    await page.getByRole("button", { name: "Patient Preview" }).click();
    await page.waitForURL("**/dashboard", { timeout: 15_000 });
    await page.waitForSelector("h1", { timeout: 10_000 });
    console.log("  PASS: Demo Patient signed in -> /dashboard");

    // Reload persistence test (Demo Auth hydration)
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.waitForSelector("h1", { timeout: 10_000 });
    assert.ok(page.url().includes("/dashboard"), "Session must survive page reload cleanly");
    console.log("  PASS: Demo session persists across full reload");

    // Medications list & New Medication duplicate ingredient alert + pharmacist disclaimer
    await page.goto(`${BASE_URL}/medications`, { waitUntil: "domcontentloaded" });
    await page.waitForSelector("h1", { timeout: 10_000 });
    await page.goto(`${BASE_URL}/medications/new`, { waitUntil: "domcontentloaded" });
    await page.waitForSelector("button:has-text('Cidophage 500mg')", { timeout: 10_000 });
    await page.getByRole("button", { name: /Cidophage 500mg/i }).click();
    await page.waitForSelector("text=Duplicate Active Ingredient", { timeout: 10_000 });
    await page.waitForSelector("text=confirm any duplicate therapy or interaction risk", {
      timeout: 10_000,
    });
    console.log("  PASS: /medications/new detects duplicate active ingredient + renders safety notice");

    // Cost comparison XR/IR separation check
    await page.goto(`${BASE_URL}/medications/cost-comparison`, { waitUntil: "domcontentloaded" });
    await page.waitForSelector("h1", { timeout: 10_000 });
    await page.waitForSelector("text=Glucophage XR", { timeout: 10_000 });
    console.log("  PASS: /medications/cost-comparison renders pricing comparison cleanly");

    // Lab Upload -> Review -> Grounded Assistant -> Confirm -> Results -> Trends
    await page.goto(`${BASE_URL}/lab-reports/upload`, { waitUntil: "domcontentloaded" });
    await page.waitForSelector("button:has-text('Load Sample Clinical Report')", { timeout: 10_000 });
    await page.getByRole("button", { name: /Load Sample Clinical Report/i }).click();
    await page.getByRole("button", { name: /Extract Biomarkers & Review/i }).click();
    await page.waitForURL("**/lab-reports/rep_*", { timeout: 15_000 });
    await page.waitForSelector("text=Hemoglobin A1c", { timeout: 10_000 });

    // Confirm and commit biomarkers
    const commitBtn = page.getByRole("button", { name: /Confirm|Verify/i }).first();
    await commitBtn.click();
    await page.waitForURL("**/lab-results", { timeout: 15_000 });
    await page.waitForSelector("h1", { timeout: 10_000 });
    console.log("  PASS: Lab report extraction -> clinical review -> verification committed");

    await page.goto(`${BASE_URL}/lab-results/trends`, { waitUntil: "domcontentloaded" });
    await page.waitForSelector("h1", { timeout: 10_000 });

    // Secondary routes + Admin role guard
    for (const route of [
      "/dose-history",
      "/schedules",
      "/timeline",
      "/caregivers",
      "/settings/notifications",
      "/settings/privacy",
    ]) {
      await page.goto(`${BASE_URL}${route}`, { waitUntil: "domcontentloaded" });
      await page.waitForSelector("h1", { timeout: 10_000 });
    }

    await page.goto(`${BASE_URL}/admin`, { waitUntil: "domcontentloaded" });
    await page.waitForSelector("text=Administrator Role Required", { timeout: 10_000 });
    console.log("  PASS: All dashboard subpages load and /admin enforces ADMIN role guard");

    // Demo Caregiver Preview flow
    await page.goto(`${BASE_URL}/login`, { waitUntil: "domcontentloaded" });
    await page.waitForSelector("button:has-text('Caregiver Preview')", { timeout: 10_000 });
    await page.getByRole("button", { name: "Caregiver Preview" }).click();
    await page.waitForURL("**/dashboard", { timeout: 15_000 });
    await page.waitForSelector("h1", { timeout: 10_000 });
    console.log("  PASS: Demo Caregiver signed in -> /dashboard");

    assert.deepEqual(pageErrors, [], `Uncaught pageerrors detected: ${pageErrors.join(" | ")}`);
    assert.deepEqual(consoleErrors, [], `Console errors detected: ${consoleErrors.join(" | ")}`);
    assert.deepEqual(server5xx, [], `5xx responses detected: ${server5xx.join(" | ")}`);
    console.log("  PASS: Zero pageerrors, zero console errors, and zero 5xx responses");
  } finally {
    if (browser) await browser.close();
    server.kill("SIGTERM");
    await new Promise((r) => setTimeout(r, 300));
    if (stderrBuf.includes("EADDRINUSE")) {
      console.error("Port collision on E2E run:", stderrBuf);
    }
  }
}

run().catch((err) => {
  console.error("E2E Smoke Test Failed:", err);
  process.exit(1);
});
