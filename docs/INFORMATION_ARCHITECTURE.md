# Information Architecture & Route Hierarchy: Smart Medication Adherence Platform

**Document Version:** 1.0.0  
**Framework:** Next.js 14+ App Router (`src/app/`)

---

## 1. Complete Route Specification & Access Control Matrix

The platform segregates routes into three distinct route groups: `(public)` for unauthenticated landing and informational pages, `(auth)` for authentication workflows, and `(dashboard)` for core authenticated patient and caregiver experiences.

| Route Path | Layout / Route Group | Page Title | Access Level | Description & Core Components |
| :--- | :--- | :--- | :--- | :--- |
| `/` | `(public)` | Home — Smart Medication | Public | Marketing hero, product principles, security guarantees, call to action. |
| `/privacy` | `(public)` | Privacy Policy | Public | Zero-PII policies, data ownership rights, HIPAA posture. |
| `/terms` | `(public)` | Terms of Service | Public | Terms, strict clinical non-diagnostic disclaimers, user obligations. |
| `/login` | `(auth)` | Sign In | Public (Guest only) | Email/password login, remember me, link to password reset & register. |
| `/register` | `(auth)` | Create Account | Public (Guest only) | Account creation, password complexity meter, terms consent. |
| `/forgot-password` | `(auth)` | Reset Password | Public (Guest only) | Email input form, rate-limited recovery email dispatcher. |
| `/dashboard` | `(dashboard)` | Adherence Dashboard | Authenticated (User/Caregiver) | Today's dose schedule, quick-log action, adherence summary, recent lab alerts. |
| `/medications` | `(dashboard)` | My Medications | Authenticated (User/Caregiver*) | Complete medication inventory, search, filter by active/archived. |
| `/medications/new` | `(dashboard)` | Add Medication | Authenticated (Owner only) | Wizard to define drug details, strength, instructions, and initial schedule. |
| `/medications/[id]` | `(dashboard)` | Medication Details | Authenticated (User/Caregiver*) | In-depth prescription profile, schedule timeline, adherence metrics. |
| `/medications/[id]/edit`| `(dashboard)` | Edit Medication | Authenticated (Owner only) | Form to update dosage instructions, colors, or archive status. |
| `/schedules` | `(dashboard)` | Schedules & Regimens | Authenticated (User/Caregiver*) | Daily, interval, and PRN schedule management and calendar view. |
| `/dose-history` | `(dashboard)` | Adherence History | Authenticated (User/Caregiver*) | Chronological audit log of all taken/skipped/missed doses with date filters. |
| `/lab-reports` | `(dashboard)` | Laboratory Reports | Authenticated (Owner only) | Uploaded diagnostic documents, processing statuses, verification state. |
| `/lab-reports/upload` | `(dashboard)` | Upload Lab Report | Authenticated (Owner only) | Drag-and-drop PDF/image uploader with client validation & progress bar. |
| `/lab-reports/[id]` | `(dashboard)` | Review Lab Extraction | Authenticated (Owner only) | Split-pane review interface: PDF viewer + candidate extraction verification. |
| `/lab-results` | `(dashboard)` | Confirmed Lab Results | Authenticated (User/Caregiver*) | Structured table of verified clinical biomarkers with status badges. |
| `/lab-results/trends` | `(dashboard)` | Biomarker Trends | Authenticated (User/Caregiver*) | Longitudinal interactive charts with normal reference bands. |
| `/caregivers` | `(dashboard)` | Caregiver Network | Authenticated (Owner only) | Caregiver invitation manager, active relationships, permission toggles. |
| `/caregivers/accept` | `(dashboard)` | Accept Invitation | Authenticated (Invited User) | Consent screen to accept or decline shared access to a patient profile. |
| `/settings` | `(dashboard)` | Account Settings | Authenticated | Navigation hub for profile, preferences, and privacy controls. |
| `/settings/profile` | `(dashboard)` | Patient Profile | Authenticated | Display name, emergency contacts, localized timezone configuration. |
| `/settings/notifications`| `(dashboard)`| Notifications & Alerts| Authenticated | In-app, web push toggles, sound preferences, quiet hours. |
| `/settings/privacy` | `(dashboard)` | Privacy & Data Export | Authenticated | Data export (JSON/CSV), account deletion with cascading wipe. |

*\*Note: Caregiver access to marked pages requires explicit RBAC permission granted by the patient (`VIEW_SCHEDULE`, `VIEW_DOSE_LOGS`, or `VIEW_LAB_RESULTS`). Caregivers are strictly restricted from `/medications/new`, `/medications/[id]/edit`, `/lab-reports/upload`, and `/caregivers`.*

---

## 2. Navigation Architecture

```mermaid
graph TD
    subgraph Root Layout
        Nav[Global Header / Topbar]
        Sidebar[Responsive Collapsible Navigation Sidebar]
    end

    Sidebar --> S1["Dashboard (/dashboard)"]
    Sidebar --> S2["Medications (/medications)"]
    Sidebar --> S3["Schedules (/schedules)"]
    Sidebar --> S4["Dose History (/dose-history)"]
    Sidebar --> S5["Lab Reports & Trends (/lab-reports, /lab-results)"]
    Sidebar --> S6["Caregivers (/caregivers)"]
    Sidebar --> S7["Settings (/settings)"]

    Nav --> N1["Patient Profile / Switch Persona"]
    Nav --> N2["Notification Bell (Active Reminders)"]
    Nav --> N3["User Avatar & Sign Out Dropdown"]
```

---

## 3. Empty States, Error Boundaries, and Fallback Views

1. **Global Error Boundary (`src/app/error.tsx`):** Catches unhandled client runtime exceptions, provides an accessible apology message, logs error metadata without PII, and offers a `"Try Again"` reload button.
2. **Global Not Found (`src/app/not-found.tsx`):** Custom 404 screen styled with healthcare iconography, directing users safely back to `/dashboard` or `/`.
3. **Contextual Empty States:**
   * *No Medications:* Illustration of a pillbox with copy: *"You haven't added any medications yet. Add your first prescription to start receiving schedule reminders."* Includes primary CTA: `[+ Add Medication]`.
   * *No Lab Results:* Illustration of a clinical test tube with copy: *"No laboratory tests recorded. Upload a PDF lab report to extract and track your biomarkers over time."* Includes CTA: `[Upload Lab Report]`.
   * *No Caregivers:* Copy: *"You haven't shared your adherence records with anyone. Invite a trusted family member or caregiver to keep them informed."* Includes CTA: `[Invite Caregiver]`.
