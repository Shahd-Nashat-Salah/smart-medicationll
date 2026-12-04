"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { PublicUtilityHeader } from "@/components/layout/onboarding-shell";
import { useLanguage } from "@/lib/i18n/language-context";
import { AlertCircle, RefreshCw, Home } from "lucide-react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const { t } = useLanguage();

  useEffect(() => {
    console.error("Unhandled client exception:", error.message);
  }, [error]);

  return (
    <div className="min-h-screen bg-surface-canvas text-label-primary flex flex-col font-sans transition-colors">
      <PublicUtilityHeader backHref="/dashboard" backLabel={t("nav.dashboard")} />

      <main className="flex-1 flex items-center justify-center p-4 sm:p-6">
        <div className="max-w-md w-full bg-surface-card rounded-lg border border-hairline p-6 sm:p-8 shadow-card text-center space-y-4">
          <div className="w-12 h-12 bg-rose-50 dark:bg-rose-950/50 text-clinical-danger border border-rose-200 dark:border-rose-800 rounded-md flex items-center justify-center mx-auto shadow-subtle">
            <AlertCircle className="w-6 h-6" aria-hidden="true" />
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-label-primary tracking-tight">
            {t("common.unexpectedErrorTitle")}
          </h1>
          <p className="text-xs sm:text-sm text-label-secondary leading-relaxed">
            {t("common.unexpectedErrorDesc")}
          </p>
          <div className="pt-2 flex flex-col sm:flex-row gap-3 justify-center">
            <Button onClick={() => reset()} variant="primary" className="gap-2">
              <RefreshCw className="w-4 h-4" aria-hidden="true" /> {t("common.tryAgain")}
            </Button>
            <Link href="/dashboard" className="w-full sm:w-auto">
              <Button variant="outline" className="w-full sm:w-auto gap-2">
                <Home className="w-4 h-4" aria-hidden="true" /> {t("nav.dashboard")}
              </Button>
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
