"use client";

import React from "react";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { PublicUtilityHeader } from "@/components/layout/onboarding-shell";
import { useLanguage } from "@/lib/i18n/language-context";
import { ShieldCheck, Lock, EyeOff, Trash2 } from "lucide-react";

export default function PrivacyPolicyPage() {
  const { t, isRTL } = useLanguage();

  const sections = isRTL
    ? [
        {
          icon: Lock,
          title: "1. بنية أمان قائمة على عدم الثقة الافتراضية",
          body: "تفرض منصة سمارت ميد عزلاً صارماً لبيانات كل مستخدم على مستوى قاعدة البيانات. تُحفظ الجداول الدوائية وسجلات الجرعات والتقارير المخبرية ضمن مجموعات فرعية مخصصة، ولا يمكن لأي مستخدم آخر الوصول إليها دون تفويض صريح ومشفّر.",
        },
        {
          icon: EyeOff,
          title: "2. معالجة مخبرية خالية من البيانات التعريفية",
          body: "عند رفع تقرير مخبري، تجري قراءة القيم والرموز المخبرية في ذاكرة معالجة مؤقتة، ولا تُرسل بياناتك الشخصية التعريفية إلى نماذج خارجية عامة للتدريب أو التخزين الدائم.",
        },
        {
          icon: ShieldCheck,
          title: "3. المراجعة البشرية الإلزامية قبل الحفظ السريري",
          body: "تظل القيم المستخلصة من المختبر في حالة مسودة قيد المراجعة حتى تتحقق منها وتؤكدها بنفسك. لا يقوم النظام بحفظ أي نتيجة مخبرية تلقائياً في سجلات المؤشرات الحيوية دون اعتمادك.",
        },
        {
          icon: Trash2,
          title: "4. الحق الكامل في التصدير والمحو الشامل",
          body: "تحتفظ بالملكية الكاملة لسجلاتك الصحية. يمكنك تصدير أرشيفك الصحي أو حذف حسابك نهائياً في أي وقت، مما يزيل الوصفات وسجلات الجرعات والتقارير وروابط مقدمي الرعاية.",
        },
      ]
    : [
        {
          icon: Lock,
          title: "1. Zero-Trust Healthcare Architecture",
          body: "SmartMed enforces strict tenant boundaries at the database engine level. Medication schedules, dose logs, and diagnostic laboratory records are stored within user-namespaced subcollections, preventing unauthorized queries or cross-account access.",
        },
        {
          icon: EyeOff,
          title: "2. Zero-PII Laboratory Extraction Pipeline",
          body: "When diagnostic laboratory reports are uploaded, text and biomarker parsing occur inside ephemeral memory. Your personal identifiers and medical history are never shared with public LLM training pipelines or retained in third-party logs.",
        },
        {
          icon: ShieldCheck,
          title: "3. Human-in-the-Loop Clinical Safeguard",
          body: "Extracted biomarkers always remain unverified candidates until you inspect, adjust, and explicitly confirm every field. Unverified automated extractions are never written directly into your confirmed longitudinal trends.",
        },
        {
          icon: Trash2,
          title: "4. Right to Portability & Cascading Erasure",
          body: "You retain full ownership of your clinical records. From Privacy Settings you may download a portable archive or permanently erase your account along with all medications, dose logs, lab reports, and caregiver relationships.",
        },
      ];

  return (
    <div className="min-h-screen bg-surface-canvas text-label-primary transition-colors font-sans">
      <PublicUtilityHeader backHref="/" showBrand={false} backLabel={t("common.backToHome")} />

      <main className="max-w-4xl mx-auto py-8 sm:py-12 px-4 sm:px-6 lg:px-8 space-y-6 sm:space-y-8">
        <div className="space-y-2.5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-sm bg-accent-tint border border-accent-primary/20 text-accent-primary text-xs font-semibold">
            <ShieldCheck className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
            <span>{isRTL ? "خصوصية البيانات الصحية والحوكمة" : "Healthcare Privacy & Data Governance"}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-label-primary tracking-tight">
            {isRTL ? "سياسة الخصوصية ومبادئ الأمان" : "Privacy Policy & Security Principles"}
          </h1>
          <p className="text-xs sm:text-sm text-label-secondary">
            {isRTL
              ? "آخر تحديث: نوفمبر 2026 • سياسة سيادة المريض على بياناته"
              : "Last updated: November 2026 • Patient Data Sovereignty Standard"}
          </p>
        </div>

        <Card>
          <CardContent className="p-5 sm:p-6 md:p-8 space-y-6 text-sm text-label-secondary leading-relaxed">
            {sections.map((section) => {
              const Icon = section.icon;
              return (
                <section key={section.title} className="space-y-2">
                  <h2 className="text-base sm:text-lg font-bold text-label-primary flex items-center gap-2">
                    <Icon className="w-5 h-5 text-accent-primary flex-shrink-0" aria-hidden="true" />
                    <span>{section.title}</span>
                  </h2>
                  <p>{section.body}</p>
                </section>
              );
            })}
          </CardContent>
        </Card>

        <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm">
          <Link
            href="/terms"
            className="font-semibold text-accent-primary hover:underline inline-flex items-center min-h-[24px] px-1"
          >
            {t("nav.terms")}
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
