# Phase 5 — Quality Assurance & Verification Checklists (`08-quality-assurance.md`)

> **Purpose:** Actionable sign-off gates ensuring every redesigned screen and component passes **Responsive Breakpoints**, **WCAG 2.2 AA Accessibility**, **Three-Theme Visual Consistency**, and **End-to-End Interaction Integrity** prior to merge.

---

## 1. Responsive Breakpoint Verification Checklist (`320px–1600px+`)

Run verification across all **25 routes** plus Mobile Navigation Drawer, Modals, and Popovers using Chrome DevTools / headless CDP at concrete widths matching [`04-design-system.md`](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/docs/ui-ux/04-design-system.md):

| Check ID | Viewport Tier | Exact Test Widths | Explicit Pass Criteria |
|---|---|---|---|
| `QA-RSP-01` | **Small Mobile** | `320x568`, `360x740` | `documentElement.scrollWidth <= window.innerWidth` (`0px` overflow); Landing header does not truncate `"SmartMed"`; `/dashboard` micro-KPIs display full readable labels (never `"ACTIVE..."` / `"PENDI..."`); `/login` Demo Preview buttons align cleanly without wrapping collisions; `/medications/cost-comparison` shows alternative results without buried scrolling. |
| `QA-RSP-02` | **Standard Mobile** | `375x812`, `390x844` | Mobile Drawer includes visible `44x44px` `X` close button and locks background scroll; `/register` legal text maintains natural line height around `"Terms"` and `"Privacy Policy"` links; `/lab-results`, `/lab-reports/[id]`, `/lab-results/trends`, and `/dose-history` render **Stacked Mobile Cards** instead of `539–722px` horizontal-scrolling tables; adherence dose actions sit visible cleanly without crowding. |
| `QA-RSP-03` | **Large Mobile** | `430x932`, `480x854` | Two-column compact KPI tiles and 2-up day/schedule controls align without orphan wrapped single items; Modals render as bottom-anchored sheets fitting inside viewport with reachable footer actions above soft keyboard inset. |
| `QA-RSP-04` | **Tablet Portrait/Landscape** | `600x960`, `768x1024`, `834x1194` | Sidebar defaults to collapsed drawer toggle (`< 900px` or `< 1024px`); Topbar controls (`Menu`, `Timezone`, `Patient Switcher`, `Bell`, `Language`, `Lighting`, `Profile`, `Sign Out`) never clip off right edge (`element.getBoundingClientRect().right <= innerWidth`); CTA buttons (`Add New Medication`) stay single-line (`whitespace-nowrap`). |
| `QA-RSP-05` | **Laptop** | `1024x768`, `1200x800` | Persistent Sidebar (`w-60`/`w-64`) + `Topbar` Demo Persona switcher fit with generous horizontal breathing room; `/dashboard` `Take`/`Skip` card buttons never force premature wrapping. |
| `QA-RSP-06` | **Desktop** | `1280x800`, `1440x900` | Caregiver view displays compact single session strip + **adherence ring + daily schedule visible above `y = 900px`**; `/lab-reports/[id]` splits candidate review + source doc/assistant cleanly; `/medications/new` collapsible sections fit comfortably without vast sparse gaps. |
| `QA-RSP-07` | **Large Desktop** | `1600x1000`, `1920x1080` | Content container remains anchored (`max-w-[1360px]` centered within main pane; forms capped at `max-w-3xl` / `max-w-2xl` so line length stays `<= 75ch`); Topbar aligns smoothly with container edges rather than floating uncomfortably wide. |

---

## 2. Accessibility Verification Checklist (WCAG 2.2 AA & Arabic RTL)

- [ ] **Contrast Math (`contrast-check.mjs` Re-Run Zero Fails):**
  - Every normal-text foreground token (`<= 18px` / non-bold) achieves **`>= 4.5:1`** in Daylight, Warm Comfort, and Midnight Dark (`--accent-primary`, `--clinical-success-text`, `--clinical-warning-text`, `--clinical-danger-text`, `--label-tertiary`).
  - Solid buttons (`Primary`, `Success`, `Warning`, `Danger`) achieve **`>= 4.5:1`** label contrast in all 3 modes (especially Dark Mode `#042F2E` on `#2DD4BF` = `7.77:1`).
  - Interactive borders (`Input`, `Select`, `Switch`, `Checkbox`, unselected `Tabs`) achieve **`>= 3.0:1`** UI boundary contrast (WCAG SC 1.4.11).
- [ ] **Heading Outline & Landmarks:**
  - Verify `document.querySelectorAll('h1').length === 1` on **every one of the 25 routed pages + error/404 boundaries** (Sidebar logo must NOT be an `<h1>`).
  - Verify monotonic nesting (`h1 -> h2 -> h3`) with no skipped `h2 -> h4` jumps (`axe-core` rule `heading-order`).
  - Semantic landmarks present: `<header>`, `<nav aria-label="...">`, `<main>`, `<footer>` (where applicable).
- [ ] **Form Labels & Error Announcements (`0` Unlabeled Inputs):**
  - Every `<input>`, `<select>`, and `<textarea>` (search bars, time slots, quiet hours, disabled email, confirmation inputs, toggles, inline lab table cells) resolves a non-empty computed `accessibleName`.
  - Required/invalid submissions attach `aria-invalid="true"` + `aria-describedby` linking visible error messages cleanly.
  - All `Switch` components expose `role="switch"` and `aria-checked="true|false"`.
- [ ] **Touch Targets (`WCAG 2.5.8` / Apple HIG `44x44`):**
  - All standalone interactive buttons, topbar triggers (`LanguageToggle`, `LightingControl`, `Bell`, `Sign Out`, `Demo Switcher`), `TabsTrigger`, swatch pickers, chip filters, and card navigation links measure **`>= 44px` tall and `>= 44px` wide** (except true flowing inline text links inside body copy).
- [ ] **Keyboard Navigation, Focus Trap & Screen Reader Etiquette:**
  - Opening any `Modal` or the Mobile Drawer traps `Tab` / `Shift+Tab` inside the overlay, focuses the first meaningful interactive element, closes on `Escape`, and returns focus to the triggering element upon close.
  - Arrow keys (`Left` / `Right` — reversed in RTL!) navigate `TabsList` and `LightingControl` menus; Notification popover items respond to `Enter`/`Space` and `Escape`.
  - Passive `Alert` banners (`info` / disclaimers) use `role="status"` / `role="region"` (`aria-live="polite"`) rather than interrupting initial page focus with `role="alert"`.
- [ ] **Reduced Motion & Arabic RTL Symmetry:**
  - Enabling OS `prefers-reduced-motion: reduce` disables pulse/slide/scale animations (only brief opacity transitions remain) and pauses Recharts chart sweep (`isAnimationActive={false}`).
  - Switching `LanguageToggle` to Arabic (`ar`) sets `<html lang="ar" dir="rtl">`: all directional arrows rotate cleanly (`rtl:rotate-180`), dosages (`<bdi dir="ltr">500 mg</bdi>`) & times (`<bdi dir="ltr">08:00</bdi>`) keep LTR numeral order without punctuation inversion, Recharts `XAxis`/`YAxis` mirror properly, and `DELETE` confirmation works cleanly in Arabic.

---

## 3. Visual Consistency Checklist

- [ ] **Unified Color & Lighting Parity (Daylight, Warm Comfort, Midnight Dark):**
  - Zero raw `bg-white dark:bg-slate-900` bypasses remaining on shared UI components; strength pills (`500 mg`), notification popovers, reminder banners, and Recharts gridlines/axes pull CSS variables (`--surface-card`, `--border-hairline`, `--label-secondary`).
  - Zero `#0284c7` sky blue remains in [`manifest.json`](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/public/manifest.json), [`icon-192.svg`](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/public/icon-192.svg), or [`icon-512.svg`](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/public/icon-512.svg).
- [ ] **Typography, Scale & Radii:**
  - `Inter` and `IBM Plex Sans Arabic` render cleanly in `getComputedStyle(document.body).fontFamily`.
  - All dashboard `<h1>` headings share unified scale (`24px` mobile / `28px` desktop) — `/timeline` matches `/medications` & `/dashboard`.
  - No `text-[10px]` / `text-[11px]` micro-labels remain; minimum readable UI caption is `12px`; all numerical readouts (`%`, times, prices, biomarker values) use `tabular-nums`.
  - Corner radius adheres strictly to `6px` (badges), `10px` (controls), `14px` (cards/tables), `18px` (modals), `9999px` (circular pills/swatches).
- [ ] **Charts & Clinical Hygiene:**
  - `/lab-results/trends` displays green `"Normal Range Band"` (`ReferenceArea`) reliably even when readings lie far above reference bounds (`HbA1c` `6.8%` vs `4.0–5.6%`).
  - Out-of-range chart markers pair color with distinct shape/ring styling (`never color alone`).
  - Zero developer requirement IDs (`(FR-10)`, `(FR-13)`), internal enum tokens (`NATIVE_FALLBACK`), or `Sparkles` AI icons appear on patient screens.

---

## 4. Interaction & Functional State Checklist

| Area | Verification Test Steps | Expected Behavioral Outcome |
|---|---|---|
| **Auth Persistence & Shell Isolation** | 1. Toggle `Remember me` (or verify documented policy) on `/login`.<br>2. Visit `/caregivers/accept?inviteId=x&token=y` while signed **out**. | Session behavior matches tested Firebase persistence cleanly; unauthenticated `/caregivers/accept` renders `InviteOnboardingShell` with zero Dashboard Sidebar or `Sign Out` button. |
| **Caregiver Multi-Patient Propagation** | 1. Switch to `Sarah Vance` Caregiver Demo -> select `Eleanor Vance`.<br>2. Visit `/dashboard`, `/medications`, `/medications/med_metformin_01`, `/schedules`, `/dose-history`, `/timeline`, `/lab-reports`, `/lab-reports/rep_quest_01`, `/lab-results`, `/lab-results/trends`. | **Every single route** loads `Eleanor Vance`'s data (`activePatientId`), displays the compact `"Viewing: Eleanor Vance (Read-Only)"` strip, and suppresses unauthorized Edit/Archive/Pause/Confirm CTAs. |
| **Adherence Math & Dose Undo** | 1. On `/dashboard` with `1 taken, 1 skipped, 2 pending` (`4 total`), inspect Adherence Hub.<br>2. Click `Mark Taken`, then click `Undo` inside Toast within 8s.<br>3. Open `Skip` modal -> submit reason -> view `/dose-history`. | Card reconciles `33%` (`1 taken • 1 skipped • 2 left`) transparently; `Undo` restores `Pending` slot cleanly; `/dose-history` displays `actualTakenAt` timestamp. |
| **Destructive Safety Gates** | 1. Click `Archive` on `/medications` & `/medications/[id]`.<br>2. Click `Revoke Access` on `/caregivers`.<br>3. Open Delete Account modal on `/settings/privacy` in both `en` & `ar`. | Each destructive action requires explicit Confirmation `Modal` (`backdrop click disabled` on Delete); Deletion prompt accepts localized/email match smoothly. |
| **Lab Extraction & Cross-Navigation** | 1. Drag & drop a PDF/image onto `/lab-reports/upload`.<br>2. Open verified `rep_quest_01` on `/lab-reports/[id]`.<br>3. Sidebar click `Lab Results` -> click `View Trend ->` on `LDL Cholesterol`. | Drag-drop fires file handler + shows OCR progress; `rep_quest_01` shows verified rows or `"View Verified Biomarkers ->"` (never blank headers!); `/lab-results/trends?biomarker=LDL%20Cholesterol` pre-selects `LDL Cholesterol`. |
| **Settings Synchronization** | 1. Update `Display Name` + `TimeZone` on `/settings/profile` -> Save.<br>2. View `/settings` Appearance section.<br>3. Toggle Web Push + Quiet Hours on `/settings/notifications` -> reload page. | `Topbar` profile & timezone pills update **without full page refresh**; `/settings` displays 4-card visual `LightingControl variant="full"`; notification switches persist and reload cleanly in both EN and AR. |
| **Clean Build Chunk Integrity** | Run `npx next build && npx next start` (single server, no concurrent `.next` race) and sweep all 25 routes cleanly. | `0` HTTP 404/500 responses on CSS/JS chunks across all routes (verifies `/lab-results/trends@1440` renders full styled view without `task-167`/`3000` dev contention). |
