# Smart Medication Adherence Platform — Documentation Index

Welcome to the technical and operational documentation repository for the **Smart Medication Adherence Platform**. This system provides an AI-assisted, privacy-first, secure healthcare management platform for medication scheduling, adherence logging, laboratory report ingestion with OCR extraction, historical trend analysis, and least-privilege caregiver sharing.

---

## 1. Documentation Map & Recommended Reading Order

For engineers, architects, security reviewers, and healthcare product specialists, the documentation should be digested in the following phased sequence:

```mermaid
flowchart TD
    A["1. Foundation<br/>PROJECT_OVERVIEW.md<br/>REQUIREMENTS.md"] --> B["2. Experience & Architecture<br/>USER_FLOWS.md<br/>INFORMATION_ARCHITECTURE.md<br/>UI_UX_DESIGN.md"]
    B --> C["3. Engineering Core<br/>TECHNICAL_ARCHITECTURE.md<br/>DATABASE_SCHEMA.md<br/>API_CONTRACTS.md"]
    C --> D["4. Security & Cloud Infrastructure<br/>SECURITY_AND_PRIVACY.md<br/>FIREBASE_SETUP.md<br/>NOTIFICATIONS_AND_SCHEDULING.md"]
    D --> E["5. Intelligence & OCR Subsystems<br/>AI_AND_OCR.md<br/>AI_SERVICE_API.md"]
    E --> F["6. Quality, Operations & Governance<br/>TESTING_STRATEGY.md<br/>DEPLOYMENT.md<br/>DECISIONS.md<br/>RISKS_AND_LIMITATIONS.md<br/>IMPLEMENTATION_PLAN.md"]
```

---

## 2. Directory Index & Document Summaries

| Document | Purpose & Scope | Target Audience | Primary Focus Areas |
| :--- | :--- | :--- | :--- |
| [`REPOSITORY_AUDIT.md`](./REPOSITORY_AUDIT.md) | Baseline inspection report of the repository prior to construction. | All Engineers | Greenfield status, dependency ecosystem, toolchain versions. |
| [`PROJECT_OVERVIEW.md`](./PROJECT_OVERVIEW.md) | Vision, problem statement, personas, boundaries, and scope constraints. | PM, Designers, Leads | Healthcare adherence gap, non-diagnostic stance, MVP boundaries. |
| [`REQUIREMENTS.md`](./REQUIREMENTS.md) | Traceable functional (FR-001–FR-010) and non-functional requirements. | Product, QA, Engineers | Acceptance criteria, performance targets, accessibility (WCAG AA). |
| [`USER_FLOWS.md`](./USER_FLOWS.md) | End-to-end user journeys with happy, alternate, and error branches. | UI/UX, QA, Frontend | Onboarding, dose logging, OCR review/confirm, caregiver grants. |
| [`INFORMATION_ARCHITECTURE.md`](./INFORMATION_ARCHITECTURE.md) | Sitemap, page routing hierarchy, layout boundaries, and route guards. | Frontend, Architects | Public, authenticated, role-restricted, and fallback views. |
| [`UI_UX_DESIGN.md`](./UI_UX_DESIGN.md) | Design system, WCAG 2.1 AA tokens, typography, component behaviors. | Frontend, UI/UX | Calm clinical aesthetic, accessible colors, high-contrast states. |
| [`TECHNICAL_ARCHITECTURE.md`](./TECHNICAL_ARCHITECTURE.md) | High-level system topology, sequence diagrams, and trust boundaries. | System Architects, Leads | Next.js App Router, Firebase services, Python AI worker, trust model. |
| [`DATABASE_SCHEMA.md`](./DATABASE_SCHEMA.md) | Complete Firestore collections, field definitions, indices, and queries. | Backend, Database Eng | Subcollection vs root trade-offs, timezone handling, audit fields. |
| [`FIREBASE_SETUP.md`](./FIREBASE_SETUP.md) | Step-by-step cloud configuration, local emulators, and credential guide. | DevOps, Full-Stack | Auth, Firestore, Storage, Emulators, Security Rules deployment. |
| [`SECURITY_AND_PRIVACY.md`](./SECURITY_AND_PRIVACY.md) | Threat modeling, zero-trust rules, zero-PII transmission, HIPAA alignment. | Security, Compliance | Firestore/Storage rules, sanitization, caregiver permission scoping. |
| [`AI_AND_OCR.md`](./AI_AND_OCR.md) | OCR pipeline architecture, document parsing, candidate normalization. | AI Eng, Full-Stack | PDF parsing, OCR fallbacks, candidate confidence, human-in-the-loop. |
| [`AI_SERVICE_API.md`](./AI_SERVICE_API.md) | REST API specification for the Python FastAPI extraction engine. | AI Eng, Backend | Endpoints, Pydantic contracts, payload limits, error codes. |
| [`API_CONTRACTS.md`](./API_CONTRACTS.md) | Server Action and Next.js Route Handler interfaces and Zod schemas. | Frontend, Backend | Type contracts, validation rules, mutation responses. |
| [`NOTIFICATIONS_AND_SCHEDULING.md`](./NOTIFICATIONS_AND_SCHEDULING.md) | Multi-channel reminder architecture, scheduling engines, and deduplication. | Backend, Mobile/Web | In-app, Web Push, Cron triggers, idempotency keys, timezones. |
| [`TESTING_STRATEGY.md`](./TESTING_STRATEGY.md) | Comprehensive QA plan across unit, integration, rules, and E2E tiers. | QA, All Engineers | Jest/Vitest, Firebase Emulators, synthetic test vectors, coverage. |
| [`DEPLOYMENT.md`](./DEPLOYMENT.md) | Cloud hosting, continuous integration, Docker containers, and rollbacks. | DevOps, SRE | Vercel, Firebase App Hosting, Cloud Run, health check probes. |
| [`IMPLEMENTATION_PLAN.md`](./IMPLEMENTATION_PLAN.md) | Phased execution roadmap with granular tasks, dependencies, and statuses. | Project Manager, Leads | Milestones 1–8, task tracking, verification checklists. |
| [`DECISIONS.md`](./DECISIONS.md) | Architecture Decision Records (ADRs) tracking foundational choices. | Architects, Reviewers | ADR-001 (Framework) through ADR-008 (AI Pipeline Isolation). |
| [`RISKS_AND_LIMITATIONS.md`](./RISKS_AND_LIMITATIONS.md) | Risk assessment matrix, mitigation strategies, and clinical disclaimers. | Leadership, Legal | OCR inaccuracies, reminder latency, non-diagnostic boundaries. |

---

## 3. Developer Guidance Before Code Modifications

Before modifying code in any tier, developers must review specific target specifications:
* **Modifying Data Models or Firestore Queries:** Review [`DATABASE_SCHEMA.md`](./DATABASE_SCHEMA.md) and [`SECURITY_AND_PRIVACY.md`](./SECURITY_AND_PRIVACY.md).
* **Modifying UI or Adding Pages:** Review [`UI_UX_DESIGN.md`](./UI_UX_DESIGN.md) and [`INFORMATION_ARCHITECTURE.md`](./INFORMATION_ARCHITECTURE.md).
* **Altering AI/OCR Document Processing:** Review [`AI_AND_OCR.md`](./AI_AND_OCR.md) and [`AI_SERVICE_API.md`](./AI_SERVICE_API.md).
* **Updating Schedules or Reminders:** Review [`NOTIFICATIONS_AND_SCHEDULING.md`](./NOTIFICATIONS_AND_SCHEDULING.md).
* **Deploying Rules or Cloud Resources:** Review [`FIREBASE_SETUP.md`](./FIREBASE_SETUP.md) and [`DEPLOYMENT.md`](./DEPLOYMENT.md).
