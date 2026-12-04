# Risks, Limitations & Clinical Safety Disclaimers: Smart Medication Adherence Platform

**Document Version:** 1.0.0  
**Risk Framework:** ISO 14971 Health Software Risk Assessment Adaptation

---

## 1. Risk Assessment Matrix

| Risk ID | Hazard / Risk Description | Likelihood | Impact | Severity | Mitigation Strategy | Residual Risk & Limitations |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **RSK-001** | **OCR Transposition / Digit Misread**<br/>(e.g., blurry lab scan misreads `8.2 mg/dL` as `6.2 mg/dL`) | High | High | **High** | Mandatory split-pane review UI; extracted values remain uncommitted candidates until human user explicitly verifies and confirms. Low confidence highlighted in amber. | User may fail to notice subtle misread digits during review if rushed. |
| **RSK-002** | **Reminder Non-Delivery / Delay**<br/>(e.g., phone in battery saver mode, tab closed, push permission blocked) | Medium | High | **High** | Multi-channel approach (in-app banner + Web Push + scheduled cron). Explicit UI warning that alerts are best-effort reminders, not medical life-support alarms. | Client OS battery optimization can still suppress or delay web push delivery. |
| **RSK-003** | **Incompatible Unit Trend Conflation**<br/>(e.g., comparing glucose in $\text{mg/dL}$ vs $\text{mmol/L}$ on same chart) | Medium | Medium | **Medium** | Trend engine groups historical data strictly by canonical unit; triggers visual mismatch warning banner if differing units detected. | Complex unit conversions (e.g. molar to mass concentration) are not automated to avoid calculation errors. |
| **RSK-004** | **Caregiver Privilege Escalation**<br/>(e.g., caregiver attempts to alter prescriptions or view unauthorized lab data) | Low | High | **High** | Firestore Security Rules enforce read-only access for caregivers scoped strictly by granted permissions (`VIEW_SCHEDULE`, `VIEW_DOSE_LOGS`, `VIEW_LAB_RESULTS`). All write operations require patient ownership (`request.auth.uid == userId`). | Caregiver with read access could take screenshots of viewed information. |
| **RSK-005** | **Cloud Quota Exceeded during Spike**<br/>(e.g., excessive Firestore reads during dashboard load) | Low | Medium | **Low** | Aggressive query scoping (limiting queries to 30 days of dose history); subcollection layout prevents global collection scans. | Free tier quota exhaustion if rapid burst of multi-megabyte PDF uploads occurs. |
| **RSK-006** | **Misinterpretation as Diagnostic Tool**<br/>(e.g., patient concludes out-of-range lab means they have a disease) | Medium | High | **High** | Persistent clinical disclaimers across all dashboard and trend views. Labels indicate "Reference Range" without diagnostic interpretation. | User may still jump to personal medical conclusions without consulting their physician. |

---

## 2. Inherent System Limitations

1. **Non-Diagnostic Nature:** The platform is strictly an adherence tracking and diagnostic document organizing tool. It is **not** an FDA-cleared Software as a Medical Device (SaMD), does not recommend clinical treatment modifications, and does not prescribe drugs.
2. **Offline Data Synchronization:** While today's dose schedule and pending logs are cached locally in the browser via Firestore offline persistence, initial account registration and PDF upload require active internet connectivity.
3. **No Automatic Drug-Drug Interaction Warnings:** The platform does not cross-reference active medications against contraindication databases in the MVP. Patients must rely on their licensed prescribing physician and pharmacist.
4. **Best-Effort Reminders:** The platform cannot guarantee that an audible alert will wake a sleeping user or punch through iOS/Android "Do Not Disturb" focus modes unless installed as a supported native notification profile.
