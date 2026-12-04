# UI/UX Design System Specification: Smart Medication Adherence Platform

**Document Version:** 1.0.0  
**Design Philosophy:** Trustworthy, Calm Clinical, High-Legibility Healthcare Interface  
**Compliance Target:** WCAG 2.1 Level AA Accessibility Standard

---

## 1. Visual Identity & Design Principles

The visual design system is engineered specifically for users under medical stress, elderly patients with diminished visual acuity, and caregivers requiring rapid cognitive comprehension.

* **Calm Clinical Aesthetic:** Deep oceanic blues and teals evoke clinical competence, trust, and serenity. Avoid anxious, aggressive reds or chaotic neon gradients.
* **Extreme Legibility & High Contrast:** All core text exceeds a $4.5:1$ contrast ratio against its background. Interactive elements have clear $3:1$ borders and focus rings.
* **Large Touch Targets:** Every interactive button, checkbox, and dose action satisfies a minimum touch target size of $44 \times 44\text{px}$ to accommodate motor tremors or mobile touchscreen tap inaccuracy.
* **State Clarity:** Actions have distinct loading, success, disabled, and error states with assistive icon cues (never relying on color alone).

---

## 2. Design Tokens & Color Palette

### 2.1 Color Tokens (Tailwind CSS Mapping)

| Token Name | Hex Code | Purpose & Semantic Role | Minimum Contrast |
| :--- | :--- | :--- | :--- |
| `primary-900` | `#0f2d4a` | Deepest Navy — High-contrast headings, active states | $12.4:1$ on white |
| `primary-700` | `#1a5276` | Primary Teal/Blue — Brand accents, active links | $7.2:1$ on white |
| `primary-600` | `#2471a3` | Interactive Primary Buttons, primary CTA focus | $5.1:1$ on white |
| `primary-50` | `#f0f7fb` | Soft tint background for active navigation, cards | $1.1:1$ on white |
| `surface-0` | `#ffffff` | Pure White — Card backgrounds, dialog surfaces | Neutral base |
| `surface-50` | `#f8fafc` | Off-white / Cool Slate — App background canvas | Neutral base |
| `surface-200` | `#e2e8f0` | Subtle borders, dividers, disabled button outlines | UI boundary |
| `surface-700` | `#334155` | Secondary body text, table metadata | $6.8:1$ on white |
| `surface-900` | `#0f172a` | Charcoal Black — High-contrast primary body text | $15.1:1$ on white |
| `success-600` | `#16a34a` | Adherence Success — Dose "Taken" badge, confirmation | $4.8:1$ on white |
| `success-50` | `#f0fdf4` | Soft green background for verified lab cards, taken doses | Subtle tint |
| `warning-600` | `#d97706` | Dose "Skipped" badge, review pending, attention needed | $4.6:1$ on white |
| `warning-50` | `#fffbeb` | Soft amber background for unverified lab extraction rows | Subtle tint |
| `danger-600` | `#dc2626` | Critical out-of-range lab result, dose missed, delete CTA | $4.7:1$ on white |
| `danger-50` | `#fef2f2` | Soft red alert banner background | Subtle tint |

---

## 3. Typography Scale

The system utilizes clean system sans-serif typography (`Inter`, `-apple-system`, `BlinkMacSystemFont`, `Segoe UI`, `Roboto`, `sans-serif`) to ensure zero-latency font loading and pristine cross-platform legibility.

| Style Role | Font Size | Line Height | Font Weight | Letter Spacing | CSS Utility |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Display Title** | $32\text{px} / 2.0\text{rem}$ | $40\text{px}$ | $700\text{ (Bold)}$ | `-0.02em` | `text-3xl font-bold tracking-tight text-slate-900` |
| **Section Heading**| $24\text{px} / 1.5\text{rem}$ | $32\text{px}$ | $600\text{ (SemiBold)}$ | `-0.01em` | `text-2xl font-semibold text-slate-900` |
| **Subheading** | $18\text{px} / 1.125\text{rem}$| $28\text{px}$ | $600\text{ (SemiBold)}$ | `0em` | `text-lg font-semibold text-slate-800` |
| **Body (Default)** | $16\text{px} / 1.0\text{rem}$ | $24\text{px}$ | $400\text{ (Regular)}$ | `0em` | `text-base font-normal text-slate-700` |
| **Body (Emphasized)**| $16\text{px} / 1.0\text{rem}$| $24\text{px}$ | $500\text{ (Medium)}$ | `0em` | `text-base font-medium text-slate-800` |
| **Caption / Helper**| $14\text{px} / 0.875\text{rem}$| $20\text{px}$ | $400\text{ (Regular)}$ | `+0.01em` | `text-sm font-normal text-slate-500` |
| **Micro Badge** | $12\text{px} / 0.75\text{rem}$| $16\text{px}$ | $600\text{ (SemiBold)}$ | `+0.02em` | `text-xs font-semibold uppercase tracking-wider` |

---

## 4. Spacing, Elevation & Radii

* **Spacing Grid:** $4\text{px}$ baseline grid ($4, 8, 12, 16, 24, 32, 48, 64\text{px}$).
* **Border Radii:**
  * Small tags / badges: `rounded-md` ($6\text{px}$).
  * Interactive buttons, inputs: `rounded-lg` ($8\text{px}$).
  * Cards, dialog modals: `rounded-xl` ($12\text{px}$).
* **Shadows:** Soft, natural ambient shadows:
  * Card standard: `shadow-sm` (`0 1px 2px 0 rgb(0 0 0 / 0.05)`).
  * Interactive card hover / Popover: `shadow-md` (`0 4px 6px -1px rgb(0 0 0 / 0.1)`).
  * Modal dialog: `shadow-xl` (`0 20px 25px -5px rgb(0 0 0 / 0.1)`).

---

## 5. UI Component Primitives

### 5.1 Buttons
* **Primary:** `bg-teal-700 hover:bg-teal-800 text-white font-medium py-2.5 px-4 rounded-lg shadow-sm focus:ring-2 focus:ring-teal-500 focus:ring-offset-2 min-h-[44px] inline-flex items-center justify-center gap-2 transition-colors`
* **Secondary / Outline:** `border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-medium py-2.5 px-4 rounded-lg min-h-[44px] inline-flex items-center justify-center gap-2 transition-colors`
* **Dose Quick-Action "Taken":** `bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-3 px-6 rounded-lg text-lg min-h-[48px] shadow-sm flex items-center gap-2`
* **Dose Quick-Action "Skip":** `border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-800 font-medium py-3 px-4 rounded-lg min-h-[48px] flex items-center gap-2`

### 5.2 Form Inputs
* Inputs feature explicit `<label>` tags with `htmlFor` references, helper text, and accessible error spans linked via `aria-describedby`.
* High-visibility focus state: `focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-teal-600`.
* Error state: `border-red-500 text-red-900 focus:ring-red-500`.

### 5.3 Status Badges
* `TAKEN`: `bg-emerald-100 text-emerald-800 border border-emerald-200 px-2.5 py-0.5 rounded-full text-xs font-semibold flex items-center gap-1`
* `SKIPPED`: `bg-amber-100 text-amber-800 border border-amber-200 px-2.5 py-0.5 rounded-full text-xs font-semibold flex items-center gap-1`
* `PENDING REVIEW`: `bg-blue-100 text-blue-800 border border-blue-200 px-2.5 py-0.5 rounded-full text-xs font-semibold flex items-center gap-1`
* `OUT OF RANGE`: `bg-rose-100 text-rose-800 border border-rose-200 px-2.5 py-0.5 rounded-full text-xs font-semibold flex items-center gap-1`

### 5.4 Charting Standards (Recharts)
* **Canvas:** Clean white background with subtle horizontal gridlines (`stroke="#e2e8f0"`).
* **Trajectory Line:** Distinct solid stroke (`#0f766e`, `strokeWidth={2.5}`) with solid circular data points (`r={4}`).
* **Reference Range Band:** Shaded soft band (`fill="#f0fdf4"`, `opacity={0.6}`) bound by Upper and Lower Limits of Normal.
* **Tooltips:** Accessible floating card detailing: Exact Value, Standard Unit, Test Date, Reference Range, and Range Status.

---

## 6. Accessibility & Assistive Tech Checklist

1. **Semantic HTML:** `<main>`, `<nav>`, `<aside>`, `<section>`, `<article>`, and `<header>` tags throughout.
2. **Accessible Keyboard Traps:** Dialogs and sheet drawers use Radix focus-trap primitives, returning focus to trigger elements upon dismissal.
3. **Screen Reader Announcements:** Dynamic state updates (e.g., dose logged successfully) broadcast via `aria-live="polite"` live regions.
4. **Motion Preferences:** Respects user's system OS settings via `motion-reduce:transition-none motion-reduce:transform-none`.
