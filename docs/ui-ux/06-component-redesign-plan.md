# Phase 3C & 5 — Component Architecture & Redesign Plan (`06-component-redesign-plan.md`)

> **Scope:** Unified redesign specifications for all **19 existing shared components** in [`src/components/`](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/components) plus **2 essential new system primitives** (`Toast / UndoBanner` and `ResponsiveDataList`), grounded in [`04-design-system.md`](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/docs/ui-ux/04-design-system.md) tokens and Apple HIG (`accessibility.md`, `buttons.md`, `modality.md`, `entering-data.md`, `lists-and-tables.md`, `sidebars.md`, `tab-bars.md`, `toggles.md`, `undo-and-redo.md`).

---

## 1. Layout, Navigation & Notification Shell (`src/components/layout/` & `reminders/`)

### 1.1 `DashboardLayout` ([`dashboard-layout.tsx`](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/components/layout/dashboard-layout.tsx))
- **Purpose:** Authenticated shell providing responsive navigation chrome, consistent max-width content framing, sticky header, and caregiver session banner isolation.
- **Current Defects:** `overflow-x-hidden` breaks nested sticky headers (`L47`); uses dead `tailwindcss-animate` classes (`fade-in`, `slide-in-from-left`); mobile drawer lacks `role="dialog"`, focus trap, Escape dismiss, focus restore, and close button (`shot-dashboard-375-drawer.png`); renders full Sidebar under `allowUnauthenticated`.
- **Target Architecture:**
  - **Responsive Chrome Strategy (`320px–1600px+`):**
    - `>= 900px` (`lg:`): Persistent collapsible `Sidebar` (`256px` expanded or `72px` icon rail) + Topbar (`h-16`) + optional `44px` compact `"Caregiver Monitoring Strip"` when `isCaregiverView`.
    - `600px–899px` (`sm`/`md` Tablet): **Default Sidebar to collapsed Drawer** (toggled via Topbar hamburger) instead of consuming 256px of a 768px screen — immediately curing the `768px` Topbar `"Sign Out"` clipping bug!
    - `< 600px` (`320px–599px` Mobile): Topbar (`h-14`) + accessible slide-over Navigation Drawer (`drawerEnterLtr` / `drawerEnterRtl`) **OR** optional sticky bottom `TabBar` (`tab-bars.md`: 4 primary destinations `Today`, `Meds`, `Labs`, `Caregivers` + `More` sheet drawer) with `pb-safe`.
  - **Accessibility & Technical Fixes:** Replace `overflow-x-hidden` with `overflow-x-clip`; convert Drawer container to proper `role="dialog" aria-modal="true" aria-label={t("nav.navigationDrawer")}` with Focus Trap + Escape handler + restore focus to hamburger button on close; extract unauthenticated flows (`/caregivers/accept` when signed out) to a separate `OnboardingShell`.

### 1.2 `Sidebar` ([`sidebar.tsx`](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/components/layout/sidebar.tsx))
- **Purpose:** Primary multi-section navigation rail across clinical modules.
- **Current Defects:** Renders `<h1>` (`14px`) brand mark (`L67`); flat 10-item list hides `/lab-results`; lacks drawer Close `X`; dark mode active item uses `#0d9488` (`3.74:1` fail); Demo Exit triggers full page reload (`window.location.href`).
- **Target Variants & Taxonomy (`sidebars.md`):**
  - Variants: `rail` (desktop persistent, supports `collapsed` icon+tooltip mode), `drawer` (mobile modal drawer with explicit `44x44px` `X` close button in header).
  - Replace `<h1 ...>SmartMed</h1>` with `<Link href="/dashboard" className="..."><span>SmartMed</span></Link>` (zero `<h1>` inside chrome!).
  - **Three Clean Scannable Groups (`sidebars.md` hierarchy):**
    - **Daily Care:** `Dashboard`, `Medications`, `Schedules`, `Dose History`, `Cost Comparison`
    - **Health Records:** `Timeline`, `Lab Reports`, `Lab Results` *(restored!)*, `Lab Trends`
    - **Coordination & System:** `Caregivers`, `Settings`
  - **Accessible Tokens & States:** Active link uses `--accent-tint` (`#F0FDFA`) + `#0B4F48` text + left/start `3px` accent bar in Daylight (`9.2:1+`) or `--accent-primary` (`#0F766E` Day / `#2DD4BF` Dark with `#042F2E` ink `7.77:1`). Replace `window.location.href` exit with `signOut()` + `router.push("/login")`.

### 1.3 `Topbar` ([`topbar.tsx`](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/components/layout/topbar.tsx))
- **Purpose:** Contextual workspace bar housing mobile drawer trigger, timezone status, patient/caregiver context switcher, notifications popover, theme/language triggers, and session exit.
- **Current Defects:** Overflows at `768px` (`shot-dashboard-768.png`); undersized controls (`36px` Demo toggle, `18px` `<select>`, `38px` toggles, tiny `"Close"` button in popover); notification bell badge sits inside icon path; popover uses unfocusable `<div>` items and English-only strings; truncated `"Sarah Vance (Caregi..."` profile pill.
- **Target Architecture & Responsive Behavior (`toolbars.md`):**
  - Strictly limit Topbar density per breakpoint:
    - `< 640px`: Menu button (`44x44`) + Brand wordmark (`SmartMed`) + Notification Bell (`44x44`) + Overflow/Account Drawer trigger (moving `Language`, `Lighting`, `Timezone`, `Demo Persona Switcher`, and `Sign Out` cleanly inside Topbar menu or Sidebar footer on small screens instead of cramming 6 buttons!).
    - `640px–899px`: Compact icon controls (`44x44px`), Caregiver Patient Switcher dropdown (`44px` tall), `Sign Out` rendered as icon-only with tooltip/aria-label until `xl` (`1280px`) so `768px` **never clips**!
    - `>= 1024px`: Full inline timezone badge, accessible Caregiver Patient selector (`Select` / Combobox), Persona Demo Switcher (`min-h-[44px]`), Notification Bell, Language & Lighting (`44x44px`), User chip (links to `/settings/profile`!), and Sign Out button.
  - **Popover & Notification Tray (`popovers.md`):** Replace clickable `<div>` items with real `<button type="button" className="w-full text-start ...">` rows (`min-h-[44px]`), localize all popover copy into EN/AR, add `"Mark all read"`, outside-click + Escape close + focus return to Bell button, and offset badge cleanly to `top-1 end-1`.

### 1.4 `ActiveReminderAlert` ([`active-reminder-alert.tsx`](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/components/reminders/active-reminder-alert.tsx))
- **Purpose:** Time-critical dose reminder surfaced on `/dashboard` for due/overdue medications.
- **Current Defects:** Uses dead `slide-in-from-top-4`; hardcodes dark `bg-primary-950` in Light/Warm; dismiss wipes reminder permanently; lacks `"Snooze 15m"` & Undo; compares local browser HH:MM instead of patient IANA profile timezone.
- **Target Design (`managing-notifications.md`):**
  - Single-slot focused card (`bg-brand-deep` in Light, `--surface-elevated` with high-contrast teal accent border in Dark) showing Medication Color Indicator, Name (`translateMedicationName`), Strength, Scheduled Time (`formatTimeInZone(profile.timeZone)`), queue badge if `> 1` due (`"1 of 2 due"`), and 3 explicit `44px` actions: **`Mark Taken`** (opens 8s Undo Toast), **`Snooze 15m`**, and **`Dismiss`** (moves card to collapsible `"Dismissed Today"` pill so it can be restored!).

### 1.5 `PwaRegister` ([`pwa-register.tsx`](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/components/pwa-register.tsx))
- **Target Improvement:** Expose silent offline connectivity badge (`navigator.onLine`) and non-intrusive `"New version available — Reload"` banner inside Topbar/Toast when Service Worker detects `updatefound`.

---

## 2. Core UI Primitives (`src/components/ui/` — 14 Existing + 2 New)

### 2.1 `Button` ([`button.tsx`](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/components/ui/button.tsx))
- **Variants (`buttons.md`):**
  - `primary` (`--accent-primary` `#0F766E` / Dark `#2DD4BF` + `--accent-on-primary` `#FFFFFF` / Dark `#042F2E` — **5.47:1 / 7.77:1 contrast**)
  - `secondary` (`--surface-elevated` + `--label-primary` + `1px` hairline border)
  - `outline` (`--surface-card` + `--border-control` `>= 3:1` + `--label-primary`)
  - `danger` (`#B91C1C` Day / `#EF4444` Dark with high-contrast text — **6.47:1**)
  - `success` (`#047857` + `#FFFFFF` — **5.48:1**, replacing failing `#059669` `3.77:1`!)
  - `warning` (`#B45309` + `#FFFFFF` — **5.02:1**, replacing failing `#D97706` `3.19:1`!)
  - `ghost` (`bg-transparent hover:bg-surface-elevated`)
- **Sizes & Bug Fixes:** `sm` (`min-h-[44px] px-3.5 text-sm`), `md` (`min-h-[44px] px-4 text-sm`), `lg` (`min-h-[48px] px-6 text-base`). Standardize custom `px-4.5` (`18px`) -> `px-4` (`16px`); fix LTR spinner `-ml-1 mr-2.5` -> `ms-0 me-2` (`rtl:` friendly!); add `aria-busy={isLoading || undefined}`; support optional `asChild` or dedicated `LinkButton` spacing.

### 2.2 `Card`, `CardHeader`, `CardTitle`, `CardDescription`, `CardContent`, `CardFooter` ([`card.tsx`](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/components/ui/card.tsx))
- **Upgrades:** Replace hardcoded `bg-white dark:bg-slate-900` with `bg-surface-card border-hairline`; refine Midnight Dark elevation to distinct luminance steps + hairline borders; **add `as?: "h2" | "h3" | "h4" | "div"` prop on `CardTitle`** (default `"h2"` or explicit per context) so pages never break `h1 -> h2 -> h3` outlines!

### 2.3 `Input` ([`input.tsx`](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/components/ui/input.tsx)) & **2.4 `Select` ([`select.tsx`](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/components/ui/select.tsx))**
- **Upgrades:**
  - Replace fragile `label.toLowerCase()` ID generation with React 18 **`React.useId()`** (`guaranteed unique even in Arabic or multi-form pages!`).
  - Raise border token from `#CBD5E1` (`1.48:1`) to **`--border-control` (`#64748B` = `4.76:1` Daylight / `3.73:1` Dark)** meeting WCAG 1.4.11 UI boundary contrast.
  - Lock input text floor at **`text-base` (`16px`)** on mobile `< 768px` (zero iOS zoom) and `15px` desktop; support `leadingIcon` (e.g., Search icon inside `Input` instead of unlabelled raw `<input>`), `trailingAction` (clear button / password visibility eye button `44x44px`), and optional `srOnlyLabel` for compact search bars.

### 2.5 `Modal` ([`modal.tsx`](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/components/ui/modal.tsx))
- **Purpose:** Focus-managed confirmation & data-entry dialog (`modality.md`, `sheets.md`).
- **Upgrades:**
  - Use **`React.useId()`** for `aria-labelledby` (`modal-title-${uid}`) and `aria-describedby` (`modal-desc-${uid}`).
  - Add true **Focus Trap** (keep Tab/Shift+Tab inside dialog), auto-focus primary safe input/cancel button on open, restore focus to `document.activeElement` trigger on close, support `closeOnBackdropClick` (disabled for `preventAccidentalDismiss` danger dialogs like Account Deletion!), replace `-mr-1` with logical `pe-1 -me-1`, and replace dead `animate-in`/`zoom-in-95` with CSS `@keyframes modalEnter`.
  - Add size variants (`sm: max-w-md`, `md: max-w-lg`, `lg: max-w-2xl`) and bottom-sheet slide-up geometry below `sm` (`640px`) (`sheets.md`).

### 2.6 `Badge` ([`badge.tsx`](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/components/ui/badge.tsx))
- **Upgrades:** Raise text size from `text-[11px]` to **`text-xs` (`12px`)** for aging-eye legibility; support optional leading `icon` prop (pairing icon + color on all clinical status tags per `color.md`); apply contrast-verified subtle/ink pairs (`--clinical-success-subtle` + `#047857`, `--clinical-warning-subtle` + `#B45309`, `--clinical-danger-subtle` + `#B91C1C`).

### 2.7 `Alert` ([`alert.tsx`](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/components/ui/alert.tsx))
- **Upgrades (`accessibility.md`):** **Stop hardcoding `role="alert"` on all variants!** Map `variant === "danger"` (or explicit `live="assertive"`) -> `role="alert"`, while `info`, `success`, and passive disclaimers render `<div role="region">` or `role="status"` (`aria-live="polite"`) so assistive technology doesn't interrupt initial page reading with 4 simultaneous alerts. Support optional `dismissible` + `action` slot.

### 2.8 `Table` Suite ([`table.tsx`](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/components/ui/table.tsx)) + **New `ResponsiveDataList`**
- **Upgrades:** Keep `Table` for dense desktop data (`>= 768px`) with sticky header (`bg-surface-subtle` enabled once `overflow-x: clip` fixes root scroll!), minimum `12px` readable uppercase column labels contrast `>= 4.5:1` (`--label-tertiary: #526071`), and sortable `aria-sort` header buttons.
- **New Companion Component (`ResponsiveDataList`):** Standardized dual-renderer displaying `<Table>` on `md:` (`>= 768px`) and **Stacked Clinical Key-Value Cards** on `< 768px` (eliminating `539px–722px` horizontal table clipping on `/lab-results`, `/lab-reports/[id]`, `/lab-results/trends`, `/dose-history`).

### 2.9 `Tabs` ([`tabs.tsx`](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/components/ui/tabs.tsx))
- **Upgrades (`segmented-controls.md`, `accessibility.md`):** Raise `TabsTrigger` height from `min-h-[36px]` to **`min-h-[44px]`**; implement full WAI-ARIA `Tabs` pattern (roving `tabIndex`, Left/Right arrow navigation aware of `isRTL`, `Home`/`End`, `aria-controls` + `TabsContent`); add optional numeric `count` badge (`Active (3)`).

### 2.10 `EmptyState` ([`empty-state.tsx`](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/components/ui/empty-state.tsx))
- **Upgrades:** Replace washed-out `text-slate-400` (`2.56:1`) icon well with `--label-secondary` (`7.58:1`); support configurable heading level `as="h2" | "h3"`; support compact `size="compact" | "default"` so inline cards (like `/timeline` empty filter or verified `/lab-reports/[id]`) adopt it consistently.

### 2.11 `LanguageToggle` ([`language-toggle.tsx`](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/components/ui/language-toggle.tsx))
- **Upgrades:** Enforce **`min-h-[44px]`** across `button`, `pill`, and `compact` variants (fixing all `<44px` Topbar & Settings audit failures); implement the currently dead `compact` icon-badge variant (`EN / ع`) for tight `< 430px` headers without truncating sibling brand text; wrap target language word with explicit `<span lang="ar">` or `<span lang="en">` for screen-reader pronunciation switching (`accessibility.md`).

### 2.12 `LightingControl` ([`lighting-control.tsx`](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/components/ui/lighting-control.tsx))
- **Upgrades:**
  - **Actually implement `variant="full"`:** Render a responsive `grid-cols-1 sm:grid-cols-2 lg:grid-cols-4` radio-card selector (`role="radiogroup"`) showing visual swatch previews of Daylight, Warm Comfort, Midnight Dark, and System Auto (`shot-settings-1440.png` fix).
  - Fix trigger height (`38px` -> **`min-h-[44px] min-w-[44px]`**); localize all 4 option titles, descriptions, and menu header (`"إضاءة الشاشة"`) via `useLanguage()`; support ArrowUp/ArrowDown + Escape focus return inside `role="menu"`; replace dead `animate-in` classes with token keyframe transitions.

### 2.13 `MetricCard` ([`metric-card.tsx`](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/components/ui/metric-card.tsx))
- **Upgrades & Adoption:** Wire `MetricCard` directly into `/dashboard`, `/dose-history`, and `/lab-results/trends` delta cards! Add `compact` variant, semantic accent prop (`neutral`, `warning`, `success`), guaranteed non-truncating `min-w-0` multi-line label wrapping on `320px–375px` (`never truncate "ACTIVE..."`!), and `tabular-nums` alignment.

### 2.14 `Skeleton` ([`skeleton.tsx`](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/components/ui/skeleton.tsx))
- **Upgrades & Adoption:** Replace `animate-pulse` when `@media (prefers-reduced-motion: reduce)` is set with a calm static muted tint; provide pre-composed layout helpers (`SkeletonCard`, `SkeletonTableRows`, `SkeletonAdherenceHub`) adopted across all async pages in place of bare `"Loading..."` text (`loading.md`).

### 2.15 Proposed New Primitive #1: `Switch` / `CheckboxCard` (`toggles.md`)
- **Purpose:** Eliminate raw inaccessible `16x16px` and `20x20px` HTML checkboxes on `/settings/notifications`, `/lab-results`, `/caregivers`, and `/register`.
- **Specs:** Visual `44x24px` tactile pill wrapped inside a full `>= 44px` interactive row (`role="switch"`, `aria-checked`, visible `--border-control` border in unchecked state, instant keyboard Space/Enter toggle, bilingual label + helper description bound via `useId()`).

### 2.16 Proposed New Primitive #2: `ToastProvider` + `UndoToast` (`feedback.md`, `undo-and-redo.md`)
- **Purpose:** Non-blocking ephemeral confirmation feedback anchored `bottom-4 end-4` (with `aria-live="polite"`) offering a **`6–8s` `[Undo]` action** on routine clinical actions (`Mark Taken`, `Archive`, `Pause/Resume`) plus clear save confirmation on Profile/Notifications without pushing layout down via static top Alert banners.
