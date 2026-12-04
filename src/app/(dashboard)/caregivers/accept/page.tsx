"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/lib/firebase/auth-context";
import { useCaregiverContext } from "@/lib/caregivers/caregiver-context";
import { useLanguage } from "@/lib/i18n/language-context";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { SkeletonCard } from "@/components/ui/skeleton";
import {
  ShieldCheck,
  UserCheck,
  ArrowRight,
  AlertTriangle,
  LogIn,
} from "lucide-react";
import {
  acceptCaregiverInvitation,
  verifyCaregiverInvitation,
} from "@/features/caregivers/actions";
import type { CaregiverInvitation, CaregiverScope } from "@/types";

function AcceptInviteInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const inviteId = searchParams.get("inviteId") || "";
  const token = searchParams.get("token") || "";

  const { user, profile, loading: authLoading, signInAsDemo } = useAuth();
  const { refreshContext, setSelectedPatientId } = useCaregiverContext();
  const { t, isRTL } = useLanguage();

  const [checking, setChecking] = useState(true);
  const [invitation, setInvitation] = useState<CaregiverInvitation | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [isAccepting, setIsAccepting] = useState(false);
  const [accepted, setAccepted] = useState(false);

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

  useEffect(() => {
    let cancelled = false;
    const runVerify = async () => {
      if (!inviteId || !token) {
        if (!cancelled) {
          setValidationError(
            isRTL
              ? "لا يحتوي الرابط على معرّف الدعوة الصالح. يرجى فتح الرابط الكامل المرسل من المريض."
              : "No invitation parameters detected in this URL. Open a valid invite link shared by the patient."
          );
          setChecking(false);
        }
        return;
      }

      setChecking(true);
      const res = await verifyCaregiverInvitation(inviteId, token);
      if (!cancelled) {
        if (res.valid && res.invitation) {
          setInvitation(res.invitation);
          setValidationError(null);
        } else {
          setInvitation(res.invitation || null);
          setValidationError(
            res.reason || (isRTL ? "تعذر التحقق من صلاحية الدعوة." : "Invitation could not be verified.")
          );
        }
        setChecking(false);
      }
    };

    runVerify();
    return () => {
      cancelled = true;
    };
  }, [inviteId, token, user?.uid, isRTL]);

  const handleAccept = async () => {
    if (!profile?.uid || !profile?.email || !invitation) return;
    setIsAccepting(true);
    setValidationError(null);
    try {
      const rel = await acceptCaregiverInvitation({
        inviteId: invitation.id,
        token,
        caregiverUserId: profile.uid,
        caregiverEmail: profile.email,
      });
      await refreshContext();
      setSelectedPatientId(rel.patientUserId);
      setAccepted(true);
    } catch (err: unknown) {
      setValidationError(
        err instanceof Error
          ? err.message
          : isRTL
          ? "تعذر قبول دعوة المتابعة الصحية."
          : "Unable to accept caregiver invitation."
      );
    } finally {
      setIsAccepting(false);
    }
  };

  return (
    <div className="max-w-lg mx-auto py-6 sm:py-10 px-2 sm:px-4">
      <Card>
        <CardHeader className="text-center border-b border-hairline pb-5">
          <div className="w-10 h-10 bg-surface-elevated text-label-primary rounded-full flex items-center justify-center mx-auto mb-3 border border-hairline">
            <UserCheck className="w-5 h-5" aria-hidden="true" />
          </div>
          <CardTitle as="h1" className="text-xl font-semibold text-label-primary">
            {t("caregivers.acceptTitle")}
          </CardTitle>
          <p className="text-xs sm:text-sm text-label-secondary mt-1">
            {t("caregivers.acceptSubtitle")}
          </p>
        </CardHeader>

        <CardContent className="pt-6 space-y-5 text-sm">
          {checking || authLoading ? (
            <SkeletonCard rows={3} />
          ) : accepted ? (
            <div className="space-y-4 text-center">
              <Alert
                variant="success"
                title={isRTL ? "تم تفعيل صلاحية المتابعة الصحية" : "Caregiver Relationship Activated"}
              >
                {isRTL ? (
                  <>
                    لديك الآن صلاحية القراءة فقط لمتابعة{" "}
                    <strong>{invitation?.patientName || "المريض"}</strong> وفقاً للنطاقات المصرح بها.
                  </>
                ) : (
                  <>
                    You now have read-only monitoring access for{" "}
                    <strong>{invitation?.patientName || "the patient"}</strong> according to the authorized consent scopes.
                  </>
                )}
              </Alert>
              <Button
                variant="primary"
                className="w-full gap-2"
                onClick={() => router.push("/dashboard")}
              >
                <span>{isRTL ? "فتح لوحة متابعة المريض" : "Open Monitored Dashboard"}</span>
                <ArrowRight className="w-4 h-4 rtl:rotate-180" aria-hidden="true" />
              </Button>
            </div>
          ) : validationError ? (
            <div className="space-y-4">
              <Alert
                variant="danger"
                title={isRTL ? "فشل التحقق من الدعوة" : "Invitation Check Failed"}
              >
                <div className="flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{validationError}</span>
                </div>
              </Alert>

              {!user && !profile && (
                <div className="space-y-2.5 pt-2">
                  <Link href="/login" className="block">
                    <Button variant="primary" className="w-full gap-2">
                      <LogIn className="w-4 h-4" aria-hidden="true" />
                      <span>
                        {isRTL ? "تسجيل الدخول بالحساب المدعو" : "Sign In with Invited Account"}
                      </span>
                    </Button>
                  </Link>
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full"
                    onClick={() => {
                      signInAsDemo("CAREGIVER");
                      router.push("/dashboard");
                    }}
                  >
                    {isRTL
                      ? "معاينة حساب مرافق تجريبي (Sarah Vance)"
                      : "Preview Demo Caregiver Portal (Sarah Vance)"}
                  </Button>
                </div>
              )}
            </div>
          ) : invitation ? (
            <div className="space-y-5">
              <div className="p-4 rounded-lg bg-surface-elevated border border-hairline space-y-2">
                <p className="text-xs text-label-tertiary uppercase tracking-wider font-semibold">
                  {isRTL ? "ملف المريض المانح للصلاحية" : "Patient Sponsor"}
                </p>
                <p className="text-base font-bold text-label-primary">{invitation.patientName}</p>
                <p className="text-xs text-label-secondary break-all">
                  {isRTL ? "مُرسلة إلى: " : "Issued for: "}
                  <bdi dir="ltr" className="font-mono">
                    {invitation.caregiverEmail}
                  </bdi>
                </p>
                <div className="pt-2">
                  <p className="text-xs font-semibold text-label-secondary mb-1.5">
                    {t("caregivers.permissionsLabel")}:
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {invitation.permissions.map((scope) => (
                      <Badge key={scope} variant="info">
                        {humanizeScope(scope)}
                      </Badge>
                    ))}
                  </div>
                </div>
              </div>

              <div className="p-3.5 rounded-lg bg-accent-tint border border-accent-primary/25 text-xs text-label-primary flex items-start gap-2.5">
                <ShieldCheck
                  className="w-4 h-4 text-accent-primary flex-shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <span className="leading-relaxed">
                  {isRTL
                    ? "صلاحية قراءة فقط وفق الحد الأدنى من الأذونات. لا يمكنك تعديل الوصفات أو السجلات."
                    : "Read-only least-privilege access. You cannot modify prescriptions, dose logs, or lab entries."}
                </span>
              </div>

              {!profile ? (
                <div className="space-y-3">
                  <Alert variant="warning">
                    {isRTL ? (
                      <>
                        سجّل الدخول باستخدام البريد{" "}
                        <strong dir="ltr">{invitation.caregiverEmail}</strong> لقبول هذه الدعوة.
                      </>
                    ) : (
                      <>
                        Sign in with <strong>{invitation.caregiverEmail}</strong> to cryptographically accept this invitation.
                      </>
                    )}
                  </Alert>
                  <Link href="/login" className="block">
                    <Button variant="primary" className="w-full gap-2">
                      <LogIn className="w-4 h-4" aria-hidden="true" />
                      <span>{isRTL ? "تسجيل الدخول للموافقة" : "Sign In to Accept"}</span>
                    </Button>
                  </Link>
                </div>
              ) : profile.email.toLowerCase() !== invitation.caregiverEmail.toLowerCase() ? (
                <div className="space-y-3">
                  <Alert
                    variant="warning"
                    title={isRTL ? "عدم تطابق البريد الإلكتروني" : "Email Mismatch"}
                  >
                    {isRTL ? (
                      <>
                        أنت مسجل حالياً باسم <strong dir="ltr">{profile.email}</strong>، لكن هذه الدعوة مخصصة للبريد{" "}
                        <strong dir="ltr">{invitation.caregiverEmail}</strong>.
                      </>
                    ) : (
                      <>
                        Signed in as <strong>{profile.email}</strong>, but this invite belongs to{" "}
                        <strong>{invitation.caregiverEmail}</strong>.
                      </>
                    )}
                  </Alert>
                  {invitation.patientUserId.startsWith("demo_") && (
                    <Button
                      variant="outline"
                      className="w-full"
                      onClick={() => signInAsDemo("CAREGIVER")}
                    >
                      {isRTL ? "التبديل إلى حساب المرافق التجريبي" : "Switch to Demo Caregiver Account"}
                    </Button>
                  )}
                </div>
              ) : (
                <Button
                  variant="primary"
                  isLoading={isAccepting}
                  onClick={handleAccept}
                  className="w-full gap-2"
                >
                  <span>{t("caregivers.acceptButton")}</span>
                  <ArrowRight className="w-4 h-4 rtl:rotate-180" aria-hidden="true" />
                </Button>
              )}
            </div>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}

export default function AcceptCaregiverInvitationPage() {
  return (
    <DashboardLayout allowUnauthenticated>
      <Suspense
        fallback={
          <div className="max-w-lg mx-auto py-8 px-4">
            <SkeletonCard rows={4} />
          </div>
        }
      >
        <AcceptInviteInner />
      </Suspense>
    </DashboardLayout>
  );
}
