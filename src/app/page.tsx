"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ShieldCheck, ArrowRight } from "lucide-react";
import { BrandLogo } from "@/components/ui/brand-logo";
import { useAuth } from "@/lib/firebase/auth-context";
import { useLanguage } from "@/lib/i18n/language-context";
import { LightingControl } from "@/components/ui/lighting-control";
import { LanguageToggle } from "@/components/ui/language-toggle";

export default function LandingPage() {
  const { user, profile, signInAsDemo } = useAuth();
  const { t, isRTL } = useLanguage();
  const router = useRouter();

  const handleDemoAccess = (role: "PATIENT" | "CAREGIVER" = "PATIENT") => {
    signInAsDemo(role);
    router.push("/dashboard");
  };

  return (
    <div className="min-h-screen bg-surface-canvas text-label-primary flex flex-col font-sans transition-colors duration-200 overflow-x-clip">
      {/* Top Navbar */}
      <header className="border-b border-hairline bg-surface-card/95 backdrop-blur-md sticky top-0 z-30 select-none">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-2 min-w-0">
          <Link
            href="/"
            className="flex items-center gap-2 sm:gap-2.5 min-w-0 py-1 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary"
          >
            <BrandLogo size="sm" />
            <div className="min-w-0 flex items-center">
              <span className="font-semibold text-[15px] tracking-tight text-label-primary whitespace-nowrap">
                {t("common.appName")}
              </span>
              <span className="hidden md:inline-block ms-2 px-1.5 py-0.5 text-[11px] rounded bg-surface-elevated text-label-secondary font-medium border border-hairline whitespace-nowrap">
                {t("common.appTagline")}
              </span>
            </div>
          </Link>

          <nav
            aria-label={isRTL ? "التنقل الرئيسي" : "Primary actions"}
            className="flex items-center gap-1.5 flex-shrink-0"
          >
            <LanguageToggle variant="compact" className="sm:hidden" />
            <LanguageToggle variant="button" className="hidden sm:inline-flex" />
            <LightingControl variant="icon-only" className="sm:hidden" />
            <LightingControl variant="compact" className="hidden sm:inline-block" />

            {user || profile ? (
              <Link href="/dashboard" className="inline-flex">
                <Button variant="primary" size="sm" className="gap-1.5 px-3">
                  <span className="hidden sm:inline">{t("landing.openDashboard")}</span>
                  <span className="sm:hidden">{isRTL ? "اللوحة" : "App"}</span>
                  <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" aria-hidden="true" />
                </Button>
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="hidden min-[360px]:inline-flex items-center justify-center h-8 px-2.5 rounded-md text-xs font-medium text-label-secondary hover:text-label-primary hover:bg-surface-elevated transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary"
                >
                  {t("nav.signIn")}
                </Link>
                <Link href="/register" className="inline-flex">
                  <Button variant="primary" size="sm" className="px-3">
                    <span className="hidden sm:inline">{t("nav.register")}</span>
                    <span className="sm:hidden">{isRTL ? "حساب جديد" : "Start"}</span>
                  </Button>
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>

      {/* Hero Section */}
      <main>
        <section className="py-14 sm:py-20 md:py-24 px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto text-center space-y-5 sm:space-y-6">
          <div className="inline-flex items-center px-3 py-1 rounded-full bg-surface-card border border-hairline text-label-secondary text-xs font-medium shadow-subtle">
            <span>{t("landing.heroBadge")}</span>
          </div>

          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-semibold text-label-primary tracking-[-0.03em] leading-[1.15]">
            {t("landing.heroTitle")}
          </h1>

          <p className="text-sm sm:text-base lg:text-lg text-label-secondary max-w-2xl mx-auto leading-relaxed">
            {t("landing.heroSubtitle")}
          </p>

          {/* Primary CTA Buttons */}
          <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2.5 sm:gap-3 max-w-sm sm:max-w-none mx-auto">
            <Link href="/register" className="w-full sm:w-auto">
              <Button size="lg" variant="primary" className="w-full sm:w-auto gap-2 px-6">
                {t("nav.register")} <ArrowRight className="w-4 h-4 rtl:rotate-180" aria-hidden="true" />
              </Button>
            </Link>
            <Link href="/login" className="w-full sm:w-auto">
              <Button
                size="lg"
                variant="outline"
                className="w-full sm:w-auto gap-2 px-6"
              >
                {t("nav.signIn")}
              </Button>
            </Link>
          </div>

          {/* Guest Demo Preview Actions */}
          <div className="pt-1 flex flex-col sm:flex-row items-center justify-center gap-2">
            <span className="text-xs text-label-tertiary">
              {isRTL ? "أو جرّب المنصة مباشرة:" : "Or explore instant interactive preview:"}
            </span>
            <div className="flex flex-wrap items-center justify-center gap-1.5">
              <button
                type="button"
                onClick={() => handleDemoAccess("PATIENT")}
                className="inline-flex items-center justify-center h-8 px-3 rounded-md text-xs font-medium text-label-primary border border-hairline bg-surface-card hover:bg-surface-elevated transition-colors shadow-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary"
              >
                {t("landing.patientDemoBtn")}
              </button>
              <button
                type="button"
                onClick={() => handleDemoAccess("CAREGIVER")}
                className="inline-flex items-center justify-center h-8 px-3 rounded-md text-xs font-medium text-label-primary border border-hairline bg-surface-card hover:bg-surface-elevated transition-colors shadow-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary"
              >
                {t("landing.caregiverDemoBtn")}
              </button>
            </div>
          </div>

          {/* Regulatory Banner */}
          <div className="pt-2">
            <div className="inline-block p-3.5 rounded-lg bg-amber-50/90 dark:bg-amber-950/35 border border-amber-200 dark:border-amber-800/70 text-start text-xs text-amber-950 dark:text-amber-200 max-w-2xl">
              <p className="font-semibold mb-1 flex items-center gap-1.5 text-amber-900 dark:text-amber-300">
                <ShieldCheck className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400 flex-shrink-0" aria-hidden="true" />
                <span>{isRTL ? "إخلاء مسؤولية وحدود طبية" : "Medical Disclaimer & Clinical Boundaries"}</span>
              </p>
              <p className="leading-relaxed">
                {t("landing.nonDiagnosticNotice")}
              </p>
            </div>
          </div>
        </section>

        {/* Feature Cards Grid */}
        <section className="py-12 sm:py-16 bg-surface-card/70 border-y border-hairline">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-10 space-y-1.5">
              <h2 className="text-xl sm:text-2xl font-semibold text-label-primary tracking-[-0.02em]">
                {isRTL ? "مُصمم لأعلى معايير الأمان والوضوح والراحة" : "Built for Safety, Clarity, and Peace of Mind"}
              </h2>
              <p className="text-xs sm:text-sm text-label-secondary max-w-xl mx-auto">
                {isRTL
                  ? "تبسيط تنظيم الجداول الدوائية المعقدة والتقارير المخبرية المتفرقة وتنسيق مقدمي الرعاية."
                  : "Streamlining complex multi-drug schedules, verified laboratory results, and family coordination."}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
              {[
                {
                  index: "01",
                  title: t("landing.feature1Title"),
                  desc: t("landing.feature1Desc"),
                },
                {
                  index: "02",
                  title: t("landing.feature2Title"),
                  desc: t("landing.feature2Desc"),
                },
                {
                  index: "03",
                  title: t("landing.feature3Title"),
                  desc: t("landing.feature3Desc"),
                },
                {
                  index: "04",
                  title: t("landing.feature4Title"),
                  desc: t("landing.feature4Desc"),
                },
              ].map((feat) => (
                <Card key={feat.title} className="hover:border-control/45 transition-colors">
                  <CardContent className="space-y-2.5">
                    <span className="inline-block font-mono text-[11px] font-medium text-label-tertiary tracking-wider">
                      {feat.index}
                    </span>
                    <h3 className="text-sm sm:text-[15px] font-semibold text-label-primary tracking-tight">{feat.title}</h3>
                    <p className="text-xs text-label-secondary leading-relaxed">
                      {feat.desc}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="mt-auto py-7 bg-slate-950 text-slate-300 text-xs border-t border-slate-800/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-start">
          <div className="flex items-center gap-2.5">
            <BrandLogo size="xs" />
            <span className="font-medium text-white">
              {t("common.appName")} &bull; {t("common.appTagline")}
            </span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-4 text-xs">
            <Link
              href="/privacy"
              className="hover:text-white transition-colors h-8 px-2 inline-flex items-center rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-300"
            >
              {t("nav.privacy")}
            </Link>
            <Link
              href="/terms"
              className="hover:text-white transition-colors h-8 px-2 inline-flex items-center rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-300"
            >
              {t("nav.terms")}
            </Link>
            <span className="text-slate-400 px-2">
              {isRTL ? "متوافق مع معايير الوصول WCAG 2.2 AA" : "WCAG 2.2 AA Compliant"}
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
