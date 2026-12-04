"use client";

import React from "react";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { PublicUtilityHeader } from "@/components/layout/onboarding-shell";
import { useLanguage } from "@/lib/i18n/language-context";
import { AlertTriangle } from "lucide-react";

export default function TermsOfUsePage() {
  const { t, isRTL } = useLanguage();

  const sections = isRTL
    ? [
        {
          title: "1. الطبيعة غير التشخيصية للمنصة",
          body: "لا تشخص المنصة الحالات الطبية ولا تقيّم الأعراض ولا توصي بتعديل العلاجات أو التفاعلات الدوائية الحرجة نيابة عن الطبيب. لا توقف أو تعدل جرعة أي دواء موصوف دون مراجعة طبيبك المعالج أو الصيدلي المختص.",
        },
        {
          title: "2. التوصيل المعتمد على الجهد الأفضل للتنبيهات",
          body: "تعتمد تذكيرات الجرعات (داخل التطبيق أو إشعارات المتصفح) على إعدادات جهازك وتوفر الاتصال ووضع توفير الطاقة. يجب الحفاظ على وسيلة متابعة يومية مساندة للجرعات الحرجة.",
        },
        {
          title: "3. المراجعة البشرية الإلزامية لقيم المختبر",
          body: "قد تتأثر دقة المسح الضوئي بجودة الصورة أو تنسيق المختبر. تظل مسؤولاً عن مطابقة القيم المستخلصة مع التقرير المخبري الأصلي قبل تأكيدها واعتمادها في الرسوم البيانية الطولية.",
        },
      ]
    : [
        {
          title: "1. Non-Diagnostic Organizational Tool",
          body: "SmartMed does not diagnose medical conditions, evaluate clinical symptoms, or replace professional pharmacological judgment. Never discontinue, adjust, or hold a prescribed therapy without consulting your licensed physician or pharmacist.",
        },
        {
          title: "2. Best-Effort Reminder Delivery",
          body: "Medication reminders via in-app banners and browser notifications depend on browser permissions, power-saving settings, and network connectivity. Always maintain an independent routine for time-critical medications.",
        },
        {
          title: "3. Mandatory Review of Extracted Lab Values",
          body: "Optical character recognition can misread low-contrast scans or uncommon table formatting. You are responsible for reviewing and confirming every extracted biomarker against your original laboratory report prior to verification.",
        },
      ];

  return (
    <div className="min-h-screen bg-surface-canvas text-label-primary transition-colors font-sans">
      <PublicUtilityHeader backHref="/" showBrand={false} backLabel={t("common.backToHome")} />

      <main className="max-w-4xl mx-auto py-8 sm:py-12 px-4 sm:px-6 lg:px-8 space-y-6 sm:space-y-8">
        <div className="space-y-2.5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-sm bg-amber-50 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-800 text-amber-900 dark:text-amber-200 text-xs font-semibold">
            <AlertTriangle className="w-4 h-4 text-amber-700 dark:text-amber-400 flex-shrink-0" aria-hidden="true" />
            <span>{isRTL ? "الحدود السريرية والشروط الطبية" : "Clinical Boundaries & Medical Terms"}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-label-primary tracking-tight">
            {isRTL ? "شروط الاستخدام وإخلاء المسؤولية الطبية" : "Terms of Use & Medical Disclaimer"}
          </h1>
          <p className="text-xs sm:text-sm text-label-secondary">
            {isRTL
              ? "آخر تحديث: نوفمبر 2026 • إقرار إلزامي لمستخدمي الرعاية الصحية"
              : "Last updated: November 2026 • Mandatory Healthcare User Acknowledgment"}
          </p>
        </div>

        <Card>
          <CardContent className="p-5 sm:p-6 md:p-8 space-y-6 text-sm text-label-secondary leading-relaxed">
            <div className="p-4 rounded-md bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800/70 text-amber-950 dark:text-amber-200 text-xs sm:text-sm font-medium leading-relaxed">
              {isRTL
                ? "تنبيه هام: سمارت ميد أداة تنظيم ومتابعة للالتزام الدوائي فقط، وليست جهازاً طبياً تشخيصياً ولا بديلاً عن الطبيب المرخص أو الصيدلي."
                : "CRITICAL NOTICE: SmartMed is strictly a personal medication organization and health tracking platform. It is NOT a cleared diagnostic medical device, NOT a prescription dispenser, and NOT a substitute for licensed clinical care."}
            </div>

            {sections.map((section) => (
              <section key={section.title} className="space-y-2">
                <h2 className="text-base sm:text-lg font-bold text-label-primary">{section.title}</h2>
                <p>{section.body}</p>
              </section>
            ))}
          </CardContent>
        </Card>

        <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm">
          <Link
            href="/privacy"
            className="font-semibold text-accent-primary hover:underline inline-flex items-center min-h-[24px] px-1"
          >
            {t("nav.privacy")}
          </Link>
          <Link
            href="/register"
            className="font-semibold text-accent-primary hover:underline inline-flex items-center min-h-[24px] px-1"
          >
            {t("nav.register")}
          </Link>
        </div>
      </main>
    </div>
  );
}
