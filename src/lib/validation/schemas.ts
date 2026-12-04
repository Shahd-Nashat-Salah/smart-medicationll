/**
 * Shared Zod Runtime Validation Schemas
 * Smart Medication Adherence Platform
 */

import { z } from "zod";

// --- Medication Schemas ---

export const MedicationFormEnum = z.enum([
  'TABLET',
  'CAPSULE',
  'LIQUID',
  'INJECTION',
  'INHALER',
  'DROPS',
  'PATCH',
  'OTHER'
]);

export const MedicationSourceEnum = z.enum([
  'MANUAL',
  'BARCODE',
  'OCR',
  'CATALOG'
]);

export const CreateMedicationSchema = z.object({
  name: z.string().trim().min(1, "Medication name is required").max(100),
  activeIngredient: z.string().trim().max(150).optional(),
  catalogId: z.string().trim().max(100).optional(),
  releaseType: z.string().trim().max(50).optional(),
  form: MedicationFormEnum,
  strength: z.string().trim().min(1, "Strength is required").max(50),
  instructions: z.string().trim().max(500).optional(),
  prescribedBy: z.string().trim().max(100).optional(),
  rxNumber: z.string().trim().max(50).optional(),
  colorTag: z.string().regex(/^#[0-9A-Fa-f]{6}$/, "Must be valid hex color").default("#0f766e"),
  sourceOfEntry: MedicationSourceEnum.optional().default('MANUAL'),
  packageImageUrl: z.string().trim().max(500).optional(),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Must be YYYY-MM-DD date"),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().nullable(),
  schedule: z.object({
    frequencyType: z.enum(['DAILY', 'SPECIFIC_DAYS', 'INTERVAL_DAYS', 'AS_NEEDED']),
    daysOfWeek: z.array(z.number().int().min(0).max(6)).optional(),
    intervalDays: z.number().int().positive().optional(),
    doseTimes: z.array(z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Time must be HH:MM")).min(1, "At least one dose time required"),
    dosageQuantity: z.string().default("1 dose")
  }).optional()
});

export type CreateMedicationInput = z.infer<typeof CreateMedicationSchema>;

export const UpdateMedicationSchema = CreateMedicationSchema.partial().extend({
  id: z.string().min(1, "Medication ID is required"),
  status: z.enum(['ACTIVE', 'PAUSED', 'ARCHIVED', 'DISCONTINUED']).optional()
});

export type UpdateMedicationInput = z.infer<typeof UpdateMedicationSchema>;

// --- Schedule Schemas ---

export const CreateScheduleSchema = z.object({
  medicationId: z.string().min(1, "Medication ID required"),
  frequencyType: z.enum(['DAILY', 'SPECIFIC_DAYS', 'INTERVAL_DAYS', 'AS_NEEDED']),
  daysOfWeek: z.array(z.number().int().min(0).max(6)).optional(),
  intervalDays: z.number().int().positive().optional(),
  doseTimes: z.array(z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/)).min(1),
  dosageQuantity: z.string().min(1, "Dose quantity required"),
  timeZone: z.string().default("UTC")
});

export type CreateScheduleInput = z.infer<typeof CreateScheduleSchema>;

// --- Dose Adherence Schemas ---

export const LogDoseSchema = z.object({
  medicationId: z.string().min(1),
  scheduleId: z.string().min(1),
  medicationName: z.string().min(1),
  scheduledTime: z.string(), // ISO string or HH:MM
  scheduledDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  status: z.enum(['TAKEN', 'SKIPPED', 'MISSED', 'UNCONFIRMED']),
  actualTakenAt: z.string().optional(),
  skipReason: z.enum(['SIDE_EFFECTS', 'FASTING', 'OUT_OF_MEDICATION', 'FORGOT', 'DOCTOR_ADVISED', 'OTHER']).optional(),
  notes: z.string().max(500).optional()
});

export type LogDoseInput = z.infer<typeof LogDoseSchema>;

// --- Laboratory Schemas ---

export const ConfirmLabBiomarkerSchema = z.object({
  candidateId: z.string().optional(),
  testName: z.string().min(1, "Biomarker name required").max(100),
  testCode: z.string().optional(),
  numericValue: z.number({ invalid_type_error: "Must be a valid numeric value" }),
  unit: z.string().min(1, "Unit is required").max(30),
  referenceLow: z.number().nullable().optional(),
  referenceHigh: z.number().nullable().optional(),
  isOutOfRange: z.boolean().default(false),
  confidence: z.number().min(0).max(1).nullable().optional(),
});

export const ConfirmLabResultsSchema = z.object({
  reportId: z.string().min(1),
  collectionDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD"),
  labFacility: z.string().max(100).optional(),
  results: z.array(ConfirmLabBiomarkerSchema).min(1, "At least one biomarker must be confirmed")
});

export type ConfirmLabResultsInput = z.infer<typeof ConfirmLabResultsSchema>;

// --- Caregiver Schemas ---

export const CreateCaregiverInvitationSchema = z.object({
  caregiverEmail: z.string().email("Must be a valid email address"),
  permissions: z.array(z.enum(['VIEW_SCHEDULE', 'VIEW_DOSE_LOGS', 'VIEW_LAB_RESULTS'])).min(1, "Must select at least one permission scope")
});

export type CreateCaregiverInvitationInput = z.infer<typeof CreateCaregiverInvitationSchema>;

// --- Profile & Settings Schemas ---

export const UpdateProfileSchema = z.object({
  displayName: z.string().trim().min(1, "Display name is required").max(100),
  timeZone: z.string().trim().min(1).max(80),
  emergencyContact: z.string().trim().max(120).optional().default(""),
  emergencyPhone: z.string().trim().max(40).optional().default("")
});

export type UpdateProfileInput = z.infer<typeof UpdateProfileSchema>;

export const NotificationPreferencesSchema = z.object({
  enableInApp: z.boolean().default(true),
  enableWebPush: z.boolean().default(false),
  pushSubscription: z.record(z.unknown()).nullable().optional(),
  reminderLeadMinutes: z.number().int().min(0).max(120).default(15),
  missedDoseEscalationMinutes: z.number().int().min(10).max(240).default(60),
  notifyCaregiverOnMissed: z.boolean().default(true),
  quietHoursStart: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).nullable().optional(),
  quietHoursEnd: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).nullable().optional(),
  privacyMaskContent: z.boolean().default(false)
});

export type NotificationPreferencesInput = z.infer<typeof NotificationPreferencesSchema>;

export const ReportAssistantQuerySchema = z.object({
  question: z.string().trim().min(2).max(600).optional(),
  lang: z.enum(['en', 'ar']).default('en')
});

export const HealthChatQuerySchema = z.object({
  message: z.string().trim().min(1, 'Message cannot be empty.').max(1000),
  lang: z.enum(['en', 'ar']).default('en'),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().max(2000),
      })
    )
    .max(12)
    .default([]),
});
