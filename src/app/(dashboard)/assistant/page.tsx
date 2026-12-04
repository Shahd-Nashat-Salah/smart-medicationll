"use client";

import React from "react";
import {
  MessageSquareText,
  Pill,
  Clock,
  Activity,
  ClipboardCheck,
  ShieldCheck,
} from "lucide-react";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Card } from "@/components/ui/card";
import { Alert } from "@/components/ui/alert";
import { useLanguage } from "@/lib/i18n/language-context";
import { useCaregiverContext } from "@/lib/caregivers/caregiver-context";
import { useHealthChat } from "@/features/assistant/use-health-chat";
import { ChatPanel } from "@/components/assistant/chat-panel";

export default function AssistantPage() {
  const { isRTL } = useLanguage();
  const { activePatientName, isCaregiverView } = useCaregiverContext();
  const {
    messages,
    isSending,
    error,
    summaryStats,
    starterPrompts,
    sendMessage,
    clearMessages,
  } = useHealthChat();

  return (
    <DashboardLayout>
      <div className="space-y-5">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-label-primary tracking-tight flex items-center gap-2.5">
              <MessageSquareText
                className="w-6 h-6 text-accent-primary shrink-0"
                aria-hidden="true"
              />
              <span>
                {isRTL ? "المساعد الصحي الذكي" : "Clinical Health Assistant"}
              </span>
            </h1>
            <p className="text-sm text-label-secondary mt-1">
              {isCaregiverView && activePatientName
                ? isRTL
                  ? `عرض بيانات المريض: ${activePatientName} — إجابات موثّقة من الأدوية، الجرعات، والتحاليل.`
                  : `Viewing patient: ${activePatientName} — grounded answers from medications, doses, and lab results.`
                : isRTL
                  ? "مساعد تفاعلي موثّق يجيب عن أدويتك، جرعاتك اليومية، معدل الالتزام، ونتائج التحاليل."
                  : "Interactive assistant grounded in your active prescriptions, daily doses, adherence, and verified lab results."}
            </p>
          </div>
        </div>

        {/* Grounded Context Summary Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <Card className="p-3.5 flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-accent-tint text-accent-primary flex items-center justify-center shrink-0">
              <Pill className="w-4 h-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-xs text-label-tertiary truncate">
                {isRTL ? "الأدوية النشطة" : "Active Meds"}
              </p>
              <p className="text-base font-bold text-label-primary">
                {summaryStats.activeMedCount}
              </p>
            </div>
          </Card>

          <Card className="p-3.5 flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-accent-tint text-accent-primary flex items-center justify-center shrink-0">
              <Clock className="w-4 h-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-xs text-label-tertiary truncate">
                {isRTL ? "جرعات اليوم" : "Today's Doses"}
              </p>
              <p className="text-base font-bold text-label-primary">
                {summaryStats.todayTakenCount}/{summaryStats.todayTotalCount}
              </p>
            </div>
          </Card>

          <Card className="p-3.5 flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-accent-tint text-accent-primary flex items-center justify-center shrink-0">
              <Activity className="w-4 h-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-xs text-label-tertiary truncate">
                {isRTL ? "معدل الالتزام" : "Adherence Rate"}
              </p>
              <p className="text-base font-bold text-label-primary">
                {summaryStats.adherencePercentage}%
              </p>
            </div>
          </Card>

          <Card className="p-3.5 flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-accent-tint text-accent-primary flex items-center justify-center shrink-0">
              <ClipboardCheck className="w-4 h-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-xs text-label-tertiary truncate">
                {isRTL ? "نتائج التحاليل" : "Lab Results"}
              </p>
              <p className="text-base font-bold text-label-primary">
                {summaryStats.labResultCount}
                {summaryStats.flaggedLabCount > 0 && (
                  <span className="text-xs font-medium text-red-500 ms-1.5">
                    ({summaryStats.flaggedLabCount}{" "}
                    {isRTL ? "غير طبيعي" : "flagged"})
                  </span>
                )}
              </p>
            </div>
          </Card>
        </div>

        {/* Clinical Guardrail Notice */}
        <Alert variant="info" className="text-xs">
          <div className="flex items-start gap-2">
            <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              {isRTL
                ? "جميع الإجابات تستند حصرياً إلى سجلاتك المحفوظة في المنصة، وهي للتوعية والمتابعة فقط ولا تُعد تشخيصاً طبياً."
                : "All responses are grounded strictly in your saved platform records for educational support only and do not constitute medical diagnosis."}
            </span>
          </div>
        </Alert>

        {/* Main Chat Container */}
        <Card className="h-[540px] sm:h-[580px] flex flex-col overflow-hidden">
          <ChatPanel
            messages={messages}
            isSending={isSending}
            error={error}
            starterPrompts={starterPrompts}
            onSend={sendMessage}
            onClear={clearMessages}
          />
        </Card>
      </div>
    </DashboardLayout>
  );
}
