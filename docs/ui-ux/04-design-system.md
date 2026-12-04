# Phase 3B & 5 — Design System Specification (`04-design-system.md`)

> **Architecture Goal:** Replace fragmented Tailwind color classes and fragile `:where(html.theme-warm)` overrides with a unified **CSS Custom Properties + Semantic Tailwind Token Architecture** supporting **Daylight**, **Warm Comfort**, and **Midnight Dark** across both **LTR** and **RTL (`ar`)** scripts, complying with **WCAG 2.2 AA** (`>= 4.5:1` normal text, `>= 3.0:1` large text / icons / control borders) and **Apple HIG** (`accessibility.md`, `color.md`, `dark-mode.md`, `typography.md`, `layout.md`).

---

## 1. Unified Three-Lighting Color System

All components and pages MUST consume semantic tokens (`bg-surface-card`, `text-label-primary`, `border-control`, etc.) backed by CSS custom properties in [`src/app/globals.css`](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/app/globals.css), never raw palette classes like `bg-white dark:bg-slate-900` or `dark:bg-slate-850`.

### 1.1 Surface, Text & Interactive Brand Tokens (Mathematically Contrast-Verified)

| Semantic Token (`CSS Variable`) | Daylight (`:root`) | Warm Comfort (`.theme-warm`) | Midnight Dark (`.dark`) | Verified WCAG Contrast Evidence |
|---|---|---|---|---|
| `--surface-canvas` | `#F8FAFC` | `#F7F3EA` | `#090D16` | Page canvas base |
| `--surface-card` | `#FFFFFF` | `#FFFDF8` | `#111827` | Card / sheet resting surface |
| `--surface-elevated` | `#F1F5F9` | `#EFE8D8` | `#1E293B` | Hover / nested well / popover surface |
| `--surface-subtle` | `#F8FAFC` | `#F3EDE0` | `#172033` | Muted card / table header surface |
| `--label-primary` | `#0F172A` | `#292524` | `#F8FAFC` | `17.85:1` on `#FFFFFF`; `14.92:1` on `#FFFDF8`; `16.96:1` on `#111827` (**AAA**) |
| `--label-secondary` | `#475569` | `#57534E` | `#CBD5E1` | `7.58:1` on `#FFFFFF`; `7.50:1` on `#FFFDF8`; `9.85:1` on `#1E293B` (**AAA**) |
| `--label-tertiary` | `#526071` | `#655E58` | `#94A3B8` | **Upgraded from failing tokens:** `6.42:1` on `#FFFFFF`, `6.14:1` on `#F8FAFC`; `5.75:1` on `#F7F3EA`; `6.92:1` on `#111827` & `5.71:1` on `#1E293B` (**AA+**) |
| `--border-hairline` | `#E2E8F0` | `#E4DAC7` | `#1F2937` | Structural dividers & card boundaries only (decorative hairline, paired with elevation separation) |
| `--border-control` | `#64748B` | `#655E58` | `#64748B` | **WCAG 1.4.11 Non-Text `>= 3:1`:** Required for interactive inputs, selects, checkboxes, switches (`4.76:1` Daylight; `3.73:1` Dark `#111827`) |
| `--brand-deep` | `#0B4F48` | `#0B4F48` | `#0F766E` | Logo tile, brand headers, high-emphasis banners (`9.43:1` vs `#FFFFFF` Daylight, `9.28:1` vs `#FFFDF8`) |
| `--accent-primary` | `#0F766E` | `#0F766E` | `#2DD4BF` | **Primary interactive CTA & links:** `#0F766E` vs `#FFFFFF` = `5.47:1` (**AA**, replacing `#0D9488` `3.74:1`); Dark `#2DD4BF` on `#0F172A` = `9.59:1` (**AAA**) |
| `--accent-primary-hover` | `#115E59` | `#115E59` | `#5EEAD4` | Pressed / hover primary state |
| `--accent-on-primary` | `#FFFFFF` | `#FFFFFF` | `#042F2E` | Primary CTA button text (`5.47:1` Daylight; `7.77:1` on `#2DD4BF` Dark — replacing white-on-teal `2.49:1` fail) |
| `--accent-tint` | `#F0FDFA` | `#E6F4F1` | `#042F2E` | Active nav pill / highlighted clinical banner background (`#0F766E` on `#F0FDFA` = `5.25:1`) |

### 1.2 Clinical Semantic Palette (`color.md › Semantics`: One Color = One Meaning)

Never rely on color alone — every semantic state pairs hue with a distinct icon + text label (`color.md › Inclusive color`).

| Semantic Role | Surface Bg (Daylight / Dark) | Foreground Text / Icon (Daylight / Dark) | Verified Contrast | Strict Usage Scope |
|---|---|---|---|---|
| **Success / Taken / In-Range** | `#ECFDF5` / `#052E16` | `#047857` / `#34D399` | `5.21:1` (Day) · `7.75:1` (Dark) | Dose `"TAKEN"`, solid CTA button (`#FFFFFF` on `#047857` = `5.48:1`), `"IN RANGE"` biomarker, `"VERIFIED"` lab report |
| **Warning / Skipped / Review / Stale** | `#FFFBEB` / `#451A03` | `#B45309` / `#FBBF24` | `4.84:1` (Day) · `8.97:1` (Dark) | Dose `"SKIPPED"`, `"NEEDS REVIEW"` labs, non-diagnostic disclaimer box, `>120d` price snapshot notice (`#FFFFFF` on `#B45309` = `5.02:1`) |
| **Danger / Missed / Out-of-Range / Destructive** | `#FEF2F2` / `#450A0A` | `#B91C1C` / `#F87171` | `5.91:1` (Day) · `5.84:1` (Dark) | Dose `"MISSED"`, `"OUT OF RANGE"` lab value, HIGH severity drug interaction, Delete Account / Revoke CTAs (`#FFFFFF` on `#B91C1C` = `6.47:1`) |
| **Info / Caregiver Context / System** | `#F0F9FF` / `#172554` | `#0369A1` / `#38BDF8` | `5.57:1` (Day) · `6.86:1` (Dark) | Neutral guidance notes, caregiver read-only session bar, AI non-diagnostic assistant attribution |

### 1.3 Brand Asset & PWA Manifest Realignment
- Replace legacy `#0284c7` sky blue in [`public/manifest.json`](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/public/manifest.json) (`theme_color`, `background_color`), [`public/icon-192.svg`](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/public/icon-192.svg), and [`public/icon-512.svg`](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/public/icon-512.svg) with `#0B4F48` (unmasked rounded-square base + white centered medical cross/heart symbol per `app-icons.md › Icon shape`), and add Next `viewport.themeColor` per appearance in `layout.tsx`.

---

## 2. Typography Scale, Script Pairing & Weights

Load `Inter` (Latin/numerals) and `IBM_Plex_Sans_Arabic` (Arabic RTL) via `next/font/google` in [`src/app/layout.tsx`](file:///c:/Users/janam/Documents/GitHub/Smart%20Medication/src/app/layout.tsx) bound to `--font-sans` and `--font-arabic`, paired cleanly in CSS:
`font-family: var(--font-sans), var(--font-arabic), -apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", system-ui, sans-serif;`

| Role | Mobile (`320–599px`) | Tablet/Desktop (`600px+`) | Line Height | Weight | Tracking / Font Features |
|---|---|---|---|---|---|
| **Hero Display** (Landing `/`) | `30px` (`1.875rem`) | `48px` (`3rem`) | `1.12` | `700–800` | `-0.025em` |
| **Page Title (`<h1>`)** (Dashboard/Auth) | `24px` (`1.5rem`) | `28px` (`1.75rem`) | `1.22` | `700` | `-0.02em` — **Standardize all dashboard `<h1>` headings** (`timeline`, `cost-comparison`, `dashboard`, `medications` currently drift!) |
| **Section Heading (`<h2>`)** | `18px` (`1.125rem`) | `20px` (`1.25rem`) | `1.30` | `600` | `-0.01em` |
| **Card Title (`CardTitle`)** | `16px` (`1rem`) | `17px` (`1.0625rem`) | `1.35` | `600` | Supports polymorphic `as="h2" \| "h3" \| "h4"` to keep heading outlines valid |
| **Body Primary & Form Inputs** | `16px` (`1rem`) | `15px–16px` | `1.50` | `400` / `500` | **`16px` (`text-base`) minimum on mobile inputs** (prevents iOS Safari zoom) |
| **Secondary / Helper / Table Cell** | `14px` (`0.875rem`) | `14px` | `1.45` | `400–500` | Avoid `font-light` on small UI labels (`typography.md › Best practices`) |
| **Caption / Status Micro-Label** | `12px` (`0.75rem`) | `12px` | `1.35` | `600` | Never `< 11px` uppercase tracked labels (`text-[10px]` / `text-[11px]` raised to `12px` minimum for aging-eye legibility per `typography.md › Platform considerations`) |
| **Clinical Numerals** (Times, Doses, Labs, Prices) | Matches parent | Matches parent | `1.20` | `600–700` | `font-variant-numeric: tabular-nums;` (`right-to-left.md › Numbers`: never reverse digit order in RTL; adjust adjacent Arabic badge +2px if next to ALL-CAPS English units) |

---

## 3. Spacing Scale, Layout Grid, Containers & Breakpoints

Follow an explicit `4px` base grid (`4, 8, 12, 16, 20, 24, 32, 40, 48, 64px`):

### 3.1 Seven-Tier Responsive Breakpoint Matrix

| Tier | Viewport Range | Shell Navigation | Content Max Width & Outer Padding | Grid Columns | Table Pattern |
|---|---|---|---|---|---|
| **Small Mobile** | `320px–374px` | Sticky Topbar (`h-14`) + Bottom Quick-Bar (4 tabs + More sheet) or Modal Drawer | `100%`, `px-3 py-4` (`12px` gutter) | `1 col` stacked; compact metric pair `2 col` | Stacked Mobile Card List (`overflow-x-hidden` avoided on scroll ancestors) |
| **Standard Mobile** | `375px–429px` | Same + full brand wordmark (`SmartMed`, never truncated!) | `100%`, `px-4 py-4` (`16px` gutter) | `1 col` cards, `2 col` KPIs | Stacked Mobile Card List |
| **Large Mobile** | `430px–599px` | Same | `100%`, `px-4 py-5` | `1 col` lists, `2 col` form field pairs | Stacked Mobile Card List |
| **Tablet** | `600px–899px` (`sm`/`md`) | Collapsible Sidebar (`72px` mini rail or Drawer toggle) + Topbar (`h-16`) | `100%`, `px-6 py-6` (`24px` gutter) | `2 col` cards, `60/40` split where appropriate | Compact `Table` or 2-col grid |
| **Laptop** | `900px–1279px` (`lg`) | Persistent `240px` (`w-60`) Collapsible Sidebar + Topbar | `max-w-5xl` (`1024px` content), `px-6 py-6` | `2–3 col` grid, `7/5` Dashboard split | Full `Table` with horizontal scroll safety |
| **Desktop** | `1280px–1599px` (`xl`) | Persistent `256px` (`w-64`) Collapsible Sidebar + Topbar | `max-w-7xl` (`1280px` content), `px-8 py-8` | `3 col` grid, `8/4` split panes | Full `Table` |
| **Large Desktop** | `1600px+` (`2xl`) | Persistent `264px` Sidebar + Topbar | Centered `max-w-[1360px]`, `px-10 py-8` | `3–4 col` grid, comfortable line length (`<= 75ch` reading width) | Wide `Table` (`max-w-4xl` constraint on prose forms) |

---

## 4. Border Radius, Borders, Shadows & Z-Index Strategy

### 4.1 Normalized Corner Radii (Eliminating `rounded-xl` / `rounded-2xl` / `rounded-3xl` Drift)

| Element Tier | Token / Tailwind Utility | Radius | Rationale |
|---|---|---|---|
| Badges, small time chips, status pills (`Badge`) | `--radius-sm` (`rounded-md`) | `6px` | Compact tags, nested cleanly inside cards |
| Inputs, Selects, Buttons, List rows (`Input`, `Button`, Nav item) | `--radius-md` (`rounded-lg`) | `10px` | Comfortable tactile touch geometry (`44px` tall controls) |
| Standard Content Cards, Alert Banners, Tables | `--radius-lg` (`rounded-xl`) | `14px` | Concentric `cardRadius = innerControlRadius + padding` |
| Modals, Drawers, Hero Auth Containers (`Modal`) | `--radius-xl` (`rounded-2xl`) | `18px` | Elevated overlays with clear visual depth |
| Circular Avatars, Color Swatches, Adherence Ring Badges | `rounded-full` | `9999px` | Exclusively circular indicators & pill toggles |

### 4.2 Borders, Elevation & Z-Index Stack
- **Card Elevation:**
  - Resting `Card` (`--shadow-card`): `0 1px 2px rgba(15, 23, 42, 0.04), 0 1px 3px rgba(15, 23, 42, 0.03)` + `1px solid var(--border-hairline)`. In Midnight Dark, remove dark shadows and distinguish elevation via surface luminance step (`#111827` -> `#1E293B` + `1px solid #334155`, per `dark-mode.md › Platform considerations`).
  - Popover / Dropdown (`--shadow-elevated`): `0 8px 24px -4px rgba(15, 23, 42, 0.10)` + `1px solid var(--border-hairline)`.
  - Modal / Drawer (`--shadow-dialog`): `0 20px 48px -12px rgba(15, 23, 42, 0.18)`.
- **Strict Z-Index Map:**
  - `z-0`: Base page flow
  - `z-10`: Sticky table headers & inner section headers (fix `html, body { overflow-x: hidden }` -> `overflow-x: clip` in `globals.css` so `sticky` actually works!)
  - `z-20`: Desktop `Sidebar` rail
  - `z-30`: Sticky `Topbar` header & `ActiveReminderAlert` bar
  - `z-40`: Popovers (`LightingControl`, Topbar notification tray) & Toast Undo viewport (`bottom-4 end-4`)
  - `z-50`: Modal Backdrop, `Modal` Dialogs, Mobile Navigation Drawer (guarantee **only one** modal/popover open at once per `modality.md` and `popovers.md`)

---

## 5. Iconography, Charts & Motion Guidelines

### 5.1 Iconography Rules (`icons.md`, `right-to-left.md`)
- Use `lucide-react` at a unified `1.75` (`strokeWidth={1.75}` default, `2` for small `16px` UI glyphs) and standardized optical scale (`16px` inline button/badge, `18px` nav item, `20px` card header, `24px` empty state/hero).
- **Mandatory RTL Directional Flip:** Any directional arrow or chevron (`ArrowLeft`, `ArrowRight`, `ChevronRight`, `ChevronLeft`) MUST apply `rtl:rotate-180`, while clocks (`Clock`), checkmarks (`Check`), shields (`ShieldCheck`), and logos (`HeartPulse`) remain unflipped (`right-to-left.md › Interface icons`).
- **Accessible Naming:** Decorative icons adjacent to visible labels get `aria-hidden="true"`; icon-only buttons MUST supply a localized `aria-label`.

### 5.2 Charting Standards (Recharts on `/lab-results/trends` — `charts.md`, `charting-data.md`)
- Plot area contrast: `CartesianGrid` uses `--border-hairline`; trajectory line uses `--accent-primary` (`#0F766E` Day / `#2DD4BF` Dark, `strokeWidth={2.5}`); data points combine distinct point shape/fill for out-of-range markers (`#B91C1C` diamond/ring vs in-range `#047857` circle — never color alone per `charts.md › Color`).
- Replace `margin={{ left: -10 }}` with measured `YAxis width={48}` (or `orientation={isRtl ? "right" : "left"}` + `XAxis reversed={isRtl}` for Arabic RTL!), and render a screen-reader accessible data summary table directly linked via `aria-describedby`.

### 5.3 Motion, Transitions & Reduced Motion (`motion.md`, `accessibility.md`)
Since `tailwindcss-animate` is not installed, define explicit CSS keyframes in `src/app/globals.css` rather than non-functional utility classes:
- `@keyframes modalEnter`: `180ms cubic-bezier(0.16, 1, 0.3, 1)` (`opacity: 0; transform: scale(0.97) translateY(4px)` -> `opacity: 1; transform: none`).
- `@keyframes drawerEnterLtr` / `drawerEnterRtl`: `220ms cubic-bezier(0.22, 1, 0.36, 1)`.
- `@keyframes bannerEnter`: `200ms ease-out`.
- Micro-interactions: `transition-colors duration-150`, tactile button active press `scale-[0.985]` (`100ms`), smooth adherence ring `stroke-dashoffset` transition (`500ms ease-out`).
- **Reduced Motion Honor:** Under `@media (prefers-reduced-motion: reduce)`, keep opacity crossfades (`100ms`), zero `translate`/`scale`/bounce transforms, and disable pulse animations on `Skeleton`.
