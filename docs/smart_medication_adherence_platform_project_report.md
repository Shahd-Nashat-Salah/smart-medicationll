# SMART MEDICATION ADHERENCE PLATFORM
## An AI-Assisted Platform for Medication Tracking, Laboratory Result Monitoring, and Treatment-Cost Awareness
### GRADUATION PROJECT REPORT / PROPOSAL
Prepared as a working document for project planning, implementation, and presentation

| Document field | Details |
| :--- | :--- |
| Project name | Smart Medication Adherence Platform |
| Project type | AI-assisted healthcare software platform |
| Target users | Patients and consent-authorized caregivers |
| Initial demonstration scope | A limited, clearly defined patient scenario (e.g., diabetes follow-up) using consented or synthetic data |
| Team | Six roles proposed in the original presentation; names to be added by the team |
| Status | Proposal / design document — implementation details must be validated by the team |

**Important:** This platform is intended for organization, reminders, and informational support. It does not diagnose conditions, prescribe treatment, or authorize medication changes.

---

## Document Guide
1. Executive Summary
2. Background and Problem Statement
3. Proposed Solution and Objectives
4. Scope and Feature Set
5. User Roles and User Journeys
6. Functional Requirements
7. AI/ML Components
8. System Architecture
9. Data Model and Database Entities
10. Main Workflows
11. Safety, Privacy, and Security
12. Testing and Evaluation
13. Project Plan and Milestones
14. Team Roles
15. Risks and Mitigation
16. Demo Scenario
17. Expected Outcomes and Success Metrics
18. Limitations and Future Work
19. Conclusion
* Appendix A: Example API Endpoints
* Appendix B: Glossary
* Appendix C: References and Data Notes

---

## 1. Executive Summary
Smart Medication Adherence Platform is a proposed web-based healthcare support system that helps patients organize prescribed medicines, receive dose reminders, record dose confirmations, share adherence status with a caregiver when authorized, upload laboratory reports, review extracted laboratory values over time, and compare medicine costs using verified data. The project combines conventional software engineering with selected AI capabilities such as optical character recognition (OCR), medicine-entity matching, laboratory-value extraction, and trend analysis.

The central idea is to connect medication routines with a longitudinal view of health information while carefully avoiding unsupported medical claims. The system may display whether laboratory measurements are moving toward a reference or clinician-defined target range, but it must not claim that medication adherence caused an outcome. Any medicine alternative is shown for discussion with a pharmacist or doctor; the platform must never silently substitute or change a prescription.

The recommended development strategy is to deliver a reliable core platform first, then add AI features that can be evaluated using a documented test set. The initial demonstration should be limited in scope and use synthetic or explicitly consented data.

---

## 2. Background and Problem Statement
Patients and caregivers may face several connected challenges:
* **Missed or uncertain doses:** users may forget schedules or confuse similar-looking packages.
* **Scattered health information:** laboratory reports use different layouts, names, units, and reference ranges.
* **Difficulty comparing medicine costs:** users may not know which products share the same active ingredient, strength, and dosage form.
* **Limited shared visibility:** a caregiver may need a consent-based view of whether doses were confirmed.
* **Difficult-to-understand reports:** medical terminology and historical results can be hard to interpret without assistance.

### 2.1 Problem Statement
There is a need for a simple, privacy-conscious platform that brings medication schedules, dose confirmations, laboratory records, and medicine-cost information into one organized workflow, while using AI to reduce manual data entry and improve the readability of information.

---

## 3. Proposed Solution and Objectives
The platform provides a shared patient-caregiver experience, medication reminders, medicine capture by name/photo/barcode, lab-report upload and extraction, historical charts, basic medication safety checks, and price comparisons based on verified medicine data.

### 3.1 Main Objectives
* Make it easier to maintain an accurate medication schedule.
* Record dose status with timestamps and distinguish user confirmation from verified ingestion.
* Allow the patient to grant, review, and revoke caregiver access.
* Extract selected laboratory values from uploaded reports and retain their units, dates, and source report.
* Display laboratory trends with appropriate reference ranges and explain uncertainty.
* Compare treatment costs only when medicine identity, strength, form, pack size, and price data are sufficiently reliable.
* Evaluate each AI component with measurable criteria and documented test cases.

---

## 4. Scope and Feature Set

| Module | Core functions | Priority |
| :--- | :--- | :--- |
| Patient account and access | Registration/login, profile, consent, role-based access | Must-have |
| Medication management | Add/edit medicine, dose instructions as prescribed, schedule, package photo | Must-have |
| Reminder and adherence log | Scheduled notifications, confirm/skip/missed status, history, caregiver view | Must-have |
| Medicine scanner | Barcode lookup and OCR-assisted extraction with user confirmation | High |
| Lab report management | Upload report, extract values/units/dates/reference ranges, manual correction | Must-have |
| Lab trends | Charts, comparisons, source traceability, cautious plain-language summaries | High |
| Medication safety checks | Duplicate active ingredients and selected known interactions using trusted data | High; only with verified sources |
| Cost comparison | Price per dose/course, data date, matched strength/form, pharmacist review warning | High; depends on data |
| AI report assistant | Explain terms and summarize uploaded report with citations to extracted values | Optional |
| Voice accessibility | Speech input/output and accessible UI | Future/optional |
| Risk prediction | Exploratory trend or adherence-pattern analysis | Future; needs suitable data and validation |
| Unified health timeline | Chronological view of medication events and laboratory results | High |

### 4.1 Recommended Minimum Viable Product (MVP)
To avoid over-scoping, the MVP should include authentication, medication schedules, reminders and dose logs, consent-based caregiver access, laboratory report upload, manual correction of extracted data, and a basic lab trend chart. Add OCR and drug matching after the core workflow is reliable. Drug-interaction alerts and price comparisons should only be demonstrated when the team has a trustworthy, legally usable data source.

### 4.2 Out of Scope
* Diagnosing diseases or replacing clinical judgement.
* Changing medication, dose, or timing automatically.
* Guaranteeing that a patient has swallowed a medicine based on a button press.
* Claiming that adherence caused a laboratory improvement.
* Making high-risk predictions for real patients without suitable clinical validation and oversight.

---

## 5. User Roles and User Journeys

### 5.1 Patient
* Creates an account and sets basic preferences.
* Adds prescribed medicines and confirms the entered details.
* Receives reminders and records a dose status.
* Uploads laboratory reports and checks extracted values before saving.
* Chooses whether to share selected information with a caregiver.

### 5.2 Caregiver
* Receives access only after patient authorization.
* Views the permitted medication schedule and confirmation history.
* Receives a notice for a dose that remains unconfirmed according to configured rules.
* Cannot change prescriptions or see data outside the granted permissions.

### 5.3 Administrator / Data Maintainer
Maintains approved reference data, monitors data quality, manages technical access, and audits updates. Administrative access must not imply unrestricted access to private patient records.

---

## 6. Functional Requirements

| ID | Requirement |
| :--- | :--- |
| FR-01 | The system shall authenticate users and enforce role-based access. |
| FR-02 | The patient shall be able to add, edit, pause, and archive a medication schedule. |
| FR-03 | A medication record shall store the medicine name, active ingredient if known, strength, dosage form, prescribed instructions, schedule, and source of entry. |
| FR-04 | The system shall create reminder events according to the saved schedule and avoid duplicate events for the same dose. |
| FR-05 | The patient shall be able to record a dose as confirmed, skipped, or not taken/unknown, with timestamp and optional note. |
| FR-06 | The system shall state that confirmation is user-reported and is not proof of ingestion. |
| FR-07 | The patient shall be able to grant and revoke caregiver access. |
| FR-08 | The user shall be able to upload a lab report and review extracted fields before saving. |
| FR-09 | Each laboratory result shall preserve value, unit, date, reference range, source report, and extraction confidence where available. |
| FR-10 | The system shall show trends only for comparable results and flag unit or test-name mismatches. |
| FR-11 | Medicine matching shall distinguish active ingredient, strength, and dosage form; uncertain matches shall require confirmation. |
| FR-12 | Price comparisons shall show the source and date of prices and avoid unsupported claims of equivalence. |
| FR-13 | The system shall maintain audit records for sensitive changes and access grants. |
| FR-14 | The system shall support data export or deletion according to the agreed privacy policy and applicable requirements. |
| FR-15 | The system shall display a clear limitation notice that it does not diagnose, prescribe, or replace a clinician. |

---

## 7. AI / Machine Learning Components

### 7.1 Medicine Image and Barcode Recognition
* **Input:** a user-captured package image or barcode.
* **Processing:** image-quality checks, barcode decoding where possible, OCR for visible text, text normalization, and candidate matching against a curated medicine catalogue.
* **Output:** proposed medicine name, strength, dosage form, and confidence/uncertainty indicators. The user must confirm the result before it becomes a medication record.
* **Evaluation:** exact-match accuracy for name/strength/form, field-level precision and recall, OCR character error rate where useful, and a separate analysis of low-quality images and look-alike products.

### 7.2 Laboratory Report Extraction
* **Input:** image or PDF report.
* **Processing:** document/image preprocessing, OCR, identification of test names, values, units, dates, and reference ranges, then normalization to a canonical schema. The interface must let the user inspect and correct every extracted value. Low-confidence fields should be highlighted rather than silently accepted.
* **Evaluation:** exact or tolerance-based value accuracy, unit extraction accuracy, date accuracy, reference-range extraction accuracy, and the rate of fields requiring manual correction.

### 7.3 Medicine Entity Matching and Duplicate Detection
Normalize spelling and Arabic/English variants, then compare active ingredient, strength, dosage form, and where relevant release type. Fuzzy text similarity may generate candidates but must not be the only safety rule. Use trusted, reviewed medicine records and show the reason for a possible duplicate.

### 7.4 Medication Interaction Checks
This should initially be a rule-based module backed by a verified drug-interaction source rather than a free-form LLM judgement. Every alert should include its basis, severity classification from the source if available, and a direction to consult a qualified clinician or pharmacist. If a reliable data source cannot be obtained, defer this feature rather than inventing interaction rules.

### 7.5 Laboratory Trend Analysis
Plot results by date after checking that the test identity and units are comparable. Use the report's reference interval and, where applicable, clinician-defined targets. Avoid a universal rule such as 'lower is always better'; interpretation depends on the test and the patient's context.

### 7.6 Adherence Pattern Analytics
Analyze user-reported dose logs to summarize confirmation rates, late confirmations, and recurring time patterns. A predictive model should be considered only if the team has enough representative, consented data and a clearly defined target. Do not treat missing confirmation as definite non-adherence.

### 7.7 AI Report Assistant (Optional)
A language model can explain terminology and summarize the values already extracted. It should be grounded in the uploaded report and trusted explanatory material, identify missing context, avoid diagnosis or prescribing, and clearly separate source values from generated explanations. A human-reviewed test set should be used to assess factual consistency and hallucinations.

### 7.8 AI Evaluation Plan

| Component | Suggested measures | Test approach |
| :--- | :--- | :--- |
| Medicine OCR/matching | Name/strength/form exact match; precision/recall; confidence calibration | Labeled package images, separated into development and test sets |
| Lab extraction | Field-level accuracy, unit/date accuracy, correction rate | Human-verified reports across supported layouts |
| Duplicate detection | Precision, recall, false-alert rate | Curated positive/negative medicine pairs |
| Trend analytics | Correct comparability checks; calculation correctness | Synthetic and reviewed longitudinal records |
| LLM summaries | Factual consistency, unsupported-claim rate, completeness | Clinician- or domain-reviewed rubric-based evaluation |

---

## 8. System Architecture
A practical first version can use a web application with a clear separation between user interface, backend services, AI processing, and the database.

| Layer | Responsibilities | Example implementation options |
| :--- | :--- | :--- |
| Frontend | Patient/caregiver dashboard, medication forms, upload review, charts | React or a comparable web framework |
| Backend API | Authentication, authorization, schedules, dose logs, report management | Python FastAPI or Django; alternatives are acceptable |
| AI processing | OCR, normalization, entity matching, lab extraction, analytics | Python, OCR engine, barcode library, validated model/service |
| Database | Users, medicines, schedules, dose events, lab results, consent and audit logs | PostgreSQL or another relational database |
| File storage | Uploaded report files and package images | Private object storage with access controls |
| Notification service | Scheduled reminders and escalation rules | A reliable scheduler/queue plus supported notification channel |
| Data catalogue | Medicine identities, approved interaction references, prices and provenance | Curated import process with source/date/version tracking |

### 8.1 High-Level Flow
1. User enters information or uploads a medicine image/lab report.
2. Backend checks identity, permissions, file type, and size.
3. AI service extracts candidate fields and confidence values.
4. User reviews and corrects the extracted data.
5. Backend stores the confirmed data and its source/audit details.
6. Dashboard displays schedules, history, and appropriately qualified trends.
7. Notification service sends reminders and authorized caregiver notices.

### 8.2 Proposed Technology Stack
Suggested stack, subject to team experience: Python for backend and AI; FastAPI or Django for APIs; PostgreSQL for structured data; React for the web interface; an OCR engine and barcode decoder for document capture; and a charting library for time-series visualization. These are recommendations, not technologies confirmed as already implemented.

---

## 9. Data Model and Database Entities

| Entity | Key fields / purpose |
| :--- | :--- |
| User | user_id, display_name, login identifier, role, preferences |
| CaregiverConsent | patient_id, caregiver_id, scope, granted_at, revoked_at |
| MedicationCatalog | catalog_id, brand/generic name, active ingredients, strength, form, release type, source, updated_at |
| PatientMedication | patient_medication_id, patient_id, catalog_id, prescribed instructions, start/end dates, status, entered_by |
| MedicationSchedule | schedule_id, patient_medication_id, schedule rule, timezone, reminder settings |
| DoseEvent | dose_event_id, schedule_id, scheduled_at, user-reported status, confirmed_at, note |
| LabReport | report_id, patient_id, file reference, report date, source, processing status |
| LabResult | result_id, report_id, canonical test name, original test name, value, unit, reference range, confidence, reviewed_by |
| MedicinePrice | catalog_id, pack details, price, currency, source, observed_at |
| InteractionReference | drug pair/ingredient pair, documented interaction, severity/source fields, version date |
| AuditLog | actor, action, record type, timestamp, access/change metadata |

**Database design principle:** keep the original extracted text and the reviewed/normalized value separately where feasible. Store units and source provenance; never assume two numeric lab values are comparable solely because their labels look similar.

---

## 10. Main Workflows

### 10.1 Add a Medicine
1. Patient types a name or captures a package image/barcode.
2. The system returns candidate catalogue matches and any extracted fields.
3. The patient confirms the medicine identity and enters the prescribed instructions from the clinician/pharmacy label.
4. The patient reviews the schedule and reminder settings.
5. The system saves the record and creates reminder events.

### 10.2 Reminder and Dose Status
1. A scheduled reminder is generated once for the relevant dose event.
2. The patient records a status such as confirmed, skipped, or unknown/not taken, depending on the interface design.
3. The event is timestamped and shown in the history.
4. If it remains unconfirmed, the system may repeat a reminder and notify an authorized caregiver according to patient-selected rules.
5. The app must not recommend taking an extra dose to compensate for a missed one; it should direct the user to their prescribed instructions or a qualified professional.

### 10.3 Upload and Review a Lab Report
1. Patient uploads a supported image or PDF.
2. The extraction service identifies test names, values, units, dates, and reference ranges.
3. The interface highlights uncertain fields and displays the source report alongside extracted values.
4. The patient reviews and confirms or edits values before they enter the timeline.
5. The dashboard compares compatible results over time and displays relevant caveats.

### 10.4 Compare Medicine Cost
1. The system identifies a candidate match by active ingredient, strength, dosage form, and relevant release characteristics.
2. It checks that price and pack information are recent and traceable to a source.
3. It calculates comparable price-per-dose or another clearly stated unit.
4. It labels the result as a comparison for discussion, not an instruction to switch.
5. The user is advised to confirm any substitution with a pharmacist or prescriber.

---

## 11. Safety, Privacy, and Security

### 11.1 Medical Safety
* No diagnosis, prescribing, dose adjustment, or automatic substitution.
* All AI-extracted medicine and lab fields require review when uncertainty could affect interpretation.
* Interaction alerts require a credible, maintained reference source.
* Reference intervals vary by laboratory and test method; preserve the source range and unit.
* Trend summaries must not claim cause and effect between adherence and lab outcomes.
* Provide a clear route for users to seek professional advice for questions or concerning results.

### 11.2 Privacy and Security
* Use HTTPS in transit and encryption at rest where supported.
* Apply least-privilege access and verify authorization on every sensitive API request.
* Obtain explicit, revocable patient consent for caregiver sharing.
* Store uploaded medical reports privately and use short-lived authorized access links where appropriate.
* Avoid putting sensitive health details in notification previews unless the user chooses to enable them.
* Keep audit logs for access grants and sensitive record changes.
* Define retention, export, deletion, backup, and incident-handling procedures.
* Use synthetic or explicitly consented data in demonstrations; remove direct identifiers from test datasets.

### 11.3 Responsible AI
The system should communicate uncertainty, retain source traceability, support manual correction, and be tested across Arabic and English reports and a range of image quality. Do not present a model output as medically verified merely because it is generated confidently.

---

## 12. Testing and Evaluation

| Test level | Examples |
| :--- | :--- |
| Unit testing | Dose schedule calculations, duplicate event prevention, price-per-dose calculations, unit conversion safeguards |
| Integration testing | Frontend-to-API flows, file upload, OCR pipeline, database persistence, notification delivery |
| Security testing | Unauthorized access attempts, caregiver scope enforcement, expired/revoked consent, file validation |
| Usability testing | Can a user add a medicine, confirm a dose, upload a report, and correct an extraction? |
| AI testing | Held-out image/report test sets, per-field metrics, confidence/uncertainty checks, failure analysis |
| End-to-end demo | Complete scenario from medicine capture to reminder and from lab upload to reviewed trend chart |

### 12.1 Acceptance Criteria (Initial Targets to Agree as a Team)
Set numeric targets only after building a small labeled pilot set and understanding its difficulty. Suggested acceptance criteria: no unauthorized caregiver access in the security test suite; no duplicate dose event for repeated processing of the same schedule item; all lab values can be traced to a source report; uncertain OCR fields require review; price comparisons show source and date; and all safety-related screens clearly state system limitations. AI accuracy targets should be formally agreed after baseline measurement rather than invented in advance.

---

## 13. Project Plan and Milestones

| Phase | Work items | Deliverable |
| :--- | :--- | :--- |
| 1. Requirements and feasibility | Confirm users, MVP, data sources, consent/privacy requirements | Requirements specification and risk register |
| 2. Data and design | Database schema, API contracts, UI wireframes, sample datasets | Architecture and design pack |
| 3. Core platform | Authentication, medicine schedule, dose log, caregiver permissions | Working core web app |
| 4. Lab workflow | Report upload, extraction pipeline, correction screen, charts | Lab module with traceable values |
| 5. Medicine intelligence | Catalogue import, OCR/barcode matching, duplicate detection | Medicine scanner and matching evaluation |
| 6. Safety and cost | Verified interaction data if available, price provenance and comparisons | Reviewed safety/cost modules or documented deferral |
| 7. Testing and integration | End-to-end tests, security tests, AI evaluation, usability fixes | Test report and stable demo |
| 8. Final delivery | Documentation, presentation, demo script, limitations and future work | Final report, presentation, demonstration |

A semester timeline should be agreed with the supervisor. The team should validate medicine data availability early, because data access can affect the feasibility of interaction checking and Egyptian price comparisons.

---

## 14. Team Roles

| Role | Responsibilities | Key deliverable |
| :--- | :--- | :--- |
| AI Engineer 1 | Medicine image OCR, barcode workflow, medicine candidate matching | Recognition pipeline and evaluation |
| AI Engineer 2 | Lab extraction, summary generation, trend/adherence analytics | Extraction/analytics modules and evaluation |
| Data Engineer | Medicine catalogue, lab-name/unit normalization, data quality and provenance | Versioned datasets and validation rules |
| Backend Engineer 1 | Authentication, patient records, schedules, dose events, notifications | Core API and reminder service |
| Backend Engineer 2 | File processing, lab APIs, price/interaction integration, security and audit | Secure integration services |
| Frontend Engineer | Patient/caregiver dashboard, Today, Medications, Labs, review and chart screens | Responsive user interface |

All team members should share responsibility for integration, testing, documentation, and the final demonstration.

---

## 15. Risks and Mitigation

| Risk | Impact | Mitigation |
| :--- | :--- | :--- |
| Incorrect OCR or drug match | Wrong medicine data may be saved | Confidence thresholds, user confirmation, curated catalogue, error analysis |
| Incorrect lab extraction/unit | Misleading trend or summary | Preserve original report, manual review, unit validation, traceability |
| Unavailable or stale medicine prices | Misleading savings claims | Confirm source early, timestamp prices, display missing/stale data, defer unsupported comparisons |
| Incomplete interaction data | False reassurance or false alerts | Use an authoritative source, document coverage, do not claim exhaustive screening |
| Privacy breach | Exposure of sensitive records | Least privilege, encryption, audit logs, consent checks, security tests |
| Scope too large | Incomplete implementation | Build MVP first; treat voice and prediction as optional |
| Small or biased AI dataset | Poor generalization | Use a representative held-out set, document limitations, avoid unsupported performance claims |
| Overstated health conclusions | Potential harm and loss of trust | Use cautious language and clinician review; no causal claims or diagnosis |

---

## 16. Demo Scenario
The final presentation can demonstrate a single synthetic patient scenario end-to-end:
1. A patient adds a medicine by photographing its package; the system extracts candidate details and asks the user to confirm them.
2. The medicine appears in the schedule and a reminder is generated.
3. The patient records a dose confirmation; the caregiver dashboard updates only if consent has been granted.
4. The patient uploads a sample laboratory report; extracted values are displayed beside the original and corrected before saving.
5. A chart compares compatible historical values and shows their units and reference ranges.
6. The medication list is checked for duplicate active ingredients using the curated catalogue.
7. If current, reliable price data are available, the system shows a transparent cost comparison and a professional-review notice.
8. The demo closes with AI evaluation metrics, known limitations, and the privacy/consent workflow.

---

## 17. Expected Outcomes and Success Metrics

| Area | Metric / evidence |
| :--- | :--- |
| Core reliability | Successful end-to-end flows; no duplicate dose events in defined tests |
| Access control | All caregiver authorization/revocation test cases pass |
| Medicine recognition | Measured name/strength/form performance on held-out labeled images |
| Lab extraction | Measured field-level accuracy and manual correction rate |
| Data quality | Percentage of records with units, source, date, and provenance |
| Cost comparison | Percentage of displayed comparisons with verified match fields and dated price source |
| Usability | Task completion rate and observed user difficulties in a small usability test |
| Responsible output | Documented failure cases, uncertainty handling, and no unsupported diagnostic claims in reviewed scenarios |

The final report should publish measured results from the team's actual tests. Do not report planned targets as achieved results.

---

## 18. Limitations and Future Work

### 18.1 Known Limitations
* OCR quality depends on image clarity, lighting, layout, language, and report format.
* Medicine catalogue coverage and price freshness depend on lawful, reliable data access.
* Lab results may not be comparable across units, methods, laboratories, or patient contexts.
* User-reported dose confirmations do not prove ingestion.
* Predictive models require sufficient representative data and external validation before any clinical use.

### 18.2 Future Work
* Mobile application with dependable operating-system-level notifications.
* Arabic voice assistant and accessibility improvements.
* Integration with approved clinical systems or pharmacy data sources where permitted.
* Clinician-reviewed patient summaries and exportable visit reports.
* Expanded lab test catalogue and multilingual document support.
* Prospective usability study and stronger model validation under appropriate ethical oversight.

---

## 19. Conclusion
Smart Medication Adherence Platform can become a substantial graduation project by combining a useful patient/caregiver workflow with evaluated AI components and responsible data handling. Its strongest contribution is the integration of medication routines, laboratory history, medicine matching, and transparent cost information in one system. Success depends on a realistic MVP, reliable data sources, measurable AI performance, secure consent-based sharing, and clear boundaries around medical advice.

---

## Appendix A: Example API Endpoints
*Illustrative endpoint design only; exact routes and payloads should be finalized during implementation.*

| Method / endpoint | Purpose |
| :--- | :--- |
| `POST /auth/register` | Create user account |
| `POST /auth/login` | Authenticate user |
| `GET /medications` | List medicines the current user is authorized to view |
| `POST /medications` | Create a patient medication after user review |
| `PATCH /medications/{id}` | Update an authorized medication record |
| `POST /medications/{id}/scan` | Submit a package image for candidate extraction |
| `GET /dose-events?date=YYYY-MM-DD` | List dose events for a day |
| `POST /dose-events/{id}/status` | Record user-reported dose status |
| `POST /caregiver-consents` | Grant scoped caregiver access |
| `DELETE /caregiver-consents/{id}` | Revoke caregiver access |
| `POST /lab-reports` | Upload a lab report |
| `POST /lab-reports/{id}/extract` | Start extraction processing |
| `PATCH /lab-results/{id}` | Review or correct an extracted result |
| `GET /lab-results?test=...` | Retrieve comparable results for charts |
| `GET /medicine-alternatives?medication_id=...` | Return verified candidate cost comparisons |

---

## Appendix B: Glossary

| Term | Meaning |
| :--- | :--- |
| Medication adherence | How closely a patient follows the agreed medication plan; this platform records user-reported events, not verified ingestion. |
| OCR | Optical Character Recognition: converting text in an image or scanned document into machine-readable text. |
| LLM | Large Language Model, used here only for carefully constrained explanations/summaries where appropriate. |
| Entity matching | Determining whether differently written names refer to the same catalogue item. |
| Active ingredient | The medicinal substance responsible for a medicine's intended pharmacological effect. |
| Reference range | A range reported by a laboratory for a particular test; it is not always identical to an individual's treatment target. |
| MVP | Minimum Viable Product: the smallest reliable version that demonstrates the core value. |
| Audit log | A record of important access and change events for accountability. |

---

## Appendix C: References and Data Notes
This document expands the supplied project proposal and adds implementation recommendations. It is not a claim that any component has already been built, clinically validated, or connected to a live Egyptian medicine-price database.

Before implementation, the team should identify and document current, legally usable sources for:
* Medicine identity, active ingredients, strength, dosage form, and product status.
* Medicine price and pack-size data, including date observed and source.
* Drug-interaction references and their coverage/update dates, if interaction alerts are implemented.
* Laboratory test names, units, and explanatory reference material.
* Applicable institutional ethics, privacy, and data-protection requirements for any real patient data.

Technical documentation should be selected and cited in the final academic report based on the exact tools used (for example, the chosen OCR engine, backend framework, database, and model/service). No external data source or clinical guideline is asserted here as already approved.