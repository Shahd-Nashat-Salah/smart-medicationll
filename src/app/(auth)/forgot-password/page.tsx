"use client";

import React, { useState } from "react";
import Link from "next/link";
import { sendPasswordResetEmail } from "firebase/auth";
import { auth } from "@/lib/firebase/client";
import { useLanguage } from "@/lib/i18n/language-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Alert } from "@/components/ui/alert";
import { PublicUtilityHeader } from "@/components/layout/onboarding-shell";
import { BrandLogo } from "@/components/ui/brand-logo";
import { ArrowLeft, CheckCircle2 } from "lucide-react";

export default function ForgotPasswordPage() {
  const { t, isRTL } = useLanguage();
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.trim()) {
      setError(isRTL ? "يرجى إدخال البريد الإلكتروني المسجل." : "Please enter your registered email address.");
      return;
    }
    setLoading(true);
    try {
      await sendPasswordResetEmail(auth, email.trim());
      setSubmitted(true);
    } catch {
      setError(t("auth.resetErrorFriendly"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-surface-canvas text-label-primary flex flex-col font-sans transition-colors duration-200 overflow-x-clip">
      <PublicUtilityHeader backHref="/login" backLabel={t("auth.backToLogin")} showBrand={false} />

      <main className="flex-1 flex flex-col justify-center py-8 sm:py-12 px-4 sm:px-6 lg:px-8">
        <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
          <Link
            href="/"
            className="inline-flex items-center justify-center mb-4 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary"
            aria-label={t("common.appName")}
          >
            <BrandLogo size="lg" />
          </Link>
          <h1 className="text-xl sm:text-2xl font-semibold text-label-primary tracking-[-0.02em]">
            {t("auth.forgotTitle")}
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-label-secondary">
            {t("auth.forgotSubtitle")}
          </p>
        </div>

        <div className="mt-6 sm:mx-auto sm:w-full sm:max-w-md">
          <div className="bg-surface-card py-6 sm:py-7 px-4 sm:px-7 shadow-card rounded-xl border border-hairline space-y-5">
            {submitted ? (
              <div className="text-center space-y-4">
                <div className="w-11 h-11 bg-emerald-50 dark:bg-emerald-950/40 text-clinical-success border border-emerald-200 dark:border-emerald-800 rounded-full flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
                </div>
                <h2 className="text-base font-semibold text-label-primary">{t("auth.resetSentTitle")}</h2>
                <p className="text-xs sm:text-sm text-label-secondary leading-relaxed">
                  {t("auth.resetSentDesc")}{" "}
                  <bdi dir="ltr" className="font-semibold text-label-primary">
                    ({email.trim()})
                  </bdi>
                </p>
                <Link href="/login" className="block pt-2">
                  <Button variant="primary" size="lg" className="w-full">
                    {t("auth.backToLogin")}
                  </Button>
                </Link>
              </div>
            ) : (
              <>
                {error && <Alert variant="danger">{error}</Alert>}

                <form onSubmit={handleSubmit} className="space-y-4">
                  <Input
                    label={t("auth.email")}
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="patient@example.com"
                    required
                    autoComplete="email"
                  />

                  <Button
                    type="submit"
                    variant="primary"
                    size="lg"
                    className="w-full font-medium"
                    isLoading={loading}
                  >
                    {t("auth.sendResetBtn")}
                  </Button>
                </form>

                <div className="text-center pt-1">
                  <Link
                    href="/login"
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-label-secondary hover:text-label-primary py-1 px-2"
                  >
                    <ArrowLeft className="w-3.5 h-3.5 rtl:rotate-180" aria-hidden="true" />
                    <span>{t("auth.backToLogin")}</span>
                  </Link>
                </div>
              </>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
