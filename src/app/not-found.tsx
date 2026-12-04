"use client";

import React from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { PublicUtilityHeader } from "@/components/layout/onboarding-shell";
import { useLanguage } from "@/lib/i18n/language-context";
import { FileQuestion, Home, ArrowLeft } from "lucide-react";

export default function NotFound() {
  const { t } = useLanguage();

  return (
    <div className="min-h-screen bg-surface-canvas text-label-primary flex flex-col font-sans transition-colors">
      <PublicUtilityHeader backHref="/" backLabel={t("common.backToHome")} />

      <main className="flex-1 flex items-center justify-center p-4 sm:p-6">
        <div className="max-w-md w-full bg-surface-card rounded-lg border border-hairline p-6 sm:p-8 shadow-card text-center space-y-4">
          <div className="w-12 h-12 bg-accent-tint text-accent-primary border border-accent-primary/20 rounded-md flex items-center justify-center mx-auto shadow-subtle">
            <FileQuestion className="w-6 h-6" aria-hidden="true" />
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-label-primary tracking-tight">
            {t("common.pageNotFoundTitle")}
          </h1>
          <p className="text-xs sm:text-sm text-label-secondary leading-relaxed">
            {t("common.pageNotFoundDesc")}
          </p>
          <div className="pt-2 flex flex-col sm:flex-row gap-3 justify-center">
            <Link href="/dashboard" className="w-full sm:w-auto">
              <Button variant="primary" className="gap-2 w-full sm:w-auto">
                <Home className="w-4 h-4" aria-hidden="true" /> {t("nav.dashboard")}
              </Button>
            </Link>
            <Link href="/" className="w-full sm:w-auto">
              <Button variant="outline" className="gap-2 w-full sm:w-auto">
                <ArrowLeft className="w-4 h-4 rtl:rotate-180" aria-hidden="true" /> {t("common.backToHome")}
              </Button>
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
