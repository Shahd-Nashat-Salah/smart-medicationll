"use client";

import React from "react";
import Link from "next/link";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { ArrowRight } from "lucide-react";
import { LightingControl } from "@/components/ui/lighting-control";
import { LanguageToggle } from "@/components/ui/language-toggle";
import { useLanguage } from "@/lib/i18n/language-context";

export default function SettingsHubPage() {
  const { t, isRTL } = useLanguage();

  const settingsCards = [
    {
      href: "/settings/profile",
      kicker: isRTL ? "الحساب" : "Account",
      title: t("settings.profileTitle"),
      description: isRTL
        ? "تحديث الاسم، المنطقة الزمنية السريرية، وجهات الاتصال للطوارئ."
        : "Manage clinical timezone, display identity, and emergency contact details.",
      cta: isRTL ? "تعديل الملف" : "Edit Profile",
    },
    {
      href: "/settings/notifications",
      kicker: isRTL ? "الإشعارات" : "Alerts",
      title: t("settings.notificationsCardTitle"),
      description: t("settings.notificationsCardDesc"),
      cta: isRTL ? "إعداد التنبيهات" : "Configure Alerts",
    },
    {
      href: "/caregivers",
      kicker: isRTL ? "المشاركة" : "Access",
      title: t("settings.caregiversCardTitle"),
      description: t("settings.caregiversCardDesc"),
      cta: isRTL ? "إدارة الصلاحيات" : "Manage Access",
    },
    {
      href: "/settings/privacy",
      kicker: isRTL ? "البيانات" : "Data & Security",
      title: t("settings.privacyCardTitle"),
      description: t("settings.privacyCardDesc"),
      cta: isRTL ? "مركز الخصوصية" : "Privacy Center",
    },
  ];

  return (
    <DashboardLayout>
      <div className="max-w-4xl mx-auto space-y-5 w-full min-w-0">
        <div className="pb-3 border-b border-hairline">
          <h1 className="text-xl sm:text-2xl font-semibold text-label-primary tracking-[-0.02em] break-words">
            {t("settings.title")}
          </h1>
          <p className="text-xs sm:text-sm text-label-secondary mt-0.5 leading-relaxed">
            {t("settings.subtitle")}
          </p>
        </div>

        {/* 2x2 Primary Settings Navigation Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
          {settingsCards.map(({ href, kicker, title, description, cta }) => (
            <Link key={href} href={href} className="block h-full group">
              <Card className="h-full hover:border-control/45 hover:bg-surface-subtle/50 transition-all cursor-pointer">
                <CardContent className="space-y-2.5 p-4 sm:p-5 flex flex-col justify-between h-full">
                  <div className="space-y-1.5">
                    <span className="inline-block font-mono text-[11px] font-medium uppercase tracking-wider text-label-tertiary">
                      {kicker}
                    </span>
                    <h2 className="font-semibold text-[15px] text-label-primary">{title}</h2>
                    <p className="text-xs text-label-secondary leading-relaxed">
                      {description}
                    </p>
                  </div>
                  <span className="text-xs font-medium text-label-primary inline-flex items-center gap-1 pt-2 group-hover:underline underline-offset-4">
                    <span>{cta}</span>
                    <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" aria-hidden="true" />
                  </span>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>

        {/* Platform Language Preference */}
        <Card className="p-4 sm:p-5">
          <CardHeader className="p-0">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="min-w-0 flex-1">
                <CardTitle as="h2" className="text-sm sm:text-[15px] font-semibold break-words">
                  {isRTL ? "لغة المنصة (Language)" : "Platform Interface Language"}
                </CardTitle>
                <p className="text-xs text-label-secondary mt-0.5 leading-relaxed">
                  {isRTL
                    ? "التبديل بين اللغتين العربية والإنجليزية مع دعم كامل لاتجاه النص (RTL/LTR)."
                    : "Switch between English and Arabic with full Right-to-Left (RTL) support."}
                </p>
              </div>
              <div className="self-start sm:self-auto flex-shrink-0">
                <LanguageToggle variant="pill" />
              </div>
            </div>
          </CardHeader>
        </Card>

        {/* Lighting & Illumination Surface Selector */}
        <Card className="p-4 sm:p-5 space-y-4">
          <CardHeader className="p-0 mb-0">
            <CardTitle as="h2" className="text-sm sm:text-[15px] font-semibold">
              {t("settings.lightingCardTitle")}
            </CardTitle>
            <p className="text-xs text-label-secondary mt-0.5 leading-relaxed">
              {t("settings.lightingCardDesc")}
            </p>
          </CardHeader>
          <LightingControl variant="full" />
        </Card>
      </div>
    </DashboardLayout>
  );
}
