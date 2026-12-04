# Notifications & Scheduling Architecture: Smart Medication Adherence Platform

**Document Version:** 1.0.0  
**Channel Strategy:** Layered Multi-Tier Delivery (In-App Reactive + Browser Web Push + Scheduled Heartbeat)  
**Reliability Stance:** Best-Effort Delivery with Transparent Status Tracking

---

## 1. Notification Delivery Channels Evaluation

| Delivery Mechanism | MVP Suitability | Reliability & Guarantees | Strengths | Technical Limitations |
| :--- | :--- | :--- | :--- | :--- |
| **In-App Alerts & Banners** | **Primary (MVP)** | High when active session | Instant, zero-cost, requires no browser permission prompts. | Inactive if browser tab is closed. |
| **Browser Web Push (VAPID / SW)** | **Secondary (MVP)** | Moderate (Network / OS Dependent) | Works even when browser tab is closed (in background on desktop/Android). | Requires explicit user permission; iOS Safari requires PWA installation. |
| **Scheduled Server Cron (Cloud Run / Vercel)** | **Worker (MVP)** | High (Server-Side) | Runs independently of client state to evaluate scheduled dose windows. | Cloud scheduler frequency (e.g. 5-min intervals) introduces up to 5m jitter. |
| **Transactional SMS / WhatsApp (Twilio)** | *Future Phase* | Very High | Direct to phone number without data plan requirement. | High recurring per-message cost, regulatory carrier registration (A2P 10DLC). |

---

## 2. Multi-Channel Notification Flow

```mermaid
flowchart TD
    A[Schedule Evaluator: Cron / Timer] --> B[Calculate Current Slot in User Timezone]
    B --> C{Check Idempotency: Has notification been dispatched for this slot?}
    C -->|Yes: Already Sent| D[Suppress Duplicate & Exit]
    C -->|No: New Slot| E[Generate Idempotency Key: notif_uid_medId_date_time]
    
    E --> F[Record Dispatch in notificationLogs]
    F --> G{Is User Active in Web App?}
    G -->|Yes| H[Emit In-App Reactive Banner & Audio Alert]
    G -->|No / Background| I{Has Web Push Permission?}
    I -->|Yes| J[Dispatch VAPID Web Push Payload via Service Worker]
    I -->|No| K[Log 'SKIPPED_NO_PERMISSION' in delivery audit]
```

---

## 3. Time Zone & Daylight-Saving Precision

A frequent failure mode in medication tracking systems is schedule drift during daylight saving time (DST) shifts or travel:
1. **Timezone Storage:** The patient's chosen timezone is stored as an authoritative IANA timezone identifier (e.g., `"America/New_York"`, `"Europe/London"`), never an ambiguous fixed offset (such as `UTC-5`).
2. **Dose Slot Anchoring:** A daily dose scheduled for `08:00` is grounded in wall-clock local time. At evaluation time:
   $$\text{CurrentLocalTime}(uid) = \text{toLocalTime}(\text{nowUTC}(), \text{user.timeZone})$$
3. When DST transitions occur (clocks "fall back" or "spring forward"), the schedule evaluates against the local 24-hour wall-clock, ensuring the patient continues taking their morning medication at `08:00` local time without manual adjustment.

---

## 4. Duplicate Prevention & Idempotency Key Design

To eliminate double-alerting:
* Every reminder dispatch computes a deterministic key:
  $$\text{IdempotencyKey} = \text{hash}(\text{userId} + \text{"\_"} + \text{medicationId} + \text{"\_"} + \text{scheduledDate} + \text{"\_"} + \text{doseTime})$$
* An entry is reserved in the `notificationLogs` collection prior to dispatch. If an entry with that idempotency key exists, subsequent invocations within the same window are suppressed.

---

## 5. Offline Capabilities & Client Resilience

1. **Service Worker Caching:** The Next.js PWA Service Worker caches the patient's daily schedule in IndexedDB.
2. **Client-Side Alarms (Web Notification API):** When the application is open, a localized timer (`setTimeout` aligned to next dose timestamp) triggers localized notifications even if internet connectivity drops temporarily.
3. **Transparent Delivery Disclaimer:** The UI explicitly states:
   > *"Medication reminders are designed to assist you, but technical factors such as device power-saving modes, network dropouts, or muted notifications can delay alerts. Always maintain your own independent routine."*
