# Phase 3C & 5 — Page-by-Page Redesign Blueprint (`05-page-redesign-plan.md`)

> **Coverage:** Complete redesign specification for all **25 routed URL pages** plus [`error.tsx`](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/app/error.tsx) and [`not-found.tsx`](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/app/not-found.tsx).  
> **Token & Pattern Alignment:** Every layout applies [`04-design-system.md`](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/docs/ui-ux/04-design-system.md) tokens (`--surface-canvas`, `--surface-card`, `--accent-primary: #0F766E` Day / `#2DD4BF` Dark) and Apple HIG guidelines (`design-principles.md`, `layout.md`, `entering-data.md`, `right-to-left.md`).

---

## 1. Public, Legal & Auth Pages

### 1.1 `/` — Landing Page ([`src/app/page.tsx`](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/app/page.tsx))
- **Current Problems:** Header squeezes `"Smart..."` at `375px` (`02-landing-375-light.png`); `Sign In` vanishes under `640px`; `feature4Title`/`feature4Desc` in `translations.ts` go unused; small `12px` guest tour links lack `44px` hit height; footer WCAG label overstates compliance.
- **Proposed Layout:** Compact sticky top navbar with full `SmartMed` brand lockup + icon-only `LanguageToggle`/`LightingControl` pills (`min-h-[44px] min-w-[44px]`) on `<430px`, single concise `Sign In` link + primary `Get Started` pill, centered Hero with non-diagnostic calm callout, 4-card (2x2 on `md`, 4-col on `xl`) Clinical Pillar grid incorporating `feature4Title`, and structured footer.
- **New Visual Hierarchy:** `h1` Hero Display -> 1-line clinical value prop -> primary `Get Started` + secondary `Sign In` -> subtle card-bordered `"Explore Sample Account (Patient / Caregiver)"` strip -> calm non-diagnostic notice (`<aside>`, not `role="alert"`).
- **Component & Interaction Improvements:** Raise guest preview triggers to proper `Button variant="ghost" size="md"` (`44px` tall) with clear "Interactive Sandbox Preview" copy; show explicit non-blocking inline loading state during `signInAsDemo`.
- **Responsive Changes:** Hide secondary tagline badge `"Adherence Platform"` under `sm:` without ever truncating `"SmartMed"`; keep `Sign In` visible at all breakpoints (`>= 320px`).
- **Expected Impact:** Zero mobile header truncation, immediate returning-user sign-in on mobile, and clean 4-pillar feature clarity.

### 1.2 `/privacy` — Privacy Policy ([`src/app/privacy/page.tsx`](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/app/privacy/page.tsx))
- **Current Problems:** Hardcoded English; missing `LanguageToggle` / `LightingControl`; unused imports (`HeartPulse`, `Button`); no link to `/settings/privacy`.
- **Proposed Layout:** Reusable `PublicUtilityHeader` (`Return` back link + `LanguageToggle` + `LightingControl`) above centered `max-w-3xl` readable prose column (`68ch` measure) + bottom CTA banner linking signed-in users directly to `/settings/privacy` ("Manage Exports & Account Deletion ->").
- **Hierarchy & i18n:** Localized EN/AR headings & section prose via `translations.ts`; semantic `<main>` and `<article>` landmarks.
- **Responsive & Expected Impact:** Comfortable `16px` line height (`1.6`) on `320px–1600px+` without unused imports; parity for Arabic & low-glare reading.

### 1.3 `/terms` — Terms of Use ([`src/app/terms/page.tsx`](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/app/terms/page.tsx))
- **Current Problems:** Hardcoded English; no `LanguageToggle` / `LightingControl`; unused imports (`Button`, `ShieldCheck`).
- **Proposed Layout:** Shared `PublicUtilityHeader` + single high-contrast Warning Summary Box (`--clinical-warning-subtle` / `#92400E` Day text) + 3-section numbered clinical boundaries + sticky bottom "Return to Sign Up" / "Back Home" navigation.
- **Expected Impact:** Full bilingual legal transparency for both `en` and `ar` patient onboarding.

### 1.4 `/login` — Sign In ([`src/app/(auth)/login/page.tsx`](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/app/(auth)/login/page.tsx))
- **Current Problems:** Inert `"Remember me"` checkbox without persistence logic; demo preview buttons wrap unevenly at `320px` (`03-login-320-light.png`); missing password reveal toggle; lacks `LightingControl`; misses unified `<h1/>` hierarchy consistency vs auth siblings.
- **Proposed Layout:** Minimal auth top utility bar (`SmartMed` logo linking `/` on start + `LanguageToggle` + `LightingControl` on end) -> centered `max-w-[420px]` card -> Google OAuth button -> divider -> Email + Password (with `"Show/Hide password"` icon toggle) -> `Forgot password?` aligned on right/end -> full-width `Sign In` -> two-column segmented Demo Preview buttons below a clear separator.
- **Interaction & UX Improvements:** Remove or actually wire `"Remember me"` via Firebase `setPersistence(browserLocalPersistence | browserSessionPersistence)` (prefer removing non-functional checkbox clutter or explicitly wiring `browserSessionPersistence` opt-out per HIPAA/shared-device best practices!). Convert Patient/Caregiver demo links into stacked `min-h-[44px]` outlined pills below `375px` so icons never misalign with wrapped 2-line labels.
- **Expected Impact:** Honest authentication controls (`NO` fake checkbox), zero `320px` wrapping defects, and faster keyboard login.

### 1.5 `/register` — Create Account ([`src/app/(auth)/register/page.tsx`](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/app/(auth)/register/page.tsx))
- **Current Problems:** Zero `<h1>` (uses `<h2>`); `16x16px` checkbox; `inline-flex min-h-[44px]` links `"Terms"` and `"Privacy Policy"` inflate line heights and push the CTA off `375x812` (`05-register-375-light.png`); form labels & errors are English-only; no live password policy meter.
- **Proposed Layout:** Shared auth shell (`<h1>` page title) -> Google Sign-Up -> Email/Name/Password/Confirm fields with inline live password checklist (`8+ chars`, matching status) -> Custom `44x44px` hit-wrapper checkbox (`align-top`) + clean flowing paragraph copy with standard underline links styled with `py-1` block spacing or dedicated bottom legal link row instead of tall `inline-flex min-h-[44px]` inline anchors!
- **i18n & Accessibility:** Full EN/AR localization in `translations.ts`; semantic `<h1>`; localized inline field validation mapped to Firebase auth error codes.
- **Expected Impact:** Eliminates paragraph line-height distortion on `375px` mobile and raises mobile registration completion.

### 1.6 `/forgot-password` — Password Recovery ([`src/app/(auth)/forgot-password/page.tsx`](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/app/(auth)/forgot-password/page.tsx))
- **Current Problems:** Zero `<h1>` (`<h2>` only); English-only; missing `LanguageToggle` / `LightingControl`; displays raw Firebase error strings.
- **Proposed Layout:** Same Auth shell (`<h1>Reset Your Password</h1>` + `LanguageToggle`/`LightingControl`) -> single Email `Input` (`autoComplete="email"`, `enterKeyHint="send"`) -> clear confirmation state explaining spam folder check + cooldown resend timer -> `min-h-[44px]` `"Back to Sign In"` button.
- **Expected Impact:** Calm, localized recovery experience without exposing internal Firebase SDK strings.

### 1.7 Global Boundaries (`src/app/error.tsx` & `src/app/not-found.tsx`)
- **Current Problems:** Both use `<h2>` with **no `<h1>`**; English-only; route unauthenticated users directly to `/dashboard` (causing a jarring double redirect through `/login`).
- **Proposed Layout:** Semantic `<h1>` (`32px`/`24px`) inside `PublicUtilityHeader` + bilingual EN/AR fallback copy + smart primary CTA (`profile ? "/dashboard" : "/"` so guests return home cleanly while authenticated patients return to Care Hub).

---

## 2. Core Daily Adherence & Medication Pages

### 2.1 `/dashboard` — Daily Care Hub ([`src/app/(dashboard)/dashboard/page.tsx`](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/app/(dashboard)/dashboard/page.tsx))
- **Current Problems:**
  - Adherence Hub displays **`33%` alongside `1 of 4` and `2 remaining`**, hiding `skippedCount` (`shot-dashboard-375.png`, `1440.png`).
  - Micro-metric KPIs truncate to `"ACTIVE..."` / `"PENDI..."` at `320–375px`.
  - Tablet `768px` Topbar clips `Sign Out` off-screen (`shot-dashboard-768.png`).
  - Caregiver mode (`caregiver-dashboard-1440.png`) stacks **4 full-width alert banners**, pushing the adherence ring and dose schedule below the `900px` fold.
  - Heading jumps (`h2 -> h4`); Skip modal textarea lacks `htmlFor`; zero Undo on mistapped `Mark Taken`; `EmptyState` skipped; `Quick Access Card #2` creates caregiver context confusion.
- **Proposed Layout (`focus on Today's Regimen above the fold`):**
  1. **Unified Caregiver Context Ribbon (when `isCaregiverView`):** Single compact `48px` sticky pill strip (`"Viewing: Eleanor Vance • Read-Only • [2 Missed Alerts ->]"`) opening an expandable alert drawer/banner instead of stacking 4 giant blocks above the adherence card!
  2. **Header Row (`toolbars.md`):** Single page `<h1>` (`Good morning, Eleanor` / `Monitoring: Eleanor Vance`) + date chip on left; single `+ Add Medication` CTA (hidden for caregivers) on right (`whitespace-nowrap`).
  3. **Today's Dose Reminder Bar (`ActiveReminderAlert`):** Inline contextual card with `"Take Now"`, `"Snooze 15m"`, and `"Skip"` actions — never blocking navigation or stacking above `Alert` banners.
  4. **Calibrated Adherence Hub (`desktop 7/5 asymmetric or balanced flex`):**
     - Circular ring (`% taken vs due`) + crystal-clear breakdown: **`"1 taken • 1 skipped • 2 remaining (4 today)"`** so percentages and counts always reconcile mathematically (`1 / 3 non-skipped = 33%` or `1 / 4 = 25%` clearly explained!).
     - Replace crushed 3-column micro-grid under `430px` with **`2x2` or wrapping `flex-wrap` `MetricCard` tiles** (full unwrapped labels: `Active Meds`, `Remaining`, `Pending Labs`), keeping KPI numbers in `tabular-nums`.
  5. **Chronological Regimen Sections (`<h2>Today's Regimen</h2>` -> `<h3>Morning / Afternoon / Evening</h3>`):**
     - Clear card list with 44px+ `"Skip"` (outlined, neutral warning ink `#B45309`) and `"Mark Taken"` (high-contrast `#047857` / `#0F766E` with white text `5.47:1`).
     - Logging `"Mark Taken"` triggers an **8-second Toast with `[Undo]`** (`undo-and-redo.md`) so tremor mistaps are effortlessly reversible!
     - Tapping a medication title or pill thumbnail navigates to `/medications/[id]`.
  6. **Quick Actions Grid (`grid-cols-1 sm:grid-cols-2` with proper `<h3>` headings):** Hide irrelevant self-caregiver management card when `isCaregiverView === true`, replacing with `"Switch Patient / End View"` or `"Approved Scopes Summary"`.
- **Responsive Changes:** `320px–429px` shows `2-col` micro-KPIs + full-width stacked action buttons inside dose cards; `600px–899px` collapses Sidebar by default (fixing `768px` overflow completely); `1280px+` uses two-column secondary cards alongside crisp adherence hero.
- **Expected Impact:** Doses move above the fold on mobile & caregiver desktop, adherence numbers build clinical trust, `320px`/`768px` clipping drops to `0`, and accidental taps are recoverable.

### 2.2 `/medications` — Prescriptions Directory ([`src/app/(dashboard)/medications/page.tsx`](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/app/(dashboard)/medications/page.tsx))
- **Current Problems:** `TabsTrigger` (`36px` tall), `"Details"`/`"Edit ->"` (`<44px` width), search bar unlabeled; `handleToggleArchive` passes `profile.uid` (`L66`); Archive/Pause executes immediately without confirmation; card titles aren't clickable links; no tab counts.
- **Proposed Layout:** Standard page header (`<h1>Medications</h1>` + single `+ Add Medication` button) -> Search `Input` (`aria-label` + clear `X` button) + `Tabs` (`Active (3)`, `Paused (1)`, `Archived (0)`, `All (4)` with `44px` tall triggers and horizontal scroll mask on `320px`) -> Responsive `grid-cols-1 md:grid-cols-2 xl:grid-cols-3`.
- **Card Redesign & Interactions:** Make medication title/header clickable linking directly to `/medications/[id]` (`Details` footer link remains as explicit accessible target with `min-w-[44px] min-h-[44px]`); show subtle inline safety warning pill when `evaluateMedicationSafety` flags an ingredient interaction; route **`Archive`** through a `Modal` confirmation dialog (`alerts.md`: *"Archive Lisinopril 10 mg? Active daily reminders will stop."*), and switch **`handleToggleArchive`** to `targetUid`.
- **Expected Impact:** Zero unintended prescription archiving, full keyboard & screen reader labeling, and higher discoverability of `/medications/[id]`.

### 2.3 `/medications/new` — Add / Edit Prescription ([`src/app/(dashboard)/medications/new/page.tsx`](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/app/(dashboard)/medications/new/page.tsx))
- **Current Problems:** 818-line monolithic vertical dump; no content `<h1>`; generic `Sparkles` icon; 14–43 small touch targets (`32x32` color swatches, `21px` sample buttons); 4 unlabeled inputs; truncated barcode input placeholder; English-only copy; near-identical blue/indigo swatches.
- **Proposed Layout (Progressive Disclosure — 3 Calm Grouped Cards):**
  1. **Breadcrumb + Explicit `<h1/>` (`Add Prescription` / `Edit [Medication Name]`):** Replaces missing H1 cleanly.
  2. **Optional Collapsible Lookup Accordion (`disclosure-controls.md`):** Defaults expanded on *New*, collapsed on *Edit*. Shows cleanly stacked `Search Formulary` (`Input label=...`) + `Barcode / Package Photo` (`Input` + full `"Scan Photo"` `Button`, replacing `Sparkles` with `<ScanLine>` or `<Pill>`). Quick-test barcode pills enlarged to `min-h-[44px] px-3`.
  3. **Core Clinical Identity Card (Step/Section 1):** `Name`, `Active Ingredient`, `Strength`, `Form` (`Select`), `Release Type`, plus **8 distinct high-separation `44x44px` circular color swatches** with checkmarks + accessible color names (`"Teal"`, `"Cobalt"`, `"Plum"`, `"Amber"`, `"Crimson"`, `"Sage"`, `"Slate"`, `"Navy"`).
  4. **Schedule & Prescriber Card (Step/Section 2):** Unified labeled `<Input type="time">` time slots (`44px`), segmented frequency selector (`Daily`, `Specific Days`, `Every X Days`, `As Needed`), and collapsible `"Prescriber & Pharmacy Info (Optional)"` drawer (`Prescribed By`, `Rx Number`, `End Date`) so the primary flow stays uncluttered (`entering-data.md`).
  5. **Sticky Footer Action Bar:** `Cancel` + primary `Save Medication` (shows live `evaluateMedicationSafety` warning summary *above* Submit if drug interaction exists).
- **Expected Impact:** Halves perceived form height, hits 0 unlabeled inputs & 0 sub-44px targets, and brings full Arabic RTL parity.

### 2.4 `/medications/[id]` — Prescription Dossier ([`src/app/(dashboard)/medications/[id]/page.tsx`](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/app/(dashboard)/medications/[id]/page.tsx))
- **Current Problems:** Ignores `activePatientId` (broken in Caregiver mode!); shows `Pause`/`Archive`/`Edit` buttons to caregivers or without confirmation; English-only; `375px` stacks awkward giant `#0b4f48` `Edit Details` below inline destructive controls (`shot-medication-detail-375.png`); sub-44px `"Back"` & `"Full Comparison"` links.
- **Proposed Layout:** Consume `activePatientId || profile?.uid` + `isCaregiverView`; wrap `Pause` / `Archive` / `Edit Details` cleanly inside `!isCaregiverView` overflow menu (`MoreActions`) on mobile `<640px` while keeping primary **`Edit Details`** (for patient) or **`Compare Generic Costs`** cleanly aligned beside the hero title on desktop (`toolbars.md`); move destructive `Archive Prescription` into a dangerous-zone footer card or modal confirmation. Full EN/AR localization via `translations.ts`.
- **Expected Impact:** Fixes total caregiver breakage on detail drilldown, prevents accidental mobile archiving, and unifies EN/AR detail views.

### 2.5 `/medications/cost-comparison` — Generic & Formulary Cost Comparison ([`src/app/(dashboard)/medications/cost-comparison/page.tsx`](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/app/(dashboard)/medications/cost-comparison/page.tsx))
- **Current Problems:** At `320px` (`shot-cost-comparison-320.png`), `Your Prescriptions` card buries actual price comparisons off-screen; `3` unlabeled inputs; English-only; `16px` icon cramps multi-line H1.
- **Proposed Layout:** Mobile `<640px` starts with a compact horizontal `"Active Prescription Selector"` chip bar + `"Compare Another Drug"` collapsible search trigger so comparison cards appear **immediately above the fold on `320px–375px`**; desktop keeps `4/8` two-column sticky prescription picker + comparison canvas. Bind `<label>` to custom search `Input`, `Strength`, and `Form` `Select`; localize all currency units, 120-day staleness callouts (`--clinical-warning-subtle`), and clinical equivalency disclaimers in EN & AR (`<bdi dir="ltr">` for currency prices).
- **Expected Impact:** Immediate above-the-fold pricing answers on compact mobile devices and zero unlabeled form fields.

### 2.6 `/schedules` — Schedules & Regimens ([`src/app/(dashboard)/schedules/page.tsx`](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/app/(dashboard)/schedules/page.tsx))
- **Current Problems:** False `"Active"` badge shown even for paused medications/schedules (`schedules/page.tsx:128`); exposes raw uppercase enums (`DAILY`, `SPECIFIC_DAYS`); zero links to edit a schedule; renders `"Loading..."`.
- **Proposed Layout:** Group schedules by status (`Active Regimens` vs `Paused`) or compute actual badge from `med?.status === "ACTIVE" && sched.active` (`Paused` neutral badge when paused); format cadence into human-readable localized phrasing (`"Every day at 08:00, 20:00"`, `"Mon, Wed, Fri"`); add explicit `"Edit Schedule ->"` (`/medications/new?edit=${med.id}`) button for owners and `"View Details"` link for caregivers; replace `"Loading..."` with `Skeleton` card grid.
- **Expected Impact:** Eliminates dangerous clinical confusion over paused prescriptions displaying `"Active"`, and connects schedule overview directly to editing.

### 2.7 `/dose-history` — Dose Adherence Audit Log ([`src/app/(dashboard)/dose-history/page.tsx`](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/app/(dashboard)/dose-history/page.tsx))
- **Current Problems:** Displays `loggedAt` instead of `actualTakenAt` when `actualTakenAt` is present; lacks search/date filters, summary adherence stats, or printable doctor report button; `TabsTrigger` height `36px`.
- **Proposed Layout:** Top summary strip (`30-Day Adherence Rate`, `Total Taken`, `Skipped`, `Missed` using unified `MetricCard`s) -> Filter bar (`44px` tall `Tabs` + Medication Search + Date Range `<Select>` + `"Export CSV / Print"` action) -> Date-grouped log rows (`Today`, `Yesterday`, `Nov 9, 2026`) displaying accurate `actualTakenAt` timestamp with `<time>` + tabular figures (`dir="ltr"`).
- **Expected Impact:** Accurate clinical timestamp attribution, scannable doctor-ready logs, and instant searchability across months of doses.

### 2.8 `/timeline` — Unified Health Timeline ([`src/app/(dashboard)/timeline/page.tsx`](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/app/(dashboard)/timeline/page.tsx))
- **Current Problems:** Non-standard `text-xl sm:text-2xl` `<h1>`; raw developer category labels (`DOSE`, `MEDICATION`, `LAB`, `SECURITY`) on `38px` tall filter buttons (`3.74:1` contrast active fill); English-only; `20px` row link heights (`23–25` small targets); bypasses `<EmptyState />`; links LAB events to generic `/lab-results/trends` without biomarker query parameter.
- **Proposed Layout:** Standard `28px` desktop / `24px` mobile `<h1>` (`Unified Health Timeline`); `44px` tall localized pill filters (`All`, `Doses`, `Medications`, `Lab Panels`, `Account & Security`); sticky chronological date group headers (`Today`, `This Week`, `Earlier`); full-row `min-h-[56px]` interactive card links with explicit trailing chevron (`rtl:rotate-180`) passing `?biomarker=` on `LAB` events; adopt `<EmptyState />` on empty filters.
- **Expected Impact:** Visual and typographic parity with dashboard views, direct drill-through to the clicked biomarker chart, and full Arabic RTL coverage.

---

## 3. Laboratory Pipeline Pages

### 3.1 `/lab-reports` — Uploaded Lab Reports ([`src/app/(dashboard)/lab-reports/page.tsx`](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/app/(dashboard)/lab-reports/page.tsx))
- **Current Problems:** Uses plain `"Loading..."` string; no link to `/lab-results` (confirmed biomarker table); exposes raw `EXTRACTED` / `VERIFIED` strings in English view; missing quick summary count of `"Pending Verification"` reports.
- **Proposed Layout:** Header with **`Upload Lab Report`** primary CTA + secondary segmented navigation strip (`Uploaded Reports` | `Confirmed Biomarkers` | `Trends Chart`) linking `/lab-reports` <-> `/lab-results` <-> `/lab-results/trends` seamlessly! Highlight unverified `EXTRACTED` reports at top with prominent `"Review & Confirm Biomarkers"` CTA (`min-h-[44px]`), show biomarker count & collection date per card, and render `Skeleton` list while loading.
- **Expected Impact:** Eliminates navigation gap between raw reports and confirmed `/lab-results` table.

### 3.2 `/lab-reports/upload` — Import & Extract Lab Report ([`src/app/(dashboard)/lab-reports/upload/page.tsx`](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/app/(dashboard)/lab-reports/upload/page.tsx))
- **Current Problems:** Missing content `<h1>`; dropzone has click only (no drag-and-drop JS events `onDragOver`/`onDrop` or visual drag highlight); raw clinical text `<textarea>` lacks `htmlFor` label (`unlabeledInputs`); shows technical enum badges (`CLIENT_OCR`, `NATIVE_FALLBACK`); hardcoded English.
- **Proposed Layout:** Explicit `<h1>Import Laboratory Report</h1>` -> Interactive `Dropzone` supporting drag-and-drop (`onDragEnter`, `onDragOver`, `onDrop`), keyboard focus/Enter, and mobile camera capture -> Linear progress indicator (`progress-indicators.md`: indeterminate -> determinate % during Tesseract OCR) -> Clean collapsible `"Or Paste Raw Report Text"` accordion with properly labeled `<textarea>` + subtle `"Load Sample Lab Panel"` helper -> bilingual EN/AR strings.
- **Expected Impact:** Real drag-and-drop behavior, clear progress visibility on large scans, zero unlabeled inputs, and full `<h1>` semantics.

### 3.3 `/lab-reports/[id]` — Verification & Report Assistant ([`src/app/(dashboard)/lab-reports/[id]/page.tsx`](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/app/(dashboard)/lab-reports/[id]/page.tsx))
- **Current Problems:** Uses `profile?.uid` instead of `activePatientId` (broken in caregiver view); verified reports like `rep_quest_01` draw a blank table header with zero rows (`shot-lab-report-review-1440.png`) and mention Trends without a link; leaks **`"(FR-10)"`**, `Sparkles`, **`"Engine: NATIVE_FALLBACK"`**; mobile `375px` overflows table (`539px`); `3` unlabeled inputs; English-only; `26x16px` `"Hide"` toggle.
- **Proposed Layout:**
  - Read `activePatientId || profile?.uid` and lock edits when `isCaregiverView`.
  - When `report.status === "VERIFIED"` AND `candidates.length === 0`, either fetch & render the linked **Confirmed `LabResult` rows** in a clean read-only card table OR render a purposeful confirmation summary banner with a direct `"View Verified Biomarkers ->"` button to `/lab-results?reportId=${report.id}`! **Never render empty table headers.**
  - Below `768px`, convert the 7-column inline candidate `<Table>` into **Stacked Candidate Review Cards** (`Biomarker`, `Result + Unit`, `Ref Low–High`, `Status Badge`, `Confidence Pill`, `Remove` `44x44px` icon) — completely eliminating `375px` horizontal scroll!
  - Label `Performing Facility`, `Collection Date`, and `Ask Assistant` inputs cleanly; remove `(FR-10)`, `Sparkles`, and `NATIVE_FALLBACK`; show human-friendly `"Verified locally without external AI training (Zero-PII)"` badge; expand `"Show/Hide Source Document"` button to `44px` height; localize EN/AR.
- **Expected Impact:** Eliminates broken caregiver views, empty tables on verified reports, mobile table clipping, and technical spec leakage.

### 3.4 `/lab-results` — Confirmed Biomarkers ([`src/app/(dashboard)/lab-results/page.tsx`](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/app/(dashboard)/lab-results/page.tsx))
- **Current Problems:** Orphaned from `Sidebar`; `View Trend ->` links omit `?biomarker=...`; mobile `375px` overflows (`722px` wide table); unlabeled search input; `16x16px` filter checkbox; `59x16px` links; English-only.
- **Proposed Layout:** Add `/lab-results` cleanly into **Health Records** navigation (or shared Lab sub-nav tabs alongside `Lab Reports` & `Trends`) -> Header (`<h1>Confirmed Laboratory Results</h1>` + `"Upload Report"` + `"Compare Trends"`) -> Search `Input` (`aria-label`) + `44px` Out-of-Range toggle chip -> **Desktop Data `Table` (`>=768px`) / Stacked Clinical Biomarker Cards (`<768px`)** displaying **Normal/Out-of-Range** icon+text badge, target interval, date, and `<Link href="/lab-results/trends?biomarker=${encodeURIComponent(res.testName)}">` (`min-h-[44px]`). Move `(LOINC: ...)` into muted optional tooltip/details rather than cluttering primary test names. Full EN/AR copy.
- **Expected Impact:** Closes pipeline dead-end from verification -> results -> specific biomarker chart with 0px mobile overflow.

### 3.5 `/lab-results/trends` — Biomarker Trajectory Charts ([`src/app/(dashboard)/lab-results/trends/page.tsx`](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/app/(dashboard)/lab-results/trends/page.tsx))
- **Current Problems:** `YAxis domain={["auto", "auto"]}` clips `Normal Range Band` (`ReferenceArea`) completely off-screen when values are out of range (`shot-lab-trends-375.png`, `rtl-trends-ar-1440.png`); Recharts sweeps mid-animation on capture; Arabic RTL mixes English `Delta:`, `Normal Range Band`, `Historical Readings Table`, and LTR chart axes; `592px` mobile table & `516px` chip bar overflow; identical dot styling relies on color alone for abnormal points.
- **Proposed Layout:**
  - **Calibrated Clinical Y-Axis Scaling:** Compute `yMin = Math.min(minData, refLow ?? minData) - padding` and `yMax = Math.max(maxData, refHigh ?? maxData) + padding` so **`ReferenceArea` (Green Target Band) and limit lines are ALWAYS visible on-screen**!
  - **Accessible Dual-Encoding Chart:** Render distinct hollow/diamond danger markers (`#B91C1C`) for out-of-range readings vs filled teal circles (`#0F766E` Day / `#2DD4BF` Dark) for normal readings; honor `isAnimationActive={false}` when `prefers-reduced-motion` is active or render instantly cleanly; support `XAxis reversed={isRTL}` and `YAxis orientation={isRTL ? "right" : "left"}` in Arabic RTL (`rtl-trends-ar-1440.png` fix).
  - **Read `?biomarker=` query param:** Sync initial selected chip from `/lab-results` or `/timeline` click.
  - **Complete Localization + Mobile Adaptation:** Localize legend, `"Delta"`, `"Upper Limit"`, `"Lower Limit"`, and `"Historical Readings"`; render mobile `<768px` history readings as stacked timeline cards (`0px` horizontal overflow).
- **Expected Impact:** Target reference zones become genuinely visible at a glance, Arabic trend analysis becomes cohesive, and cross-linking works end-to-end.

---

## 4. Caregivers & Settings Pages

### 4.1 `/caregivers` — Caregiver Network ([`src/app/(dashboard)/caregivers/page.tsx`](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/app/(dashboard)/caregivers/page.tsx))
- **Current Problems:** Instant unconfirmed `Revoke Access` button; hides pending/expired invitations; raw uppercase scope badges (`SCHEDULE`, `DOSE_LOGS`, `LABS`); full page reload (`window.location.href = "/dashboard"`) when opening a dependent patient; English-only scope descriptions inside Invite Modal.
- **Proposed Layout:**
  - Two cleanly separated tabs/sections: **My Shared Caregivers (`Active` & `Pending Invites` with expiry/Resend/Cancel)** and **Patients I Monitor** (using SPA `setSelectedPatientId(...)` + `router.push("/dashboard")`, no hard reload!).
  - Replace instant `Revoke Access` with a **Confirmation Modal** (`alerts.md`: *"Revoke [Name]'s access? They will immediately stop seeing your medications and alerts."*).
  - Humanize scope pills (`"Schedules"`, `"Dose Logs"`, `"Lab History"`) and localize 100% of modal labels/descriptions into EN/AR.
- **Expected Impact:** Prevents accidental removal of family caregivers, adds visibility into unaccepted invites, and eliminates hard browser flashes on context switches.

### 4.2 `/caregivers/accept` — Invitation Onboarding ([`src/app/(dashboard)/caregivers/accept/page.tsx`](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/app/(dashboard)/caregivers/accept/page.tsx))
- **Current Problems:** Uses `DashboardLayout allowUnauthenticated`, displaying all 10 authenticated nav routes & Sign Out to logged-out invitees (`06-caregiver-accept-unauth-1440.png`); zero `<h1>`; English-only; raw scope tokens (`VIEW_SCHEDULE`, etc.).
- **Proposed Layout:** Replace `DashboardLayout` when `!user && !profile` with dedicated clean **`InviteOnboardingShell`** (centered card + `SmartMed` logo + `LanguageToggle` + `LightingControl` — *no app Sidebar or Sign Out button!*); promote title to `<h1>`; humanize scopes (`Schedules • Dose Logs • Lab Results`) in plain EN/AR; show explicit expiry timestamp and smooth return to `/dashboard` after accepting.
- **Expected Impact:** Inspires trust for family members clicking an email link, removes confusing guest chrome, and maintains valid accessibility semantics.

### 4.3 `/settings` — Settings Hub ([`src/app/(dashboard)/settings/page.tsx`](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/app/(dashboard)/settings/page.tsx))
- **Current Problems:** Passes `variant="full"` to `LightingControl` which ignores it (`shot-settings-1440.png`); reuses single `<User />` icon for both `Profile` and `Caregivers`; `grid-cols-4` compresses card titles; `36px` tall `LanguageToggle` pills.
- **Proposed Layout:** Change 4 destination tiles to clean `grid-cols-1 sm:grid-cols-2` (`2x2` grid with `<Users />` icon on Caregivers & proper `<h3>` headings under `<h1>Settings</h1>`) -> Prominent **"Appearance & Accessibility"** card implementing genuine **4-tile `LightingControl variant="full"`** (`Daylight`, `Warm Comfort`, `Midnight Dark`, `System Auto` visual preview cards, `>= 44px` selectable radio cards) + enlarged `44px` `LanguageToggle variant="pill"`.
- **Expected Impact:** Makes Warm Comfort bedtime mode immediately discoverable, balances Settings hierarchy, and eliminates dead props.

### 4.4 `/settings/profile` — Identity & Timezone ([`src/app/(dashboard)/settings/profile/page.tsx`](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/app/(dashboard)/settings/profile/page.tsx))
- **Current Problems:** Zero content `<h1>`; disabled email `<input>` unlabeled (`unlabeledInputs: 1`); only 15 static `COMMON_TIMEZONES`; Topbar profile badge & timezone pill don't refresh after save.
- **Proposed Layout:** Add `<h1>Profile & Clinical Timezone</h1>`; link email field cleanly with `<Input label={...} disabled readOnly />`; populate timezone `<Select>` dynamically from `Intl.supportedValuesOf('timeZone')` grouped/searchable with `"Detect Current Browser Timezone"` quick button; add `refreshProfile()` in `AuthContext` so Topbar updates immediately on Save alongside Toast feedback.
- **Expected Impact:** Works globally in every IANA timezone and keeps top-bar identity synced live.

### 4.5 `/settings/notifications` — Alerts & Quiet Hours ([`src/app/(dashboard)/settings/notifications/page.tsx`](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/app/(dashboard)/settings/notifications/page.tsx))
- **Current Problems:** Missing content `<h1>`; `6` unlabeled inputs (`4` raw `20x20px` HTML checkboxes + `2` quiet-hour time inputs missing `htmlFor`); **100% English-only** (doesn't import `useLanguage()`); doesn't gate Web Push permission warnings cleanly.
- **Proposed Layout:** Add `<h1>Reminder & Alert Preferences</h1>`; import `useLanguage()` with complete EN/AR keys; replace raw checkboxes with accessible **`44x44px`-hit-area `Switch` rows (`role="switch"`, `aria-checked`, full clickable card label)** for In-App Alerts, Web Push, Caregiver Overdue Escalation, and Lock-Screen Privacy Masking; wire explicit `<Input type="time" label={...} />` controls (`htmlFor`) for Quiet Hours Start/End; test push readiness inline with clear `"Enable Browser Permission"` button when `Notification.permission === "default"`.
- **Expected Impact:** Full bilingual parity, zero unlabeled checkboxes/time pickers, and modern clinical toggle ergonomics (`toggles.md`).

### 4.6 `/settings/privacy` — Exports, Audit Trail & Erasure ([`src/app/(dashboard)/settings/privacy/page.tsx`](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/app/(dashboard)/settings/privacy/page.tsx))
- **Current Problems:** Missing content `<h1>`; heading exposes `"(FR-13)"`; Delete Confirmation modal renders `<Input>` without `label` prop (`unlabeledInputs`); enforces uppercase English `"DELETE MY ACCOUNT"` even in Arabic RTL!
- **Proposed Layout:** Add `<h1>Privacy, Data Export & Erasure</h1>`; strip `(FR-13)` to `"Security & Clinical Access Log"`; add human-friendly pagination / filter (`Medications`, `Labs`, `Caregivers`, `Account`) to audit log; inside Erase Account `Modal`, render explicit `<Input label={t("privacy.confirmPhraseLabel")} ... />` and accept either localized phrase or exact email/account confirmation (`email` match is language-agnostic AND safer across EN/AR keyboards!).
- **Expected Impact:** Removes developer spec leaks, fixes modal accessibility, and makes account erasure genuinely usable for Arabic-speaking users.
