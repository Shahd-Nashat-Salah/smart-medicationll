"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/firebase/auth-context";
import { useLanguage } from "@/lib/i18n/language-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Alert } from "@/components/ui/alert";
import { PublicUtilityHeader } from "@/components/layout/onboarding-shell";
import { BrandLogo } from "@/components/ui/brand-logo";
import { Eye, EyeOff } from "lucide-react";

export default function RegisterPage() {
  const router = useRouter();
  const { signUp, signInWithGoogle } = useAuth();
  const { t, isRTL } = useLanguage();
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  const handleGoogleSignIn = async () => {
    setError(null);
    setGoogleLoading(true);
    try {
      await signInWithGoogle();
      router.push("/dashboard");
    } catch (err: unknown) {
      const code = (err as { code?: string } | null)?.code;
      if (code === "auth/popup-closed-by-user" || code === "auth/cancelled-popup-request") {
        return;
      }
      const msg = err instanceof Error ? err.message : t("auth.googleSignInFailed");
      setError(msg);
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!displayName.trim() || !email.trim() || !password) {
      setError(isRTL ? "يرجى تعبئة جميع الحقول المطلوبة." : "Please fill out all required fields.");
      return;
    }

    if (password.length < 8) {
      setError(t("auth.passwordHint"));
      return;
    }

    if (password !== confirmPassword) {
      setError(t("auth.passwordsNoMatch"));
      return;
    }

    if (!agreeTerms) {
      setError(t("auth.mustAcceptTerms"));
      return;
    }

    setLoading(true);
    try {
      await signUp(email, password, displayName);
      router.push("/dashboard");
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : isRTL
          ? "تعذّر إنشاء الحساب. يرجى المحاولة مرة أخرى."
          : "Registration failed. Please try again.";
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-surface-canvas text-label-primary flex flex-col font-sans transition-colors duration-200 overflow-x-clip">
      <PublicUtilityHeader backHref="/" showBrand={false} backLabel={t("common.backToHome")} />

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
            {t("auth.registerTitle")}
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-label-secondary">
            {t("auth.registerSubtitle")}
          </p>
        </div>

        <div className="mt-6 sm:mx-auto sm:w-full sm:max-w-md">
          <div className="bg-surface-card py-6 sm:py-7 px-4 sm:px-7 shadow-card rounded-xl border border-hairline space-y-5">
            {error && <Alert variant="danger">{error}</Alert>}

            {/* Google Sign-In */}
            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={googleLoading || loading}
              className="w-full h-9 flex items-center justify-center gap-2.5 px-3.5 border border-hairline rounded-lg bg-surface-card hover:bg-surface-elevated hover:border-control/40 text-label-primary text-[13px] font-medium shadow-subtle transition-colors active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <svg className="w-5 h-5 flex-shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                />
              </svg>
              <span>{googleLoading ? t("common.loading") : t("auth.continueWithGoogle")}</span>
            </button>

            {/* Divider */}
            <div className="relative">
              <div className="absolute inset-0 flex items-center" aria-hidden="true">
                <div className="w-full border-t border-hairline" />
              </div>
              <div className="relative flex justify-center text-xs uppercase tracking-wider">
                <span className="bg-surface-card px-3 text-label-tertiary font-semibold">
                  {t("auth.orContinueWithEmail")}
                </span>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <Input
                label={t("auth.fullName")}
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder={isRTL ? "مثال: إلينور فانس" : "e.g. Eleanor Vance"}
                required
                autoComplete="name"
              />

              <Input
                label={t("auth.email")}
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="patient@example.com"
                required
                autoComplete="email"
              />

              <Input
                label={t("auth.password")}
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                helperText={t("auth.passwordHint")}
                required
                autoComplete="new-password"
                trailingAction={
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? t("auth.hidePassword") : t("auth.showPassword")}
                    aria-pressed={showPassword}
                    className="inline-flex items-center justify-center w-8 h-8 text-label-tertiary hover:text-label-primary rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <Eye className="w-4 h-4" aria-hidden="true" />
                    )}
                  </button>
                }
              />

              <Input
                label={t("auth.confirmPassword")}
                type={showPassword ? "text" : "password"}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
                required
                autoComplete="new-password"
              />

              <div className="pt-1 space-y-1">
                <label className="flex items-start gap-2.5 text-xs text-label-secondary leading-relaxed cursor-pointer py-1 select-none">
                  <input
                    type="checkbox"
                    checked={agreeTerms}
                    onChange={(e) => setAgreeTerms(e.target.checked)}
                    className="rounded border-hairline text-accent-primary focus:ring-accent-primary w-4 h-4 mt-0.5 flex-shrink-0 accent-slate-900 dark:accent-slate-100"
                    required
                  />
                  <span>
                    {isRTL
                      ? "أُقر بأن سمارت ميد أداة تنظيم شخصية وليست جهازاً طبياً تشخيصياً أو بديلاً عن الطبيب."
                      : "I understand that SmartMed is a personal adherence tool and not a medical diagnostic or prescribing device."}
                  </span>
                </label>
                <div className="ps-6 flex flex-wrap items-center gap-2.5 text-xs">
                  <Link
                    href="/terms"
                    className="text-label-primary font-medium underline decoration-hairline underline-offset-4 hover:decoration-label-primary inline-flex items-center min-h-[24px] py-0.5"
                  >
                    {t("nav.terms")}
                  </Link>
                  <span className="text-label-tertiary">&bull;</span>
                  <Link
                    href="/privacy"
                    className="text-label-primary font-medium underline decoration-hairline underline-offset-4 hover:decoration-label-primary inline-flex items-center min-h-[24px] py-0.5"
                  >
                    {t("nav.privacy")}
                  </Link>
                </div>
              </div>

              <Button
                type="submit"
                variant="primary"
                size="lg"
                className="w-full font-medium"
                isLoading={loading}
              >
                {t("auth.createAccountBtn")}
              </Button>
            </form>

            <p className="text-center text-xs text-label-secondary">
              {t("auth.haveAccount")}{" "}
              <Link
                href="/login"
                className="font-medium text-label-primary underline decoration-hairline underline-offset-4 hover:decoration-label-primary inline-flex items-center px-1"
              >
                {t("nav.signIn")}
              </Link>
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
