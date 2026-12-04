"use client";

import React from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { BrandLogo } from "@/components/ui/brand-logo";
import { LanguageToggle } from "@/components/ui/language-toggle";
import { LightingControl } from "@/components/ui/lighting-control";
import { useLanguage } from "@/lib/i18n/language-context";

interface PublicUtilityHeaderProps {
  backHref?: string;
  backLabel?: string;
  showBrand?: boolean;
}

export function PublicUtilityHeader({
  backHref = "/",
  backLabel,
  showBrand = true,
}: PublicUtilityHeaderProps) {
  const { t } = useLanguage();

  return (
    <header className="sticky top-0 z-30 border-b border-hairline bg-surface-card/95 backdrop-blur-md">
      <div className="max-w-5xl mx-auto px-3.5 sm:px-6 h-14 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          {showBrand ? (
            <Link
              href={backHref}
              className="inline-flex items-center gap-2.5 py-1 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary"
            >
              <BrandLogo size="sm" />
              <div className="min-w-0 flex items-center">
                <span className="font-semibold text-sm tracking-tight text-label-primary whitespace-nowrap">
                  {t("common.appName")}
                </span>
                <span className="text-[11px] font-medium text-label-secondary hidden sm:inline-block ms-2 px-1.5 py-0.5 rounded bg-surface-elevated border border-hairline">
                  {t("common.appTagline")}
                </span>
              </div>
            </Link>
          ) : (
            <Link
              href={backHref}
              className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-md text-xs font-medium text-label-secondary hover:text-label-primary hover:bg-surface-elevated transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5 rtl:rotate-180 flex-shrink-0" aria-hidden="true" />
              <span className="whitespace-nowrap">{backLabel || t("common.backToHome")}</span>
            </Link>
          )}
        </div>

        <div className="flex items-center gap-2 flex-shrink-0">
          <LanguageToggle variant="compact" className="sm:hidden" />
          <LanguageToggle variant="button" className="hidden sm:inline-flex" />
          <LightingControl variant="icon-only" className="sm:hidden" />
          <LightingControl variant="compact" className="hidden sm:inline-block" />
        </div>
      </div>
    </header>
  );
}
