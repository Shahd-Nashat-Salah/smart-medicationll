"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/firebase/auth-context";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Modal } from "@/components/ui/modal";
import { Input } from "@/components/ui/input";
import { Alert } from "@/components/ui/alert";
import { EmptyState } from "@/components/ui/empty-state";
import { SkeletonList } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/toast";
import {
  Users,
  UserPlus,
  ShieldCheck,
  Trash2,
  Copy,
  Check,
  Eye,
  Clock,
  XCircle,
} from "lucide-react";
import { CaregiverInvitation, CaregiverRelationship, CaregiverScope } from "@/types";
import {
  getCaregiverRelationships,
  getCaregiverInvitations,
  createCaregiverInvitation,
  revokeCaregiverAccess,
  cancelCaregiverInvitation,
} from "@/features/caregivers/actions";
import { useCaregiverContext } from "@/lib/caregivers/caregiver-context";
import { useLanguage } from "@/lib/i18n/language-context";

export default function CaregiversPage() {
  const router = useRouter();
  const { profile } = useAuth();
  const { dependentPatients, setSelectedPatientId, refreshContext } = useCaregiverContext();
  const { t, isRTL } = useLanguage();
  const { showToast } = useToast();

  const [relationships, setRelationships] = useState<CaregiverRelationship[]>([]);
  const [invitations, setInvitations] = useState<CaregiverInvitation[]>([]);
  const [loading, setLoading] = useState(true);

  // Invite Modal State
  const [isInviteOpen, setIsInviteOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [selectedScopes, setSelectedScopes] = useState<CaregiverScope[]>([
    "VIEW_SCHEDULE",
    "VIEW_DOSE_LOGS",
  ]);
  const [generatedInvite, setGeneratedInvite] = useState<{ url: string; expiresAt: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Revoke Confirmation Modal State
  const [revokeTarget, setRevokeTarget] = useState<CaregiverRelationship | null>(null);
  const [isRevoking, setIsRevoking] = useState(false);

  const scopesConfig: { scope: CaregiverScope; label: string; desc: string }[] = [
    {
      scope: "VIEW_SCHEDULE",
      label: t("caregivers.scopeSchedule"),
      desc: isRTL
        ? "عرض الوصفات النشطة، الجرعات، ومواعيد التنبيه اليومية."
        : "Can view active prescriptions, strengths, and scheduled daily dose times.",
    },
    {
      scope: "VIEW_DOSE_LOGS",
      label: t("caregivers.scopeDoses"),
      desc: isRTL
        ? "الاطلاع على سجل أخذ الجرعات أو تخطيها دون تعديل."
        : "Can see whether scheduled doses were taken, skipped, or missed.",
    },
    {
      scope: "VIEW_LAB_RESULTS",
      label: t("caregivers.scopeLabs"),
      desc: isRTL
        ? "مراجعة النتائج المخبرية المعتمدة والمنحنيات الزمنية."
        : "Can review confirmed biomarker readings and longitudinal trend graphs.",
    },
  ];

  const humanizeScope = (scope: CaregiverScope) => {
    switch (scope) {
      case "VIEW_SCHEDULE":
        return t("caregivers.scopeSchedule");
      case "VIEW_DOSE_LOGS":
        return t("caregivers.scopeDoses");
      case "VIEW_LAB_RESULTS":
        return t("caregivers.scopeLabs");
      default:
        return scope;
    }
  };

  const loadCaregivers = useCallback(async (uid: string) => {
    setLoading(true);
    try {
      const [rels, invs] = await Promise.all([
        getCaregiverRelationships(uid),
        getCaregiverInvitations(uid),
      ]);
      setRelationships(rels);
      setInvitations(invs);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (profile?.uid) {
      loadCaregivers(profile.uid);
    }
  }, [profile?.uid, loadCaregivers]);

  const handleToggleScope = (scope: CaregiverScope) => {
    if (selectedScopes.includes(scope)) {
      if (selectedScopes.length <= 1) return;
      setSelectedScopes(selectedScopes.filter((s) => s !== scope));
    } else {
      setSelectedScopes([...selectedScopes, scope]);
    }
  };

  const handleCreateInvitation = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!profile?.uid || !email.trim()) return;

    setActionLoading(true);
    try {
      const result = await createCaregiverInvitation(
        profile.uid,
        profile.displayName || "Patient",
        {
          caregiverEmail: email.trim(),
          permissions: selectedScopes,
        }
      );
      setGeneratedInvite({ url: result.inviteUrl, expiresAt: result.expiresAt });
      await loadCaregivers(profile.uid);
      showToast({
        message: isRTL ? "تم إنشاء رابط الدعوة بنجاح." : "Secure invitation link created.",
        variant: "success",
      });
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : isRTL
          ? "فشل إنشاء رابط الدعوة."
          : "Failed to generate invitation.";
      setError(msg);
    } finally {
      setActionLoading(false);
    }
  };

  const handleCopyLink = () => {
    if (!generatedInvite) return;
    navigator.clipboard.writeText(generatedInvite.url);
    setCopied(true);
    showToast({ message: t("caregivers.linkCopied"), variant: "info" });
    setTimeout(() => setCopied(false), 2000);
  };

  const handleConfirmRevoke = async () => {
    if (!profile?.uid || !revokeTarget) return;
    setIsRevoking(true);
    try {
      await revokeCaregiverAccess(revokeTarget.id, profile.uid);
      await loadCaregivers(profile.uid);
      await refreshContext();
      showToast({
        message: isRTL
          ? `تم إلغاء صلاحية ${revokeTarget.caregiverEmail}.`
          : `Revoked caregiver access for ${revokeTarget.caregiverEmail}.`,
        variant: "success",
      });
      setRevokeTarget(null);
    } finally {
      setIsRevoking(false);
    }
  };

  const handleCancelInvite = async (inv: CaregiverInvitation) => {
    if (!profile?.uid) return;
    try {
      await cancelCaregiverInvitation(inv.id, profile.uid);
      await loadCaregivers(profile.uid);
      showToast({
        message: isRTL
          ? `تم سحب الدعوة المرسلة إلى ${inv.caregiverEmail}.`
          : `Cancelled invitation to ${inv.caregiverEmail}.`,
        variant: "info",
      });
    } catch {
      showToast({
        message: isRTL ? "تعذر سحب الدعوة حالياً." : "Unable to cancel invitation right now.",
        variant: "danger",
      });
    }
  };

  const activeRels = relationships.filter(
    (r) => r.status === "ACTIVE" && r.patientUserId === profile?.uid
  );

  return (
    <DashboardLayout>
      <div className="space-y-6 max-w-6xl mx-auto w-full min-w-0">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2 border-b border-hairline">
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl font-semibold text-label-primary tracking-tight break-words">
              {t("caregivers.title")}
            </h1>
            <p className="text-xs sm:text-sm text-label-secondary mt-0.5 leading-relaxed">
              {t("caregivers.subtitle")}
            </p>
          </div>

          <Button
            variant="primary"
            size="md"
            onClick={() => {
              setError(null);
              setGeneratedInvite(null);
              setEmail("");
              setIsInviteOpen(true);
            }}
            className="gap-2 w-full sm:w-auto"
          >
            <UserPlus className="w-5 h-5 flex-shrink-0" aria-hidden="true" />
            <span>{t("caregivers.inviteButton")}</span>
          </Button>
        </div>

        {/* Least-Privilege Security Guarantee */}
        <div className="p-4 rounded-lg bg-accent-tint border border-accent-primary/25 text-xs text-label-primary flex items-start gap-3">
          <ShieldCheck
            className="w-5 h-5 text-accent-primary flex-shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <div className="leading-relaxed">
            <span className="font-bold block mb-0.5 text-label-primary">
              {isRTL ? "ضمان الأمان والحد الأدنى من الصلاحيات" : "Least-Privilege Security Guarantee"}
            </span>
            <span className="text-label-secondary">
              {isRTL
                ? "مقدمو الرعاية الممنوحون صلاحية الوصول يمتلكون أذونات للقراءة فقط وفقاً للصناديق التي تحددها. لا يمكنهم تعديل الوصفات أو حذف السجلات، ويمكنك إلغاء صلاحيتهم فوراً في أي وقت."
                : "Caregivers granted access have strictly read-only permissions according to the checkboxes you authorize. Caregivers can never modify your prescriptions, add doses, or delete records, and you can revoke their access instantly at any time."}
            </span>
          </div>
        </div>

        {/* Patients Monitoring Section (When User is a Caregiver) */}
        {dependentPatients.length > 0 && (
          <Card className="p-0 overflow-hidden border-accent-primary/30">
            <CardHeader className="border-b border-hairline p-4 sm:p-5 bg-accent-tint">
              <CardTitle as="h2" className="text-base font-bold flex items-center gap-2">
                <Eye className="w-4 h-4 text-accent-primary flex-shrink-0" aria-hidden="true" />
                <span>
                  {isRTL ? "المرضى الذين تتابعهم بصفتك مقدم رعاية" : "Dependent Patients You Monitor"}
                </span>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0 divide-y divide-hairline">
              {dependentPatients.map((dep) => (
                <div
                  key={dep.id}
                  className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0 space-y-1.5">
                    <p className="font-bold text-label-primary text-sm sm:text-base">
                      {dep.patientName}
                    </p>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {dep.permissions.map((p) => (
                        <Badge key={p} variant="info" className="text-[11px]">
                          {humanizeScope(p)}
                        </Badge>
                      ))}
                    </div>
                  </div>
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => {
                      setSelectedPatientId(dep.patientUserId);
                      router.push("/dashboard");
                    }}
                    className="gap-1.5 w-full sm:w-auto"
                  >
                    <Eye className="w-4 h-4" aria-hidden="true" />
                    <span>{isRTL ? "فتح لوحة متابعة المريض" : "Open Patient View"}</span>
                  </Button>
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        {/* Active Caregivers List */}
        <Card className="p-0 overflow-hidden">
          <CardHeader className="border-b border-hairline p-4 sm:p-5">
            <CardTitle as="h2" className="text-base font-bold flex items-center gap-2">
              <Users className="w-4 h-4 text-accent-primary flex-shrink-0" aria-hidden="true" />
              <span>{t("caregivers.activeCaregivers")}</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {loading ? (
              <div className="p-4 sm:p-5">
                <SkeletonList count={2} />
              </div>
            ) : activeRels.length === 0 ? (
              <EmptyState
                as="h3"
                icon={Users}
                title={t("caregivers.noCaregivers")}
                description={
                  isRTL
                    ? "لم تقم بمنح صلاحية الاطلاع لأي فرد من العائلة أو مقدم رعاية بعد."
                    : "You haven't granted read-only access to any family member or caregiver yet."
                }
                action={
                  <Button
                    variant="primary"
                    size="md"
                    onClick={() => {
                      setError(null);
                      setGeneratedInvite(null);
                      setEmail("");
                      setIsInviteOpen(true);
                    }}
                    className=""
                  >
                    {t("caregivers.inviteButton")}
                  </Button>
                }
              />
            ) : (
              <div className="divide-y divide-hairline">
                {activeRels.map((rel) => (
                  <div
                    key={rel.id}
                    className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-surface-elevated/60 transition-colors"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-label-primary text-sm sm:text-base break-all">
                          {rel.caregiverEmail}
                        </span>
                        <Badge variant="success" className="flex-shrink-0">
                          {isRTL ? "نشط" : "Active"}
                        </Badge>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 mt-2">
                        <span className="text-xs text-label-secondary font-semibold">
                          {t("caregivers.permissionsLabel")}:
                        </span>
                        {rel.permissions.map((p) => (
                          <Badge key={p} variant="default" className="text-[11px]">
                            {humanizeScope(p)}
                          </Badge>
                        ))}
                      </div>
                      <p className="text-[11px] text-label-tertiary mt-1.5 tabular-numbers">
                        {isRTL ? "مُنح الوصول في: " : "Access granted: "}
                        <bdi dir="ltr">{new Date(rel.createdAt).toLocaleDateString()}</bdi>
                      </p>
                    </div>

                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setRevokeTarget(rel)}
                      className="text-xs text-clinical-danger-text hover:bg-clinical-danger-subtle border-control gap-1.5 self-stretch sm:self-center"
                    >
                      <Trash2 className="w-3.5 h-3.5 flex-shrink-0" aria-hidden="true" />
                      <span>{t("caregivers.revokeButton")}</span>
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Pending & Expired Invitations */}
        {!loading && invitations.length > 0 && (
          <Card className="p-0 overflow-hidden">
            <CardHeader className="border-b border-hairline p-4 sm:p-5">
              <CardTitle as="h2" className="text-base font-bold flex items-center gap-2">
                <Clock className="w-4 h-4 text-accent-primary flex-shrink-0" aria-hidden="true" />
                <span>{t("caregivers.pendingInvitations")}</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0 divide-y divide-hairline">
              {invitations.map((inv) => {
                const isExpired = Date.parse(inv.expiresAt) < Date.now();
                return (
                  <div
                    key={inv.id}
                    className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-label-primary text-sm break-all">
                          {inv.caregiverEmail}
                        </span>
                        <Badge variant={isExpired ? "danger" : "warning"}>
                          {isExpired
                            ? isRTL
                              ? "منتهية الصلاحية"
                              : "Expired"
                            : isRTL
                            ? "قيد الانتظار"
                            : "Pending Acceptance"}
                        </Badge>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {inv.permissions.map((p) => (
                          <Badge key={p} variant="default" className="text-[11px]">
                            {humanizeScope(p)}
                          </Badge>
                        ))}
                      </div>
                      <p className="text-[11px] text-label-tertiary tabular-numbers">
                        {isRTL ? "تنتهي الصلاحية: " : "Expires: "}
                        <bdi dir="ltr">{new Date(inv.expiresAt).toLocaleString()}</bdi>
                      </p>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleCancelInvite(inv)}
                      className="text-xs text-label-secondary hover:text-clinical-danger-text hover:bg-clinical-danger-subtle gap-1.5 self-stretch sm:self-center"
                    >
                      <XCircle className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
                      <span>{t("common.cancel")}</span>
                    </Button>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        )}
      </div>

      {/* Invite Modal */}
      <Modal
        isOpen={isInviteOpen}
        onClose={() => setIsInviteOpen(false)}
        title={t("caregivers.inviteModalTitle")}
        description={
          isRTL
            ? "إنشاء رابط دعوة مشفر وصالح لمدة 72 ساعة لمنح مرافقك صلاحية الوصول."
            : "Generate a secure, time-limited cryptographic invitation link valid for 72 hours."
        }
      >
        {generatedInvite ? (
          <div className="space-y-4">
            <div className="p-4 rounded-lg bg-clinical-success-subtle border border-clinical-success-border text-center space-y-2">
              <span className="text-xs font-bold uppercase tracking-wider text-clinical-success-text block">
                {isRTL ? "تم إنشاء رابط الدعوة بنجاح" : "Invitation Link Created"}
              </span>
              <p className="text-xs text-label-secondary leading-relaxed">
                {isRTL
                  ? "أرسل هذا الرابط الآمن لمرافقك. تنتهي صلاحية الرابط خلال 72 ساعة."
                  : "Send this secure link to your caregiver. It will expire in 72 hours."}
              </p>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-2">
                <div className="flex-1 min-w-0">
                  <Input
                    srOnlyLabel={isRTL ? "رابط الدعوة الآمن" : "Secure invitation URL"}
                    readOnly
                    value={generatedInvite.url}
                    className="font-mono text-xs"
                  />
                </div>
                <Button
                  size="sm"
                  variant="primary"
                  onClick={handleCopyLink}
                  className="gap-1.5 flex-shrink-0"
                >
                  {copied ? (
                    <Check className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <Copy className="w-4 h-4" aria-hidden="true" />
                  )}
                  <span>{copied ? (isRTL ? "تم النسخ" : "Copied") : t("caregivers.copyLink")}</span>
                </Button>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setIsInviteOpen(false);
                  if (profile?.uid) loadCaregivers(profile.uid);
                }}
                className="w-full sm:w-auto"
              >
                {t("common.close")}
              </Button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleCreateInvitation} className="space-y-4">
            {error && <Alert variant="danger">{error}</Alert>}

            <Input
              label={t("caregivers.emailLabel")}
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="caregiver@example.com"
              required
            />

            <fieldset className="space-y-2.5 pt-1">
              <legend className="block text-xs sm:text-sm font-semibold text-label-secondary mb-1">
                {t("caregivers.permissionsLabel")}
              </legend>
              <div className="space-y-2">
                {scopesConfig.map(({ scope, label, desc }) => (
                  <label
                    key={scope}
                    className="flex items-start gap-3 p-3 rounded-lg border border-control hover:bg-surface-elevated cursor-pointer transition-colors"
                  >
                    <input
                      type="checkbox"
                      checked={selectedScopes.includes(scope)}
                      onChange={() => handleToggleScope(scope)}
                      className="rounded border-control text-accent-primary focus:ring-accent-primary w-4 h-4 mt-0.5 flex-shrink-0 accent-accent-primary"
                    />
                    <div className="min-w-0">
                      <span className="font-semibold text-xs sm:text-sm text-label-primary block">
                        {label}
                      </span>
                      <span className="text-xs text-label-secondary block mt-0.5 leading-relaxed">
                        {desc}
                      </span>
                    </div>
                  </label>
                ))}
              </div>
            </fieldset>

            <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center sm:justify-end gap-3 pt-3 border-t border-hairline">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setIsInviteOpen(false)}
                className="w-full sm:w-auto"
              >
                {t("common.cancel")}
              </Button>
              <Button
                type="submit"
                variant="primary"
                size="sm"
                isLoading={actionLoading}
                className="w-full sm:w-auto"
              >
                {t("caregivers.generateInviteBtn")}
              </Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Revoke Access Confirmation Modal */}
      <Modal
        isOpen={!!revokeTarget}
        onClose={() => !isRevoking && setRevokeTarget(null)}
        size="sm"
        title={isRTL ? "تأكيد إلغاء الصلاحية" : "Revoke Caregiver Access?"}
        description={
          revokeTarget
            ? isRTL
              ? `سيفقد ${revokeTarget.caregiverEmail} إمكانية الوصول الفوري لقراءة جدولك ونتائجك.`
              : `${revokeTarget.caregiverEmail} will immediately lose read-only access to your profile.`
            : undefined
        }
      >
        <div className="flex flex-col-reverse sm:flex-row justify-end gap-2.5 pt-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setRevokeTarget(null)}
            disabled={isRevoking}
            className=""
          >
            {t("common.cancel")}
          </Button>
          <Button
            variant="danger"
            size="sm"
            isLoading={isRevoking}
            onClick={handleConfirmRevoke}
            className=""
          >
            {t("caregivers.revokeButton")}
          </Button>
        </div>
      </Modal>
    </DashboardLayout>
  );
}
