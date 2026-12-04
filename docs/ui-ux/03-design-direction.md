# Phase 3A — Design Direction & Product Philosophy (`03-design-direction.md`)

> **Product Identity:** **SmartMed** — Clinical Medication Adherence, Laboratory Biomarker Intelligence & Caregiver Coordination Platform.  
> **Target Audience:** Patients managing chronic multi-drug regimens (including older adults with reduced visual acuity, fine-motor tremors, or cognitive fatigue), bilingual English/Arabic households (`LTR` & `RTL`), and family caregivers monitoring dependent schedules remotely.

---

## 1. Overall Design Philosophy: **"Quiet Clinical Precision"**

Healthcare software often falls into one of two failure modes: sterile, hostile 2010s electronic medical record (EMR) tables, or hyper-stylized consumer wellness SaaS filled with decorative gradients, sparkle icons, and playful gamification. **SmartMed** sits cleanly between them as a **high-trust, calm clinical instrument** — combining the spatial clarity of Apple Health, the typographic precision of Linear, the verification confidence of Stripe, and the keyboard/command efficiency of Raycast.

### Core Governing Tenets (Grounded in Apple HIG `design-principles.md`)

1. **Purpose — Medication First, Everything Else Quiet:**  
   Every screen answers an urgent human question in under two seconds (`design-principles.md › Purpose`). On `/dashboard`, the primary focal point is *What dose is due right now and did I take it?*, not secondary telemetry or promotional badges.
2. **Agency & Error Forgiveness:**  
   Clinical users worry about logging the wrong dose or triggering irreversible side effects (`design-principles.md › Agency`, `undo-and-redo.md › Best practices`). Every dose action must support immediate **Undo**, destructive actions (`Revoke Access`, `Archive Medication`, `Delete Account`) require explicit confirmation dialogs (`modality.md › Best practices`), and caregivers viewing a dependent's records receive unambiguous **read-only or scoped attribution** rather than silently acting on their own record.
3. **Responsibility & Transparent Boundaries:**  
   Medical disclaimers, lab verification warnings ("Human-in-the-Loop Verification Required"), drug safety alerts, and 120-day price staleness indicators must be surfaced inline at the moment of decision (`design-principles.md › Responsibility`, `privacy.md › Best practices`).
4. **Familiarity Through One Canonical Pattern:**  
   Eliminate ad-hoc HTML controls. One `Button`, one `Input`, one `Select`, one interactive `Card`, one responsive `DataTable` / Mobile Card List pattern, and one `Modal` / `Sheet` behavior across all 25 routes (`design-principles.md › Familiarity`).
5. **Flexibility Across Contexts, Scripts & Vision Conditions:**  
   Preserve 100% functional parity from `320px` compact mobile phones up to `1680px+` widescreen displays (`layout.md › Size classes`), and treat **Daylight**, **Warm Comfort** (evening blue-light relief), **Midnight Dark**, and **Arabic RTL** as first-class equals backed by mathematical WCAG 2.2 AA+ contrast tokens (`accessibility.md › Vision`, `right-to-left.md`).
6. **Simplicity & Craft Without "AI Clichés":**  
   Remove generic SaaS ornamentation (`Sparkles` icons on dashboard greetings, mismatched `#0284c7` sky-blue PWA icons, mixed hero font weights/sizes). Earn trust through crisp hairline borders, tabular numerals (`tabular-nums`), exact unit alignment, and purposeful whitespace (`design-principles.md › Simplicity`, `design-principles.md › Craft`).

---

## 2. Visual Identity & Brand Evolution

| Identity Dimension | Current Reality (Audit Finding) | Target Design Identity |
|---|---|---|
| **Brand Hue** | Split personality: `#0b4f48` deep teal brand header, `#0d9488` low-contrast `3.74:1` white-on-teal buttons, and `#0284c7` sky blue in `manifest.json`, `icon-192.svg`, `icon-512.svg`. | **Unified Clinical Pine-Teal:** Deep Pine `#0B4F48` for brand marks/headers (`9.43:1` vs white), Interactive Teal `#0F766E` (`5.47:1` vs white) for primary CTAs and Daylight focus/active states, Luminous Teal `#2DD4BF` on Dark (`9.59:1` on `#0F172A`, CTA foreground `#042F2E` at `7.77:1`). Retire `#0284c7` sky blue across PWA icons & theme color. |
| **Surface Character** | Hardcoded `bg-white` + `dark:bg-slate-900` paired with fragile CSS selector overrides for Warm Mode (`.theme-warm`). | **True Tokenized Three-Lighting Canvas:** Layered background -> card -> elevated hierarchy (`--surface-canvas`, `--surface-card`, `--surface-elevated`) shared seamlessly across Daylight (`#F8FAFC` / `#FFFFFF`), Warm Paper (`#F7F3EA` / `#FFFDF8`), and Midnight Obsidian (`#090D16` / `#111827` / `#1E293B`). |
| **Typography** | `Inter` declared in Tailwind config without font loading; `h1` bounces between `text-xl` and `text-3xl`; Arabic falls back to unstyled system glyphs. | **Dual-Script Variable System Typography:** `Inter` (`next/font/google`) for Latin/numerals paired with `IBM Plex Sans Arabic` (loaded alongside `Inter`) for Arabic script, enforcing consistent page-title scale (`28px / 1.75rem` desktop, `24px / 1.5rem` mobile), `tabular-nums` for times/dosages/biomarkers, and `16px` minimum body/input floor to prevent iOS auto-zoom. |
| **Elevation & Borders** | Soft shadow mix + `border-slate-200` (`1.23:1` fail for input controls) + broken `animate-in` classes. | **Linear-grade Hairline Geometry:** Quiet `1px` surface dividers (`--border-subtle`) for card containment paired with compliant `>=3:1` control borders (`--border-control`) on all interactive inputs/checkboxes/switches, subtle `0 1px 2px` resting shadows, and calibrated CSS keyframe entrance transitions. |

---

## 3. Product Design References (Calibrated to Clinical Utility)

1. **Apple Health & Medications (iOS 18 / HIG):**  
   - Clear medication-shape/color pill thumbnails, calm confirmation sheets, generous `44–48px` tap targets for taken/skip logging, and unobtrusive reminder escalation (`buttons.md`, `feedback.md`).
2. **Linear (Information Hierarchy & Token Discipline):**  
   - Compact two-group sidebar taxonomy (Daily Care vs Health Records vs Network & Settings), uniform `h1` + single-trailing primary CTA header toolbar (`toolbars.md`), crisp `1px` structural borders, and zero wasted card chrome.
3. **Stripe Dashboard (Financial-Grade Clinical Verification Tables):**  
   - Clear status badges paired with explicit icons + text (never color alone per `color.md`), trustworthy inline lab editing with explicit unit conversion provenance and range indicators, and safe typed-confirmation danger dialogs.
4. **Apple Design System / Tailwind Semantics (Bilingual & Theme Parity):**  
   - Logical CSS properties (`ms-*`, `me-*`, `ps-*`, `pe-*`, `start`, `end`, `rtl:rotate-180` on directional chevrons/arrows) so Arabic RTL is a natural mirror (`right-to-left.md`) without bespoke RTL overrides.

---

## 4. Ten UX Principles Governing All Redesign Decisions

1. **Single-Context Continuity (Caregiver Switching Everywhere):** If a user switches to dependent patient *Eleanor Vance* in the header (or mobile drawer), **every clinical view** (`/dashboard`, `/medications`, `/schedules`, `/dose-history`, `/timeline`, `/lab-reports`, `/lab-results`, `/lab-results/trends`, `/medications/cost-comparison`) must immediately reflect that patient's data, display an unmistakable persistent `"Viewing: [Patient Name] ([Scope])"` context bar, and disable unauthorized mutation CTAs.
2. **Zero Orphan Pages:** Every route built in the codebase must be cleanly discoverable from primary/secondary navigation (`Sidebar`, Settings hub cards, Medication card links, and Lab Results <-> Trends cross-links).
3. **No Silent Stubs or Inert Controls:** Never render non-functional checkboxes ("Remember me"), fake save banners (`/settings/notifications`), partial stub exports (`/settings/privacy`), unrendered error states (`/settings/profile`), or ignored component variants (`LightingControl variant="full"`).
4. **Progressive Disclosure Over Form Walls:** Break dense 800-line capture flows (`/medications/new`, `/lab-reports/[id]`) into scannable collapsible sections or guided steps with sensible defaults (`entering-data.md › Best practices`, `disclosure-controls.md`).
5. **Confirm Destructive & Uncommon Actions, Never Block Routine Dose Logging:** Instant one-tap `"Mark Taken"` with an unobtrusive `"Undo"` toast; always require explicit modal confirmation before `"Revoke Caregiver Access"`, `"Archive / Discontinue Medication"`, or `"Delete Account"` (`alerts.md › Best practices`).
6. **Table-to-Card Fluid Adaptation Below `768px`:** Replace wide multi-column horizontal scroll tables (`dose-history`, `lab-results`, `lab-reports/[id]`, `lab-results/trends`) on `320px–600px` screens with structured stacked clinical cards (`lists-and-tables.md`).
7. **Complete Bilingual & Bidirectional Symmetry:** Every route—including `/timeline`, `/medications/new`, `/medications/cost-comparison`, `/lab-reports/*`, `/caregivers/accept`, `/privacy`, `/terms`, Topbar notifications, and Lighting menus—must source localized EN/AR copy and reverse directional arrows (`ArrowLeft`/`ArrowRight`/`ChevronRight`) cleanly (`right-to-left.md`).
8. **Mathematically Verified Contrast in All Three Lighting Modes:** Enforce `>= 4.5:1` for normal text, `>= 3.0:1` for large text, icons, and input/checkbox borders, and `0px` horizontal overflow across Daylight, Warm Comfort, and Midnight Dark (`accessibility.md`, `dark-mode.md`).
9. **Screen-Reader Discipline:** Reserve `role="alert"` strictly for urgent dose reminders or blocking submission errors; use polite `aria-live="polite"` status announcements or semantic `<aside>` notes for static disclaimers; guarantee focus trapping, `aria-labelledby`, Backdrop/Escape close, and focus return in every modal and mobile drawer.
10. **Honest Feedback & Real Loading States:** Replace generic `"Loading..."` strings with structured `Skeleton` placeholders shaped like the upcoming cards/rows, use real determinate progress bars for OCR/PDF extraction (`progress-indicators.md`), and disable invalid actions gracefully with helpful helper text.
