"use client";

import React from "react";
import { Languages } from "lucide-react";
import { useLanguage } from "@/lib/i18n/language-context";

interface LanguageToggleProps {
  className?: string;
  variant?: "button" | "pill" | "compact";
}

export function LanguageToggle({
  className = "",
  variant = "button",
}: LanguageToggleProps) {
  const { language, setLanguage, toggleLanguage, t } = useLanguage();
  const isArabic = language === "ar";
  const targetLangCode = isArabic ? "en" : "ar";

  if (variant === "pill") {
    return (
      <div
        className={`inline-flex items-center p-0.5 rounded-lg border border-hairline bg-surface-elevated text-xs font-medium ${className}`}
        role="group"
        aria-label={t("common.switchLanguage")}
      >
        <button
          type="button"
          onClick={() => setLanguage("en")}
          className={`h-8 px-3 rounded-md transition-all ${
            !isArabic
              ? "bg-surface-card text-label-primary shadow-subtle font-semibold"
              : "text-label-secondary hover:text-label-primary"
          }`}
          aria-pressed={!isArabic}
          lang="en"
        >
          English
        </button>
        <button
          type="button"
          onClick={() => setLanguage("ar")}
          className={`h-8 px-3 rounded-md transition-all font-sans ${
            isArabic
              ? "bg-surface-card text-label-primary shadow-subtle font-semibold"
              : "text-label-secondary hover:text-label-primary"
          }`}
          aria-pressed={isArabic}
          lang="ar"
        >
          العربية
        </button>
      </div>
    );
  }

  if (variant === "compact") {
    return (
      <button
        type="button"
        onClick={toggleLanguage}
        className={`inline-flex items-center justify-center gap-1 h-8 px-2.5 rounded-md border border-hairline bg-surface-card text-label-primary hover:bg-surface-elevated hover:border-control/40 transition-colors shadow-subtle text-xs font-medium ${className}`}
        title={isArabic ? "Switch to English" : "التبديل إلى العربية"}
        aria-label={isArabic ? "Switch to English" : "التبديل إلى العربية"}
      >
        <Languages className="w-3.5 h-3.5 text-label-secondary flex-shrink-0" aria-hidden="true" />
        <span lang={targetLangCode}>{isArabic ? "EN" : "ع"}</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={toggleLanguage}
      className={`inline-flex items-center justify-center gap-1.5 h-8 px-2.5 rounded-md border border-hairline bg-surface-card text-label-primary hover:bg-surface-elevated hover:border-control/40 transition-colors shadow-subtle text-xs font-medium ${className}`}
      title={isArabic ? "Switch to English" : "التبديل إلى العربية"}
      aria-label={isArabic ? "Switch to English" : "التبديل إلى العربية"}
    >
      <Languages className="w-3.5 h-3.5 text-label-secondary flex-shrink-0" aria-hidden="true" />
      <span lang={targetLangCode}>{isArabic ? "English" : "العربية"}</span>
    </button>
  );
}
