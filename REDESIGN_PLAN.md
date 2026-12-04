# Smart Medication Adherence Platform
## Master Product-Wide UI/UX Redesign Blueprint (`REDESIGN_PLAN.md`)

> **Architectural & Design Authority:** Principal Product Designer, Senior UI/UX Engineer, Design Systems Architect, Senior Next.js Frontend Engineer  
> **Status:** PENDING EXPLICIT USER APPROVAL (PHASE 4 & 5)  
> **Date:** November 2026  
> **Target Application:** Smart Medication Adherence & Clinical Laboratory Health Platform  
> **Framework:** Next.js 14.2.15 (App Router), React 18, Tailwind CSS 3.4, Firebase Auth & Firestore, Python FastAPI AI Microservice

---

## 1. Project Overview

### 1.1 Application Architecture
The Smart Medication Adherence Platform is a full-stack dual-engine digital health web application:
- **Client & Web Application:** Next.js 14.2.15 (App Router) with React 18, TypeScript 5.6, Tailwind CSS 3.4, Lucide React icons, and Recharts.
- **Backend & Persistence:** Hybrid architecture featuring Firebase Authentication (Email/Password, Google OAuth, and Demo Persona modes) and Cloud Firestore for patient prescriptions, dose logs, schedules, caregiver access records, and laboratory extractions.
- **AI & Document Intelligence Engine:** Python 3.13 FastAPI microservice (`ai_service`) running on port 8000 providing stateless OCR and clinical document extraction for laboratory reports (Quest Diagnostics, LabCorp, clinic panels).
- **Internationalization (i18n):** Full bilingual support (English `en` and Arabic `ar`) with native bidirectional layouts (`ltr` and `rtl`), localized drug translations, and clinical biomarker dictionaries.
- **Display Themes:** Three distinct lighting modes (Daylight light mode, Midnight dark mode, and Warm Comfort blue-light filter mode) persisted in `localStorage`.

### 1.2 Existing Design Implementation
The current application UI was created through iterative feature additions, resulting in an ad-hoc aesthetic:
- Uncoordinated styling: Mix of Apple-inspired tokens, arbitrary Tailwind utility classes, and custom glassmorphism.
- Jarring contrast: Fixed dark slate sidebar (`bg-slate-950`) clashing with daylight content surfaces (`bg-slate-50`).
- Artificial AI aesthetics: Presence of `Sparkles` icons and decorative badges that violate serious clinical utility.
- Variable component geometry: Cards with conflicting border radii (`rounded-xl`, `rounded-2xl`, `rounded-3xl`), inconsistent padding (`p-4` to `p-8`), and non-standardized shadows.
- Fragmented data presentation: Custom table implementations in four different pages with inconsistent headers, borders, and hover states.

### 1.3 Technical Constraints & Non-Negotiables
1. **Zero Functional Regression:** Every existing feature—prescription creation, dose logging, adherence scoring, laboratory PDF extraction, biomarker verification, caregiver invitations, Google sign-in, language switching, lighting modes, and JSON exports—must continue to operate without alteration.
2. **Preserve API & Data Contracts:** Zero modifications to Firestore schemas, REST endpoints (`/api/extract/lab-report`, `/api/health`, `/health`), Zod validation schemas, or Python microservice payloads.
3. **No AI Clichés:** Strictly eliminate sparkles, decorative stars, neon borders, glowing gradients, floating shapes, and bloated purple/blue SaaS palettes.
4. **No Legacy Conventions:** Avoid 2018–2020 Bootstrap-style forms, boxy tables, and flat grey borders. Deliver a refined, high-density, authoritative clinical instrument.
5. **Universal Responsive & Accessible Support:** Seamless usability from 320px ultra-compact phones to 4K ultra-wide monitors, with WCAG 2.1 AA compliant contrast and 44px minimum interactive touch regions.

---

## 2. Complete Route Inventory

Every route in the application has been inventoried below:

| # | Route | Purpose & Description | Current Layout | Data Dependencies | Redesign Scope & Focus |
|---|---|---|---|---|---|
| 1 | `/` | Public Landing & Value Proposition | Topbar + Hero + Feature Grid + Disclaimer Banner + Footer | `useAuth`, `useLanguage`, `useTheme` | Modernize hero visual balance, eliminate cliché cards, refine typography hierarchy, improve guest tour entry |
| 2 | `/login` | Authentication Portal | Centered Auth Card + Brand Header + Language Toggle | Firebase Auth, Google OAuth, `signInAsDemo` | Cohesive clinical aesthetic, refined inputs, tactile Google & Email buttons, crisp error states |
| 3 | `/register` | Patient Account Registration | Centered Auth Card + Medical Acknowledgment | Firebase Auth, Google OAuth, Zod schemas | Clear password requirement indicators, accessible terms checkbox, responsive padding |
| 4 | `/forgot-password` | Self-Service Password Recovery | Centered Recovery Card | Firebase Auth `sendPasswordResetEmail` | Reassuring medical-grade confirmation state, clean input alignment |
| 5 | `/dashboard` | Clinical Adherence Hub | Dashboard Shell (Sidebar + Topbar) + Stat Cards + Dose Slots + Adherence Ring | `getMedications`, `getSchedules`, `getDoseLogs`, `getLabReports` | Replace `Sparkles` with clinical icon, unify KPI cards, build refined chronological dose timeline, elevate Adherence Progress Hub |
| 6 | `/medications` | Prescription Inventory & Registry | Action Bar + Search/Filter Bar + Medication Card Grid | `getMedications`, `getSchedules`, `updateMedicationStatus` | Refined search/filter bar, clinical prescription cards with form icons, unified color badges, tactile action menus |
| 7 | `/medications/new` | Prescription Entry Form | Back Link + Step Form Card + Schedule Matrix | `createMedication`, `CreateMedicationSchema` | Streamlined multi-step clinical form, color palette picker, interval days selector, inline schedule preview |
| 8 | `/medications/[id]` | Prescription Dossier & Detail | Header Action Bar + Metadata Grid + Schedule Card | `getMedications`, `getSchedules`, `updateMedicationStatus` | High-density clinical prescription dossier, dosage chronology, prescribing physician metadata display |
| 9 | `/schedules` | Master Schedule Matrix | Filterable Multi-Dose Table + Frequency Badges | `getSchedules`, `getMedications` | Professional clinical schedule table, clear daily cadence chips, active/inactive indicators, mobile card transform |
| 10 | `/dose-history` | Chronological Adherence Audit Log | Filter Tabs + Audit Log List + Reason Badges | `getDoseLogs` (30-100 items), `translateMedicationName` | High-density audit trail, semantic status indicators (Taken/Skipped/Missed), formatted timezone timestamps, notes expander |
| 11 | `/lab-reports` | Diagnostic Panel Repository | Action Bar + Report List + Upload CTA | `getLabReports`, `useAuth` | Status badges (Uploaded/Processing/Extracted/Verified), report file metadata, direct review action buttons |
| 12 | `/lab-reports/upload` | PDF Laboratory Ingestion | Drag-and-Drop Ingestion Zone + Sample Data Loader | `uploadLabReport`, FastAPI microservice | Polished medical document dropzone, file validation feedback, clear demonstration panel selector |
| 13 | `/lab-reports/[id]` | Biomarker Candidate Verification | Action Bar + Editable Biomarker Table + Human-in-the-Loop CTA | `getLabReportById`, `confirmLabResults` | Human-in-the-Loop review table, editable numeric values, reference interval check, out-of-range visual alerts |
| 14 | `/lab-results` | Verified Clinical Biomarker Registry | Search/Filter + Out-of-Range Toggle + Biomarker Table | `getConfirmedLabResults` | Laboratory biomarker table, abnormal value flags, unit badges, collection date sorting |
| 15 | `/lab-results/trends` | Longitudinal Trend Graph | Biomarker Selector + Recharts Line Chart + History Table | `getConfirmedLabResults`, Recharts | Calibrated clinical trend chart with reference normal bands, customized tooltip, unit verification warning |
| 16 | `/caregivers` | Caregiver Access Delegation | Header + Active Relationships + Scope Checklist + Invite Modal | `getCaregiverRelationships`, `createCaregiverInvitation`, `revokeCaregiverAccess` | Permission scope badges, secure token generator dialog, copy-to-clipboard feedback, active/revoked relationship cards |
| 17 | `/caregivers/accept` | Public Caregiver Invitation Landing | Centered Scope Review Card + Connect Action | `useAuth`, `signInAsDemo`, URL params | Clean permission summary, reassuring patient identification banner, seamless acceptance redirect |
| 18 | `/settings` | Global Preferences Hub | 3-Card Quick Navigation + Language & Lighting Controls | `useLanguage`, `useTheme` | Unified navigation cards, integrated language toggle pill, interactive lighting mode preview |
| 19 | `/settings/profile` | Patient Identity & Clinical Timezone | Form Card + Timezone Selector + Emergency Contacts | `useAuth`, `UserProfile` | Clean profile fields, Wall-Clock timezone explanation, emergency contact grouped box |
| 20 | `/settings/notifications` | Adherence Reminders & Quiet Hours | Switch Toggles + Lead Time Select + Quiet Hours Grid | `useAuth`, `NotificationPreferences` | Accessible toggle switches, AM/PM quiet hours pickers, browser notification permission status banner |
| 21 | `/settings/privacy` | Data Sovereignty & Account Erasure | Zero-PII Guarantee Card + JSON Export + Danger Zone Modal | `useAuth`, JSON blob exporter, cascading deletion | Formal clinical data governance statement, JSON export card, secure typed-confirmation erasure modal |
| 22 | `/privacy` | Public Privacy Policy & Architecture | Document Shell + Section Cards | Static Content | High-legibility legal typography, clear section anchors, accessible contrast |
| 23 | `/terms` | Public Terms of Use & Disclaimer | Document Shell + Medical Disclaimer Card | Static Content | Unmissable non-diagnostic warning banner, readable legal sections |
| 24 | `/_not-found` | 404 Route Fallback | Centered State Card | Next.js Router | Friendly, reassuring clinical not-found state with quick return button |
| 25 | `/error` | Application Error Boundary | Centered State Card + Reset Button | React Error Boundary | Informative error recovery screen with retry action and error details toggle |
| 26 | `/api/health` | Health Check API | JSON Endpoint | Next.js Server Runtime | Internal operational verification (no UI required) |

---

## 3. Complete Component Inventory

### 3.1 Existing Shared Components
1. **`DashboardLayout` ([`src/components/layout/dashboard-layout.tsx`](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/components/layout/dashboard-layout.tsx)):** Provides the persistent desktop sidebar, mobile responsive drawer, topbar, and main content container.
2. **`Sidebar` ([`src/components/layout/sidebar.tsx`](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/components/layout/sidebar.tsx)):** Primary navigation with brand header, demo sandbox notice, 8 route links, and compliance footnote.
3. **`Topbar` ([`src/components/layout/topbar.tsx`](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/components/layout/topbar.tsx)):** Mobile drawer toggle, clinical timezone display, demo persona switcher, language toggle, lighting control, profile indicator, and sign-out button.
4. **`ActiveReminderAlert` ([`src/components/reminders/active-reminder-alert.tsx`](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/components/reminders/active-reminder-alert.tsx)):** Floating audio/visual alert banner triggered when a medication dose is due in real-time.
5. **`PwaRegister` ([`src/components/pwa-register.tsx`](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/components/pwa-register.tsx)):** Service worker registration for offline PWA adherence tracking.
6. **`Button` ([`src/components/ui/button.tsx`](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/components/ui/button.tsx)):** Multi-variant button (`primary`, `secondary`, `outline`, `danger`, `ghost`, `success`, `warning`), 3 sizes (`sm`, `md`, `lg`), with loading spinner and 44px hit region.
7. **`Card`, `CardHeader`, `CardTitle`, `CardDescription`, `CardContent`, `CardFooter` ([`src/components/ui/card.tsx`](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/components/ui/card.tsx)):** Card container with variants (`default`, `muted`, `highlight`, `bordered`).
8. **`Input` ([`src/components/ui/input.tsx`](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/components/ui/input.tsx)):** Labeled input with helper text, error message, ARIA attributes, and 16px minimum font size.
9. **`Badge` ([`src/components/ui/badge.tsx`](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/components/ui/badge.tsx)):** Semantic indicator pills (`default`, `success`, `warning`, `danger`, `info`, `outline`).
10. **`Alert` ([`src/components/ui/alert.tsx`](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/components/ui/alert.tsx)):** Callout alert (`info`, `success`, `warning`, `danger`) with matching icon and word-wrapping.
11. **`Modal` ([`src/components/ui/modal.tsx`](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/components/ui/modal.tsx)):** Accessible dialog with backdrop blur, keyboard `Escape` trap, body scroll lock, and header/footer slots.
12. **`LanguageToggle` ([`src/components/ui/language-toggle.tsx`](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/components/ui/language-toggle.tsx)):** Button and segmented pill variants for switching between English and Arabic.
13. **`LightingControl` ([`src/components/ui/lighting-control.tsx`](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/components/ui/lighting-control.tsx)):** Dropdown control for switching between Daylight, Midnight Dark, and Warm Reading modes.

### 3.2 Design System Primitives to Add
To eliminate fragmented, hardcoded HTML elements across pages, the redesign introduces these standardized primitives:
1. **`Select` (`src/components/ui/select.tsx`):** Standardized, accessible form select replacing raw browser `<select>` elements with consistent chevron, focus rings, and dark/warm styling.
2. **`Table`, `TableHeader`, `TableBody`, `TableHead`, `TableRow`, `TableCell` (`src/components/ui/table.tsx`):** Unified clinical table primitives with responsive horizontal scrolling, subtle borders, and consistent cell padding.
3. **`EmptyState` (`src/components/ui/empty-state.tsx`):** Clean empty state pattern with clinical iconography, title, supportive description, and primary CTA.
4. **`MetricCard` (`src/components/ui/metric-card.tsx`):** Standardized clinical KPI / statistics card with metric value, title, trend badge, and supporting context.
5. **`Tabs`, `TabsList`, `TabsTrigger` (`src/components/ui/tabs.tsx`):** Tactile segmented pill filter replacing ad-hoc button groups in `dose-history` and `medications`.
6. **`Skeleton` (`src/components/ui/skeleton.tsx`):** Subtle pulse loading placeholder replacing raw "Loading..." strings.

---

## 4. Existing Functionality Inventory

The redesign strictly safeguards 100% of the following capabilities:

### Authentication & Authorization
- Email and password registration with minimum 8 characters and confirmation match.
- Mandatory medical disclaimer acknowledgment checkbox on registration.
- Google OAuth Popup sign-in with automatic user profile creation.
- Password reset email delivery via Firebase Authentication.
- Deterministic Offline Demo Mode with instant persona switching (`PATIENT`: Eleanor Vance, `CAREGIVER`: Sarah Miller).
- Session persistence in `localStorage` and route guarding for authenticated dashboard routes.

### Prescriptions & Medications
- View active and archived prescriptions with medication form badges (tablet, capsule, liquid, injection, inhaler, drops, patch, topical).
- Add new prescriptions with validation for drug name, strength, instructions, prescriber, Rx number, start/end dates, and color tag.
- Create and attach schedule cadences (`DAILY`, `SPECIFIC_DAYS`, `INTERVAL_DAYS`, `AS_NEEDED`) with multiple dose times per day.
- Toggle medication archive status (`ACTIVE` $\leftrightarrow$ `ARCHIVED`) and view detailed prescription dossiers.
- Automatic bilingual translation of sample medication names (e.g. Metformin $\rightarrow$ ميتفورمين).

### Adherence Tracking & Dose Logging
- Daily slot generation evaluating current wall-clock date against patient clinical timezone.
- One-click "Take Dose" logging creating immutable `DoseLog` records.
- "Skip Dose" flow with mandatory clinical reason code (`FORGOT`, `SIDE_EFFECTS`, `OUT_OF_STOCK`, `DOCTOR_ADVISED`, `OTHER`) and user notes.
- Real-time adherence score calculation:
  $$\text{Adherence Rate} = \frac{\text{Taken Doses}}{\text{Total Scheduled Doses}} \times 100$$
- Chronological adherence audit trail supporting filtering by status (`ALL`, `TAKEN`, `SKIPPED`, `MISSED`).
- Real-time dose reminder notification banner (`ActiveReminderAlert`).

### Laboratory Document Intelligence & Biomarkers
- Upload PDF laboratory panels (Quest, LabCorp, clinic reports).
- Fast OCR extraction via FastAPI microservice with fallback regex parser when external service is offline.
- Human-in-the-Loop biomarker verification: preview extracted candidates, edit names/values/units, flag out-of-range readings, add manual rows, discard false positives, and confirm.
- Verified biomarker registry with longitudinal history.
- Recharts trend graph plotting biomarker values over time with reference range normal bands and unit mismatch warnings.

### Caregiver Coordination & Sharing
- Granular permission scope selection (`VIEW_SCHEDULE`, `VIEW_DOSE_LOGS`, `VIEW_LAB_RESULTS`).
- Cryptographic invite token generation and secure URL creation (`/caregivers/accept?inviteId=...&token=...`).
- Direct copy-to-clipboard invite link sharing.
- Public caregiver invitation acceptance workflow.
- Instant revocation of caregiver access.

### Preferences, Accessibility & Data Governance
- Bilingual English/Arabic UI with RTL document direction and logical CSS alignment.
- 3-way lighting mode: Daylight (high-clarity white), Midnight Dark (slate-900), Warm Comfort (amber low-blue bedtime mode).
- Notification preferences: quiet hours schedule and reminder lead minutes.
- Full self-sovereign health data snapshot export in structured JSON format.
- Cascading irreversible account erasure with typed confirmation (`DELETE MY ACCOUNT`).

---

## 5. Current Design Problems

| Category | Current Implementation Flaw | Redesign Remedy |
|---|---|---|
| **Visual Identity** | Inconsistent mix of Apple glassmorphism, flat Tailwind cards, and high-contrast dark sidebar | Cohesive "Clinical Precision" design language with unified surface tokens across light, dark, and warm modes |
| **Decorative Clichés** | `Sparkles` icon used on the adherence card; artificial gradients | Replace all decorative clichés with authoritative clinical icons (`ShieldCheck`, `Activity`, `CheckCircle2`) |
| **Typography** | Inconsistent heading weights, mismatched line heights, proportional numbers for dates/doses | Strict 8-step typography scale with `tabular-nums` for clinical metrics, calibrated letter-spacing, and line heights |
| **Color Semantics** | Teal used indiscriminately for buttons, background tints, borders, and badges | Semantic color roles: Deep Surgical Teal (Primary/Brand), Emerald (Taken/Normal), Amber (Pending/Warning), Crimson (Missed/Abnormal) |
| **Card Geometry** | Random radii (`rounded-xl` to `rounded-3xl`), variable padding (`p-4` to `p-8`) | Standardized radius scale (`sm: 6px`, `md: 10px`, `lg: 14px`, `xl: 18px`), consistent `p-5 sm:p-6` card padding |
| **Shadows & Depth** | Multi-layer blur shadows (`shadow-apple-card`, `shadow-apple-elevated`) | Crisp, restrained elevation using 1px border contrast and soft ambient shadows (`0 1px 3px rgba(0,0,0,0.04)`) |
| **Form Controls** | Raw `<select>` elements and native inputs styled inconsistently across pages | Unified `Select` and `Input` design primitives with standardized height (44px), focus rings, and labels |
| **Tables** | Ad-hoc table layouts in `dose-history`, `schedules`, and `lab-results` | Reusable `Table` primitive with clean dividers, sticky headers, subtle row hover, and mobile-responsive card fallback |
| **Empty States** | Plain text strings ("No logs found", "No medications") centered in empty boxes | Professional `EmptyState` component with clinical icon container, title, explanatory text, and primary CTA |
| **Loading Feedback** | Plain "Loading..." text strings creating layout shifts | Smooth `Skeleton` placeholders matching the shape of incoming content |
| **Theme Incompleteness** | Hardcoded slate colors in `.theme-warm` causing low contrast in bedtime reading mode | Full warm theme token support for borders, surfaces, text, and Recharts graphs |

---

## 6. New Visual Identity: "Clinical Precision Meets Calm Humanism"

### 6.1 Philosophy & Rationale
Healthcare and adherence software demands an atmosphere of **absolute reliability, calm clarity, and scientific precision**. Patients managing complex medical regimens need an interface that reduces cognitive burden, eliminates ambiguity, and inspires trust.

The new visual language draws from the finest traditions of Swiss typography, medical diagnostic instruments, and modern high-density productivity tools (such as Linear and Raycast), tailored specifically for healthcare:
- **Calm, High-Clarity Canvas:** Clean, non-distracting surfaces that let clinical information take center stage.
- **Surgical Accuracy:** Clean 1px borders, crisp geometry, and aligned data grids that convey rigor and dependability.
- **Thoughtful Information Density:** High glanceability without clutter; metrics, dosages, and times are immediately legible.
- **Zero Gimmicks:** No floating decorative blobs, no glowing gradients, no neon accents, no sparkles. Every visual element has a functional purpose.

---

## 7. Design System Specification

### 7.1 Color System
The color system utilizes CSS custom properties dynamically updated by theme classes (`.dark`, `.theme-warm`):

```
Semantic Role        Light (Daylight)       Dark (Midnight)        Warm (Bedtime)
--------------------------------------------------------------------------------------
Canvas Background    #F8FAFC (Slate 50)     #090D16 (Deep Slate)   #F7F3EA (Warm Ivory)
Card Surface         #FFFFFF (Pure White)   #111827 (Slate 900)    #FFFDF8 (Soft Cream)
Card Muted/Hover     #F1F5F9 (Slate 100)    #172033 (Slate 850)    #EFE9DC (Muted Oat)
Border Default       #E2E8F0 (Slate 200)    #1E293B (Slate 800)    #E5DCBE (Warm Border)
Border Strong        #CBD5E1 (Slate 300)    #334155 (Slate 700)    #D4C79F (Warm Strong)

Primary Brand        #0B4F48 (Deep Teal)    #14B8A6 (Bright Teal)  #0B4F48 (Deep Teal)
Primary Hover        #083833 (Darker Teal)  #2DD4BF (Teal 400)     #083833 (Darker Teal)
Primary Subtle       #F0FDFA (Teal 50)      #042F2E (Teal 950)     #FAF5EA (Warm Teal)

Text Primary         #0F172A (Slate 900)    #F8FAFC (Slate 50)     #29221B (Deep Sepia)
Text Secondary       #475569 (Slate 600)    #94A3B8 (Slate 400)    #635547 (Muted Sepia)
Text Tertiary        #64748B (Slate 500)    #64748B (Slate 500)    #8A7B6C (Soft Sepia)

Clinical Success     #059669 (Emerald 600)  #10B981 (Emerald 500)  #047857 (Emerald 700)
Clinical Warning     #D97706 (Amber 600)    #F59E0B (Amber 500)    #B45309 (Amber 700)
Clinical Danger      #E11D48 (Rose 600)     #F43F5E (Rose 500)     #BE123C (Rose 700)
Clinical Info        #2563EB (Blue 600)     #3B82F6 (Blue 500)     #1D4ED8 (Blue 700)
```

### 7.2 Typography System
The typography uses a high-grade sans-serif stack (`Inter`, `-apple-system`, `BlinkMacSystemFont`, `"SF Pro Text"`, `"Segoe UI"`, `Roboto`, `sans-serif`):

```
Style Name     Size / Line-Height    Weight     Tracking     Usage
--------------------------------------------------------------------------------------------------
Display        32px / 40px (2rem)     Bold       -0.025em     Landing hero, primary adherence %
Heading 1      24px / 32px (1.5rem)   Bold       -0.02em      Page titles, modal titles
Heading 2      20px / 28px (1.25rem)  Semibold   -0.015em     Card section titles, hub headers
Heading 3      16px / 24px (1rem)     Semibold   -0.01em      Subsection titles, dose group headers
Body Large     16px / 24px (1rem)     Regular    Normal       Hero subheadings, descriptive intros
Body Base      14px / 20px (0.875rem) Regular    Normal       Primary UI body, form inputs, table cells
Body Small     12px / 16px (0.75rem)  Medium     +0.01em      Labels, metadata, timestamps, helper text
Micro / Tag    11px / 14px (0.6875rem) Semibold  +0.02em      Status badges, chip tags, table headers
Numeric Metric -- / -- (tabular-nums) Bold       -0.02em      All doses, times, lab values, percentages
```

### 7.3 Spacing, Geometry & Radius
- **Base Grid:** 4px baseline (`p-1` = 4px, `p-2` = 8px, `p-3` = 12px, `p-4` = 16px, `p-5` = 20px, `p-6` = 24px, `p-8` = 32px).
- **Border Radii:**
  - `radius-sm`: 6px (Badges, small icon buttons)
  - `radius-md`: 10px (Inputs, dropdowns, buttons, list items)
  - `radius-lg`: 14px (Cards, alerts, modals)
  - `radius-xl`: 18px (Outer containers, adherence hub)
- **Interactive Targets:** Strict minimum $44\times 44\text{pt}$ touch target on all clickable controls.

### 7.4 Elevation & Shadows
- **Level 0 (Flat):** Border only (`1px solid var(--system-border)`).
- **Level 1 (Card):** `0 1px 3px 0 rgba(0, 0, 0, 0.04), 0 1px 2px -1px rgba(0, 0, 0, 0.04)`.
- **Level 2 (Dropdown / Popover):** `0 4px 12px -2px rgba(0, 0, 0, 0.08), 0 2px 6px -1px rgba(0, 0, 0, 0.04)`.
- **Level 3 (Modal / Dialog):** `0 16px 36px -4px rgba(0, 0, 0, 0.12), 0 6px 16px -2px rgba(0, 0, 0, 0.06)`.

---

## 8. Component-by-Component Redesign

### 8.1 Sidebar Navigation (`src/components/layout/sidebar.tsx`)
- **Current:** Heavy solid black sidebar (`bg-slate-950`) with harsh contrast in light mode; demo banner is yellow.
- **Redesign:** Cohesive slate sidebar seamlessly integrated with the app canvas (`bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800`), refined active indicator pill with deep teal fill, crisp monochrome brand logo, and professional sandbox indicator.
- **Responsive:** Full drawer slide-in on mobile with touch dismiss; 256px persistent rail on desktop ($\ge 768\text{px}$).

### 8.2 Topbar (`src/components/layout/topbar.tsx`)
- **Current:** Ad-hoc pills and buttons; timezone text gets cut off on mobile.
- **Redesign:** Clean header with integrated breadcrumbs, compact timezone status badge, standardized user profile chip with subtle border, and unified theme/language controls.

### 8.3 Card Primitives (`src/components/ui/card.tsx`)
- **Current:** Mix of `rounded-2xl` and `rounded-3xl` with arbitrary shadows.
- **Redesign:** Uniform `radius-lg` (14px), subtle 1px border, standardized padding (`p-4 sm:p-5 md:p-6`), refined CardHeader and CardTitle typography with clear hierarchy.

### 8.4 Button Primitives (`src/components/ui/button.tsx`)
- **Current:** Good 44px hit region but harsh saturated gradients on hover.
- **Redesign:** Refined tactile press response (`active:scale-[0.98]`), deep surgical teal primary with clean hover shade (`hover:bg-[#083833]`), polished outline button with border contrast, and crisp inline spinner.

### 8.5 Form Input & Select Primitives (`src/components/ui/input.tsx`, `src/components/ui/select.tsx`)
- **Current:** `Input` component is clean, but `<select>` is raw HTML across pages.
- **Redesign:** Standardized `Input` and new `Select` primitive with identical heights (44px), consistent typography (14px on desktop, 16px on mobile to prevent iOS zoom), clear floating labels or top labels, and high-visibility error states.

### 8.6 Alert Primitives (`src/components/ui/alert.tsx`)
- **Current:** Saturated colors and generic icons.
- **Redesign:** Restrained medical callout banners with subtle tinted backgrounds, 1px semantic borders, clinical icons (`ShieldCheck`, `AlertCircle`, `CheckCircle2`), and bold titles.

### 8.7 Modal Dialogs (`src/components/ui/modal.tsx`)
- **Current:** Basic modal with `max-h-[92vh]`.
- **Redesign:** Precision clinical dialog with backdrop blur, smooth entry animation, clear sticky header with close button, scrollable content region with subtle scrollbar, and sticky action footer.

### 8.8 New Component: `Table` Primitives (`src/components/ui/table.tsx`)
- **Specification:** Reusable table system with `Table`, `TableHeader`, `TableBody`, `TableRow`, `TableHead`, `TableCell`.
- **Features:** Clean 1px horizontal borders, subtle hover state, sticky header capability, tabular numbers for data columns, and wrapped inside a horizontal touch-scroll container.

### 8.9 New Component: `EmptyState` (`src/components/ui/empty-state.tsx`)
- **Specification:** Reusable empty state view with rounded icon container, bold headline, supportive copy, and optional action slot. Replaces all ad-hoc empty divs.

### 8.10 New Component: `MetricCard` (`src/components/ui/metric-card.tsx`)
- **Specification:** Standardized KPI metric card featuring an icon badge, title, large tabular value, trend badge, and optional footer subtitle.

---

## 9. Page-by-Page Redesign

### 9.1 Landing Page (`/`)
- **Hero:** Refined typography with clean two-tone heading ("Intelligent Adherence. Sovereign Health Records."), high-density feature pill, and distinct primary CTA.
- **Features Grid:** 3 structured cards highlighting: 1) Wall-Clock Schedule Intelligence, 2) Zero-PII Diagnostic Parsing, 3) Sovereign Data Governance.
- **Compliance Banner:** Professional regulatory disclaimer framed in clinical amber border.

### 9.2 Authentication Pages (`/login`, `/register`, `/forgot-password`)
- **Login:** Clean card with Google One-Tap style button, crisp divider, email/password form, and demo access drawer at bottom.
- **Register:** Balanced registration form with full-name input, password validation feedback, and explicit medical disclaimer checkbox.
- **Forgot Password:** Minimal recovery form with reassurance card upon submission.

### 9.3 Dashboard (`/dashboard`)
- **Adherence Hub:** Replace `Sparkles` icon with clinical `Activity` symbol. Precision SVG adherence ring with smooth stroke animation, paired with three structured micro-KPIs (Doses Logged, Pending Today, Adherence Rate).
- **Chronological Regimen Timeline:** Morning, Afternoon, Evening, and Bedtime slots grouped into clean visual cards with drug form badge, strength chip, instructions, and one-click "Take Dose" and "Skip" actions.
- **Pending Review Alert:** High-visibility banner if unverified lab reports exist.

### 9.4 Medications Inventory (`/medications`)
- **Header & Filter:** Search input with instant filtering by name or strength; segmented tabs for `ACTIVE` vs `ARCHIVED` prescriptions.
- **Prescription Grid:** 2-column or 3-column clinical cards showing prescription color tag, medication form icon, dosage strength, schedule summary, and action menu (Dossier, Archive/Restore).
- **Empty State:** Guided empty state with "Add Prescription" CTA.

### 9.5 Add Medication (`/medications/new`)
- **Clinical Step Form:** Clean, segmented sections:
  1. Drug Identification (Name, Form, Strength, Rx Number, Prescriber).
  2. Adherence Cadence (Daily, Specific Days, Interval Days).
  3. Dose Times & Quantities (Add/Remove daily time slots).
  4. Packaging & Color Tag (Color selector).
- **Inline Schedule Preview:** Live visual feedback of generated dose slots.

### 9.6 Medication Detail Dossier (`/medications/[id]`)
- **Header:** Prescription title, form icon, status chip, and edit/archive actions.
- **Dossier Grid:** 2-column layout with Clinical Specifications (Rx number, prescriber, active dates) on the left and Schedule Matrix (daily times, interval cadence) on the right.

### 9.7 Master Schedule Matrix (`/schedules`)
- **Table View:** Clean, professional clinical table listing all scheduled medications, frequency types, days of week, scheduled dose times, and quantities.
- **Mobile View:** Graceful transition to schedule cards on viewports $<640\text{px}$.

### 9.8 Dose History Audit Log (`/dose-history`)
- **Audit Table:** High-density chronological log of all taken, skipped, and missed doses with exact timestamps, reason codes, and user audit notes.
- **Filter Tabs:** Segmented tab control (`All`, `Taken`, `Skipped`, `Missed`).

### 9.9 Lab Reports & Upload (`/lab-reports`, `/lab-reports/upload`, `/lab-reports/[id]`)
- **Report List:** Diagnostic panel repository with processing status chips (`UPLOADED`, `PROCESSING`, `EXTRACTED`, `VERIFIED`).
- **Upload Dropzone:** Polished drag-and-drop ingestion container with sample laboratory panel auto-loader.
- **Human-in-the-Loop Review (`/lab-reports/[id]`):** Precision biomarker verification table allowing patients to edit extracted names, values, units, and out-of-range flags before committing to permanent records.

### 9.10 Lab Results & Longitudinal Trends (`/lab-results`, `/lab-results/trends`)
- **Results Table:** Searchable registry of confirmed biomarker readings with abnormal range flags.
- **Trends Chart:** Calibrated Recharts visualization with shaded reference interval bands, hover tooltips, and historical data table below.

### 9.11 Caregiver Access & Sharing (`/caregivers`, `/caregivers/accept`)
- **Caregivers:** Active relationship cards showing granted scopes (`VIEW_SCHEDULE`, `VIEW_DOSE_LOGS`, `VIEW_LAB_RESULTS`), invite token generation dialog, and one-click revocation.
- **Accept Page:** Public invitation landing page for invited family members or caregivers.

### 9.12 Settings Hub & Sub-Pages (`/settings`, `/settings/profile`, `/settings/notifications`, `/settings/privacy`)
- **Settings Hub:** Clean 3-card navigation with language and theme switchers.
- **Profile:** Clinical timezone selector with Wall-Clock explanation and emergency contact cards.
- **Notifications:** Quiet hours time pickers and reminder lead times.
- **Privacy Center:** Zero-PII machine learning architecture guarantee, JSON health data export, and permanent cascading account erasure dialog.

---

## 10. Functionality Preservation Matrix

| Feature | Existing Behavior | Dependencies | Redesign Impact | Verification Method |
|---|---|---|---|---|
| **Google Sign-In** | Firebase `signInWithPopup(auth, provider)` creates/updates user doc in Firestore | `auth`, `db`, `GoogleAuthProvider` | Visual button styling and tactile feedback only; handler remains identical | Automated test + manual login test |
| **Email/Password Auth** | `signInWithEmailAndPassword`, `createUserWithEmailAndPassword` | `auth`, `db` | Input styling updated; form submission handler untouched | Automated test + unit tests |
| **Demo Persona Mode** | Instant offline mock authentication (`PATIENT` or `CAREGIVER`) | `signInAsDemo`, `localStorage` | Replaced sidebar banner appearance; state logic preserved | Jest unit tests + manual demo switch |
| **Medication Creation** | `createMedication(uid, input)` creates medication and optional schedule docs | `medications/actions.ts`, Firestore | Redesigned form layout; exact input payload and Zod validation preserved | Zod schema tests + manual creation |
| **Dose Logging (Take)** | `logDose(uid, input)` records taken status with server timestamp | `dose-logs/actions.ts` | Button updated to 44px primary action; handler untouched | Jest timezone/slot tests + manual click |
| **Dose Logging (Skip)** | Opens modal with reason code dropdown and optional note, records `SKIPPED` | `dose-logs/actions.ts` | Modal redesign; select dropdown improved; data payload identical | Zod dose log schema tests |
| **Adherence Calculation** | Calculates percentage, pending, taken, and missed count for active window | `timezone.ts` (`calculateAdherenceMetrics`) | UI ring visual updated; calculation algorithm 100% preserved | Suite 1 unit tests (`npm test`) |
| **Lab PDF Extraction** | Sends file/text to FastAPI `/api/extract/lab-report` or regex fallback | `laboratory/actions.ts`, FastAPI | Dropzone UI redesigned; API call and fallback parser untouched | Pytest AI service suite + Suite 2 tests |
| **Biomarker Confirmation** | Commits edited candidates as verified `LabResult` records | `confirmLabResults`, Firestore | Table cells styled; mapping logic and payload schema preserved | Zod validation tests (`npm test`) |
| **Caregiver Token Flow** | Generates SHA-256 token hash and invite link with expiration | `caregivers/actions.ts` | Modal redesigned; clipboard API and token logic untouched | Zod caregiver schema tests |
| **JSON Record Export** | Generates client-side JSON blob containing all health records and downloads | Native `Blob`, `URL.createObjectURL` | Button styling updated; export schema and download trigger untouched | Manual export verification |
| **Account Erasure** | Deletes user collections, clears `localStorage`, signs out | `signOut`, Firestore | Confirmation modal redesigned; deletion sequence untouched | Manual confirmation check |
| **i18n Localization** | English/Arabic dictionary switch with `dir="rtl"` and class toggle | `language-context.tsx`, `translations.ts` | Layouts use logical CSS (`ltr:`, `rtl:`); dictionary untouched | Suite 4 unit tests (`npm test`) |
| **Lighting Themes** | Daylight, Midnight, and Warm modes via document class and storage | `theme-context.tsx` | CSS variables updated to clinical palette; state logic untouched | Manual toggle test across all 3 modes |

---

## 11. Implementation Architecture

### 11.1 Files to Create
1. `src/components/ui/select.tsx` — Standardized form select primitive with accessible keyboard navigation and custom chevron.
2. `src/components/ui/table.tsx` — Standardized clinical table primitives (`Table`, `TableHeader`, `TableBody`, `TableRow`, `TableHead`, `TableCell`).
3. `src/components/ui/empty-state.tsx` — Standardized empty state component with icon, title, description, and action button.
4. `src/components/ui/metric-card.tsx` — Standardized KPI statistics card.
5. `src/components/ui/tabs.tsx` — Segmented pill tab switcher for views and filters.
6. `src/components/ui/skeleton.tsx` — Subtle animated pulse loading placeholder.

### 11.2 Files to Modify
1. `tailwind.config.ts` — Update color tokens, typography scales, box shadows, and radii to the "Clinical Precision" design system.
2. `src/app/globals.css` — Update CSS custom properties for light, dark, and warm modes; refine typography and scrollbar styles.
3. `src/components/ui/button.tsx` — Refine variants, tactile states, and borders.
4. `src/components/ui/card.tsx` — Standardize radius, padding, borders, and headers.
5. `src/components/ui/input.tsx` — Standardize height, border, and focus states.
6. `src/components/ui/badge.tsx` — Align color variants with clinical semantic tokens.
7. `src/components/ui/alert.tsx` — Refine callout borders and typography.
8. `src/components/ui/modal.tsx` — Elevate backdrop, header, and action buttons.
9. `src/components/layout/sidebar.tsx` — Update sidebar palette, brand header, active link styling, and demo notice.
10. `src/components/layout/topbar.tsx` — Update timezone badge, demo persona switcher, and profile chip.
11. `src/components/layout/dashboard-layout.tsx` — Refine drawer transitions and container padding.
12. `src/components/reminders/active-reminder-alert.tsx` — Update real-time reminder banner styling.
13. `src/app/page.tsx` — Redesign landing page hero, feature cards, and compliance banner.
14. `src/app/(auth)/login/page.tsx` — Redesign login card, Google button, and divider.
15. `src/app/(auth)/register/page.tsx` — Redesign registration card, terms checkbox, and submit button.
16. `src/app/(auth)/forgot-password/page.tsx` — Redesign recovery form and success state.
17. `src/app/(dashboard)/dashboard/page.tsx` — Redesign adherence hub (remove `Sparkles`), metrics, and dose slots.
18. `src/app/(dashboard)/medications/page.tsx` — Redesign prescription cards, search/filter, and actions.
19. `src/app/(dashboard)/medications/new/page.tsx` — Redesign prescription entry form.
20. `src/app/(dashboard)/medications/[id]/page.tsx` — Redesign prescription dossier view.
21. `src/app/(dashboard)/schedules/page.tsx` — Redesign master schedule table using new `Table` component.
22. `src/app/(dashboard)/dose-history/page.tsx` — Redesign audit log using new `Tabs` and `Table` components.
23. `src/app/(dashboard)/lab-reports/page.tsx` — Redesign report list and upload banner.
24. `src/app/(dashboard)/lab-reports/upload/page.tsx` — Redesign PDF dropzone and sample panel selector.
25. `src/app/(dashboard)/lab-reports/[id]/page.tsx` — Redesign biomarker verification table.
26. `src/app/(dashboard)/lab-results/page.tsx` — Redesign biomarker registry table.
27. `src/app/(dashboard)/lab-results/trends/page.tsx` — Redesign Recharts graph and biomarker selector.
28. `src/app/(dashboard)/caregivers/page.tsx` — Redesign caregiver cards, scopes, and invite modal.
29. `src/app/(dashboard)/caregivers/accept/page.tsx` — Redesign invitation acceptance card.
30. `src/app/(dashboard)/settings/page.tsx` — Redesign settings hub navigation cards.
31. `src/app/(dashboard)/settings/profile/page.tsx` — Redesign profile and timezone form.
32. `src/app/(dashboard)/settings/notifications/page.tsx` — Redesign quiet hours and reminder inputs.
33. `src/app/(dashboard)/settings/privacy/page.tsx` — Redesign data export and account erasure dialog.
34. `src/app/privacy/page.tsx` & `src/app/terms/page.tsx` — Redesign legal document shells.
35. `src/app/not-found.tsx` & `src/app/error.tsx` — Redesign error and 404 fallback states.

### 11.3 Files to Preserve Intact (Do Not Alter Logic)
- `src/features/*` (all actions, queries, Firestore calls, and schedule calculators).
- `src/lib/dates/timezone.ts` (timezone math, slot generation, adherence metrics).
- `src/lib/firebase/*` (admin SDK, client SDK, auth context state management).
- `src/lib/validation/schemas.ts` (Zod schemas and TypeScript types).
- `src/lib/i18n/*` (translation dictionaries and language context).
- `src/lib/theme/theme-context.tsx` (lighting mode state engine).
- `ai_service/*` (FastAPI endpoints, OCR logic, regex fallback).
- `tests/*` (all 14 test specifications).

---

## 12. Implementation Phases

```
Phase 1: Foundations & Design Tokens
  └── tailwind.config.ts, globals.css, theme variables
Phase 2: Core Primitives & Design System
  └── Button, Card, Input, Select, Table, Badge, Alert, Modal, Tabs, EmptyState, MetricCard, Skeleton
Phase 3: Application Shell & Navigation
  └── DashboardLayout, Sidebar, Topbar, ActiveReminderAlert
Phase 4: Public & Authentication Pages
  └── Landing (/), Login, Register, Forgot Password, Privacy, Terms, Not-Found, Error
Phase 5: Clinical Core Routes
  └── Dashboard, Medications (List, New, Detail), Schedules, Dose History
Phase 6: Diagnostics, Caregivers & Settings
  └── Lab Reports (List, Upload, Review), Lab Results & Trends, Caregivers (List, Accept), Settings Hub & Sub-pages
```

### Phase 1: Foundations & Design Tokens
- **Scope:** Update Tailwind configuration, CSS custom properties, color palette tokens, font scales, border radii, and shadows.
- **Affected Files:** `tailwind.config.ts`, `src/app/globals.css`.
- **Expected Outcome:** Cohesive "Clinical Precision" color tokens and typography scale active across daylight, midnight dark, and warm comfort modes.
- **Verification:** `npm run build` and visual token inspection.

### Phase 2: Core Primitives & Design System
- **Scope:** Redesign existing UI components (`Button`, `Card`, `Input`, `Badge`, `Alert`, `Modal`) and create new primitives (`Select`, `Table`, `Tabs`, `EmptyState`, `MetricCard`, `Skeleton`).
- **Affected Files:** `src/components/ui/*`.
- **Expected Outcome:** Reusable, accessible, cohesive component kit adhering to the new design system.
- **Verification:** TypeScript typecheck (`npx tsc --noEmit`).

### Phase 3: Application Shell & Navigation
- **Scope:** Redesign `Sidebar`, `Topbar`, `DashboardLayout`, and `ActiveReminderAlert`.
- **Affected Files:** `src/components/layout/*`, `src/components/reminders/*`.
- **Expected Outcome:** Unified, distraction-free clinical navigation with proper LTR/RTL support and mobile drawer behavior.
- **Verification:** Unit tests + responsive drawer verification across breakpoints.

### Phase 4: Public & Authentication Pages
- **Scope:** Redesign Landing page, Login, Register, Forgot Password, Privacy, Terms, 404, and Error boundary.
- **Affected Files:** `src/app/page.tsx`, `src/app/(auth)/*`, `src/app/privacy/*`, `src/app/terms/*`, `src/app/not-found.tsx`, `src/app/error.tsx`.
- **Expected Outcome:** Refined patient-first onboarding, clean authentication cards, accessible medical disclaimer, and trustworthy legal presentation.
- **Verification:** Form submissions, Google OAuth click handler, registration validation.

### Phase 5: Clinical Core Routes
- **Scope:** Redesign Dashboard (`/dashboard`), Medications (`/medications`, `/medications/new`, `/medications/[id]`), Master Schedules (`/schedules`), and Dose History (`/dose-history`).
- **Affected Files:** `src/app/(dashboard)/dashboard/*`, `src/app/(dashboard)/medications/*`, `src/app/(dashboard)/schedules/*`, `src/app/(dashboard)/dose-history/*`.
- **Expected Outcome:** High-density clinical adherence hub, chronological dose timeline, clear prescription management, and structured audit log.
- **Verification:** Dose logging actions, prescription creation, status toggles, Suite 1 & 3 automated tests.

### Phase 6: Diagnostics, Caregivers & Settings
- **Scope:** Redesign Laboratory Panels (`/lab-reports`, `/lab-reports/upload`, `/lab-reports/[id]`), Biomarkers & Trends (`/lab-results`, `/lab-results/trends`), Caregiver Management (`/caregivers`, `/caregivers/accept`), and Settings (`/settings/*`).
- **Affected Files:** `src/app/(dashboard)/lab-reports/*`, `src/app/(dashboard)/lab-results/*`, `src/app/(dashboard)/caregivers/*`, `src/app/(dashboard)/settings/*`.
- **Expected Outcome:** Professional document dropzone, Human-in-the-Loop review table, calibrated Recharts trend visualization, secure caregiver sharing cards, and data privacy center.
- **Verification:** PDF extraction test, biomarker confirmation, Recharts rendering, caregiver invitation link copy, JSON export, full test suite pass (`powershell -ExecutionPolicy Bypass -File scripts/run-all-tests.ps1`).

---

## 13. Testing and Quality Assurance Strategy

After each phase and upon final completion, the following battery of automated and manual verifications will be executed:

1. **TypeScript Type Safety:** `npx tsc --noEmit` must return 0 errors.
2. **ESLint Code Quality:** `npm run lint` must return 0 warnings and 0 errors.
3. **Automated Unit & Integration Test Suite (`npm test`):**
   - Suite 1: Timezone, Schedule & Adherence Calculations (4/4 tests).
   - Suite 2: Fallback Laboratory OCR & Biomarker Extraction (3/3 tests).
   - Suite 3: Runtime Zod Schemas Validation (4/4 tests).
   - Suite 4: Internationalization (i18n) & Arabic Localization (3/3 tests).
4. **Python AI Microservice Pytest Suite:**
   - 7/7 pytest tests passing (`test_api_endpoints.py`, `test_lab_parser.py`).
5. **Next.js Production Build:** `npm run build` must successfully compile all 26 static and dynamic routes.
6. **Cross-Theme Verification:** Visual inspection across Daylight (light), Midnight (dark), and Warm Comfort (blue-light filter) modes.
7. **Cross-Language Verification:** Visual inspection in English (LTR) and Arabic (RTL).
8. **Responsive Breakpoint Testing:** Verification at 320px, 375px, 768px, 1024px, 1440px, and 1920px.

---

## 14. Final Acceptance Criteria

Before the redesign is considered complete, every item on this checklist must be verified:
- [ ] Every one of the 26 application routes has been redesigned to the new design system.
- [ ] All AI design clichés (`Sparkles`, random gradients, neon glow) have been completely removed.
- [ ] No 2018–2020 outdated UI patterns remain.
- [ ] The "Clinical Precision Meets Calm Humanism" design system is uniformly applied.
- [ ] Every interactive control maintains a $\ge 44\times 44\text{pt}$ touch target.
- [ ] Zero horizontal scrollbars exist on any screen size from 320px up to 4K displays.
- [ ] English (LTR) and Arabic (RTL) alignments render with exact logical precision.
- [ ] All three lighting themes (Daylight, Midnight Dark, Warm Comfort) have complete contrast coverage.
- [ ] 100% of existing functionality, event handlers, and data mutations work identically to today.
- [ ] All 14 TypeScript unit tests pass.
- [ ] All 7 Python AI microservice pytest tests pass.
- [ ] Next.js production build (`npm run build`) compiles with zero errors.
- [ ] No hydration errors or console warnings are introduced.

---

> **MANDATORY STOP POINT (PHASE 5):**  
> Per Master Instructions Phase 5, the audit and design analysis are complete, and `REDESIGN_PLAN.md` has been created.  
> **No source code modifications will take place until the user explicitly reviews and approves this plan.**
