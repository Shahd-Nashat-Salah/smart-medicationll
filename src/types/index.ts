/**
 * Core Data Models & Type Definitions
 * Smart Medication Adherence Platform
 */

export type AccountStatus = 'ACTIVE' | 'SUSPENDED' | 'DELETED';

export type UserRole = 'PATIENT' | 'CAREGIVER' | 'ADMIN';

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  timeZone: string;
  emergencyContact?: string;
  emergencyPhone?: string;
  createdAt: string;
  updatedAt: string;
  accountStatus: AccountStatus;
  role?: UserRole;
}

export type MedicationForm =
  | 'TABLET'
  | 'CAPSULE'
  | 'LIQUID'
  | 'INJECTION'
  | 'INHALER'
  | 'DROPS'
  | 'PATCH'
  | 'OTHER';

export type MedicationStatus = 'ACTIVE' | 'ARCHIVED' | 'DISCONTINUED' | 'PAUSED';

export type MedicationEntrySource = 'MANUAL' | 'BARCODE' | 'OCR' | 'CATALOG';

export interface Medication {
  id: string;
  userId: string;
  name: string;
  activeIngredient?: string;
  catalogId?: string;
  form: MedicationForm;
  strength: string;
  releaseType?: string;
  instructions?: string;
  prescribedBy?: string;
  rxNumber?: string;
  sourceOfEntry?: MedicationEntrySource;
  packageImageUrl?: string;
  colorTag: string;
  status: MedicationStatus;
  startDate: string; // YYYY-MM-DD
  endDate?: string | null;
  createdAt: string;
  updatedAt: string;
}

export type FrequencyType = 'DAILY' | 'SPECIFIC_DAYS' | 'INTERVAL_DAYS' | 'AS_NEEDED';

export interface MedicationSchedule {
  id: string;
  userId: string;
  medicationId: string;
  medicationName?: string;
  frequencyType: FrequencyType;
  daysOfWeek?: number[]; // 0=Sun, 1=Mon, ..., 6=Sat
  intervalDays?: number; // e.g. every 2 days
  doseTimes: string[]; // ["08:00", "20:00"] (24h format)
  dosageQuantity: string;
  timeZone: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export type DoseStatus = 'TAKEN' | 'SKIPPED' | 'MISSED' | 'UNCONFIRMED';

export type SkipReason =
  | 'SIDE_EFFECTS'
  | 'FASTING'
  | 'OUT_OF_MEDICATION'
  | 'FORGOT'
  | 'DOCTOR_ADVISED'
  | 'OTHER';

export interface DoseLog {
  id: string;
  userId: string;
  medicationId: string;
  scheduleId: string;
  medicationName: string;
  scheduledTime: string; // HH:MM or ISO 8601 UTC string
  scheduledDate: string; // YYYY-MM-DD in user's timezone
  status: DoseStatus;
  loggedAt: string;
  actualTakenAt?: string;
  skipReason?: SkipReason;
  notes?: string;
  isUserReported?: boolean;
}

export interface DoseEvent {
  id: string; // Deterministic: dose_{userId}_{medId}_{date}_{time}
  userId: string;
  medicationId: string;
  scheduleId: string;
  medicationName: string;
  strength: string;
  dosageQuantity: string;
  scheduledDate: string; // YYYY-MM-DD
  scheduledTime: string; // HH:MM
  scheduledAtUtc: string; // ISO 8601
  status: 'PENDING' | DoseStatus;
  reminderSent: boolean;
  escalatedToCaregiver: boolean;
  updatedAt: string;
}

export type LabReportStatus = 'UPLOADED' | 'PROCESSING' | 'EXTRACTED' | 'VERIFIED' | 'FAILED';

export interface BiomarkerCandidate {
  candidateId: string;
  rawText: string;
  canonicalName: string;
  testCode?: string;
  numericValue: number;
  unit: string;
  referenceLow?: number | null;
  referenceHigh?: number | null;
  isOutOfRange: boolean;
  confidence: number;
  ambiguities: string[];
}

export interface LabReport {
  id: string;
  userId: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
  storagePath: string;
  fileUrl?: string;
  rawText?: string;
  status: LabReportStatus;
  labFacility?: string;
  collectionDate?: string;
  extractionEngine?: 'PYTHON_SERVICE' | 'NATIVE_FALLBACK' | 'CLIENT_OCR';
  rawExtraction?: {
    candidates: BiomarkerCandidate[];
    overallConfidence: number;
  };
  errorMessage?: string;
  uploadedAt: string;
  verifiedAt?: string;
}

export interface LabResult {
  id: string;
  userId: string;
  reportId: string;
  reportFileName?: string;
  testName: string;
  testCode?: string;
  numericValue: number;
  unit: string;
  referenceLow?: number | null;
  referenceHigh?: number | null;
  isOutOfRange: boolean;
  collectionDate: string; // YYYY-MM-DD
  confidence?: number;
  verifiedAt: string;
}

export interface NotificationPreferences {
  enableInApp: boolean;
  enableWebPush: boolean;
  pushSubscription?: Record<string, unknown> | null;
  reminderLeadMinutes: number;
  missedDoseEscalationMinutes: number;
  notifyCaregiverOnMissed: boolean;
  quietHoursStart?: string | null; // "22:00"
  quietHoursEnd?: string | null;   // "07:00"
  privacyMaskContent?: boolean;
  updatedAt?: string;
}

export interface UserNotification {
  id: string;
  recipientUserId: string;
  patientUserId: string;
  patientName?: string;
  type: 'DOSE_REMINDER' | 'MISSED_DOSE_ALERT' | 'CAREGIVER_INVITE' | 'SAFETY_ALERT';
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
  actionUrl?: string;
}

export type CaregiverScope = 'VIEW_SCHEDULE' | 'VIEW_DOSE_LOGS' | 'VIEW_LAB_RESULTS';

export interface CaregiverInvitation {
  id: string;
  patientUserId: string;
  patientName: string;
  caregiverEmail: string;
  tokenHash: string;
  permissions: CaregiverScope[];
  status: 'PENDING' | 'ACCEPTED' | 'REVOKED' | 'EXPIRED';
  expiresAt: string;
  createdAt: string;
  acceptedAt?: string;
  acceptedByUid?: string;
}

export interface CaregiverRelationship {
  id: string;
  invitationId?: string;
  patientUserId: string;
  caregiverUserId: string;
  caregiverEmail: string;
  patientName: string;
  permissions: CaregiverScope[];
  status: 'ACTIVE' | 'REVOKED';
  createdAt: string;
  updatedAt: string;
}

export interface ScheduledDoseSlot {
  slotId: string;
  medicationId: string;
  scheduleId: string;
  medicationName: string;
  form: MedicationForm;
  strength: string;
  colorTag: string;
  dosageQuantity: string;
  instructions?: string;
  scheduledTime: string; // 24h string e.g. "08:00"
  scheduledDateTime: string; // ISO 8601
  status?: DoseStatus;
  doseLogId?: string;
  actualTakenAt?: string;
}

// --- Pharmaceutical Catalog, Cost & Safety Entities ---

export interface MedicationCatalogItem {
  catalogId: string;
  brandName: string;
  arabicBrandName?: string;
  genericName: string;
  activeIngredient: string;
  arabicActiveIngredient?: string;
  strength: string;
  form: MedicationForm;
  releaseType?: 'IMMEDIATE' | 'EXTENDED' | 'DELAYED';
  barcodes?: string[];
  therapeuticClass: string;
  source: string;
  updatedAt: string;
}

export interface MedicinePrice {
  priceId: string;
  catalogId: string;
  brandName: string;
  arabicBrandName?: string;
  activeIngredient: string;
  strength: string;
  form: MedicationForm;
  releaseType?: 'IMMEDIATE' | 'EXTENDED' | 'DELAYED';
  packSize: number; // e.g., 30 tablets
  packUnit: string;
  priceAmount: number;
  currency: 'EGP' | 'USD';
  pricePerUnit: number;
  source: string;
  observedAt: string; // YYYY-MM-DD
}

export interface InteractionReference {
  interactionId: string;
  ingredientA: string;
  ingredientB: string;
  severity: 'HIGH' | 'MODERATE' | 'LOW';
  mechanism: string;
  clinicalSummary: string;
  arabicSummary?: string;
  recommendation: string;
  source: string;
  versionDate: string;
}

export interface SafetyWarning {
  id: string;
  type: 'DUPLICATE_INGREDIENT' | 'DRUG_INTERACTION';
  severity: 'HIGH' | 'MODERATE' | 'LOW';
  title: string;
  description: string;
  conflictingMedicationIds: string[];
  conflictingMedicationNames: string[];
  activeIngredient?: string;
  source?: string;
  recommendation: string;
}

export type AuditActionType =
  | 'MEDICATION_CREATED'
  | 'MEDICATION_UPDATED'
  | 'MEDICATION_STATUS_CHANGED'
  | 'DOSE_LOGGED'
  | 'DOSE_LOG_REVERTED'
  | 'CAREGIVER_INVITED'
  | 'CAREGIVER_ACCEPTED'
  | 'CAREGIVER_DECLINED'
  | 'CAREGIVER_REVOKED'
  | 'LAB_REPORT_UPLOADED'
  | 'LAB_RESULTS_VERIFIED'
  | 'PROFILE_UPDATED'
  | 'NOTIFICATION_PREFS_UPDATED'
  | 'DATA_EXPORTED'
  | 'ACCOUNT_DELETED';

export interface AuditLogEntry {
  id: string;
  actorUserId: string;
  targetPatientId: string;
  action: AuditActionType;
  recordType: 'MEDICATION' | 'DOSE_LOG' | 'CAREGIVER' | 'LAB_REPORT' | 'LAB_RESULT' | 'USER_PRIVACY' | 'SETTINGS';
  recordId?: string;
  summary: string;
  metadata?: Record<string, unknown>;
  timestamp: string;
}
