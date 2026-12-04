"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "@/lib/firebase/auth-context";
import { useCaregiverContext } from "@/lib/caregivers/caregiver-context";
import { useLanguage } from "@/lib/i18n/language-context";
import { getClientAuthHeaders } from "@/lib/firebase/auth-headers";
import { getMedications, getSchedules } from "@/features/medications/actions";
import { getDoseLogs } from "@/features/dose-logs/actions";
import { getConfirmedLabResults } from "@/features/laboratory/actions";
import {
  buildGroundedChatResponse,
  type ChatCitation,
  type HealthChatContext,
  type HealthChatResponse,
} from "@/lib/ai/health-chatbot";
import {
  calculateAdherenceMetrics,
  generateDailySlots,
  getLocalDateString,
} from "@/lib/dates/timezone";

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
  citations?: ChatCitation[];
  suggestedFollowUps?: string[];
  disclaimer?: string;
  engine?: "GROUNDED_TEMPLATE" | "EXTERNAL_LLM";
}

const CHAT_SYNC_EVENT = "smart_med_health_chat_sync";

function getStorageKey(uid: string) {
  return `smart_med_chat_${uid || "guest"}`;
}

export function useHealthChat() {
  const { profile, isDemoUser } = useAuth();
  const { activePatientId, isCaregiverView, hasScope } = useCaregiverContext();
  const { language } = useLanguage();

  const targetUid = activePatientId || profile?.uid || "";

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isSending, setIsSending] = useState(false);
  const [contextLoading, setContextLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [contextData, setContextData] = useState<HealthChatContext>({
    medications: [],
    schedules: [],
    doseLogs: [],
    labResults: [],
    timeZone: profile?.timeZone,
  });

  // Load persisted messages for current patient
  useEffect(() => {
    if (!targetUid || typeof window === "undefined") return;
    const loadFromStorage = () => {
      try {
        const raw = sessionStorage.getItem(getStorageKey(targetUid));
        setMessages(raw ? (JSON.parse(raw) as ChatMessage[]) : []);
      } catch {
        setMessages([]);
      }
    };
    loadFromStorage();

    const onSync = (ev: Event) => {
      const custom = ev as CustomEvent<{ uid: string }>;
      if (custom.detail?.uid === targetUid) {
        loadFromStorage();
      }
    };
    window.addEventListener(CHAT_SYNC_EVENT, onSync);
    return () => window.removeEventListener(CHAT_SYNC_EVENT, onSync);
  }, [targetUid]);

  // Load clinical context grounded to the active patient & caregiver scopes
  const refreshContext = useCallback(async () => {
    if (!targetUid) return;
    setContextLoading(true);
    try {
      const canSchedule = !isCaregiverView || hasScope("VIEW_SCHEDULE");
      const canLogs = !isCaregiverView || hasScope("VIEW_DOSE_LOGS");
      const canLabs = !isCaregiverView || hasScope("VIEW_LAB_RESULTS");

      const [medications, schedules, doseLogs, labResults] = await Promise.all([
        canSchedule ? getMedications(targetUid) : Promise.resolve([]),
        canSchedule ? getSchedules(targetUid) : Promise.resolve([]),
        canLogs ? getDoseLogs(targetUid, 60) : Promise.resolve([]),
        canLabs ? getConfirmedLabResults(targetUid) : Promise.resolve([]),
      ]);

      setContextData({
        medications,
        schedules,
        doseLogs,
        labResults,
        timeZone: profile?.timeZone,
      });
    } catch {
      // Keep existing context on transient errors
    } finally {
      setContextLoading(false);
    }
  }, [targetUid, isCaregiverView, hasScope, profile?.timeZone]);

  useEffect(() => {
    refreshContext();
  }, [refreshContext]);

  const persistMessages = useCallback(
    (next: ChatMessage[]) => {
      setMessages(next);
      if (!targetUid || typeof window === "undefined") return;
      try {
        sessionStorage.setItem(getStorageKey(targetUid), JSON.stringify(next));
        window.dispatchEvent(
          new CustomEvent(CHAT_SYNC_EVENT, { detail: { uid: targetUid } })
        );
      } catch {
        // Ignore storage quota errors
      }
    },
    [targetUid]
  );

  const clearMessages = useCallback(() => {
    setError(null);
    persistMessages([]);
  }, [persistMessages]);

  const sendMessage = useCallback(
    async (rawText: string) => {
      const text = rawText.trim();
      if (!text || isSending) return;

      setError(null);
      const userMsg: ChatMessage = {
        id: `u_${Date.now()}`,
        role: "user",
        content: text,
        createdAt: new Date().toISOString(),
      };

      const withUser = [...messages, userMsg];
      persistMessages(withUser);
      setIsSending(true);

      try {
        const headers = await getClientAuthHeaders({
          "Content-Type": "application/json",
        });

        const res = await fetch("/api/ai/chat", {
          method: "POST",
          headers,
          body: JSON.stringify({
            message: text,
            lang: language,
            patientUserId: targetUid || undefined,
            history: messages.slice(-8).map((m) => ({
              role: m.role,
              content: m.content,
            })),
            context: contextData,
          }),
        });

        let data: HealthChatResponse;
        if (res.ok) {
          data = (await res.json()) as HealthChatResponse;
        } else if (res.status === 401 && isDemoUser) {
          // Seamless local grounded fallback when ALLOW_DEMO_API_TOKEN is disabled
          data = buildGroundedChatResponse(text, contextData, language);
        } else {
          const errPayload = await res.json().catch(() => ({}));
          throw new Error(
            errPayload.error ||
              (language === "ar"
                ? "تعذر الاتصال بالمساعد الصحي."
                : "Unable to reach the health assistant.")
          );
        }

        const assistantMsg: ChatMessage = {
          id: `a_${Date.now()}`,
          role: "assistant",
          content: data.reply,
          createdAt: new Date().toISOString(),
          citations: data.citations,
          suggestedFollowUps: data.suggestedFollowUps,
          disclaimer: data.disclaimer,
          engine: data.engine,
        };

        persistMessages([...withUser, assistantMsg]);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : language === "ar"
              ? "حدث خطأ غير متوقع."
              : "An unexpected error occurred."
        );
      } finally {
        setIsSending(false);
      }
    },
    [
      isSending,
      messages,
      persistMessages,
      language,
      targetUid,
      contextData,
      isDemoUser,
    ]
  );

  const summaryStats = useMemo(() => {
    const activeMedications = contextData.medications.filter(
      (m) => m.status === "ACTIVE"
    );
    const todayStr = getLocalDateString(new Date(), contextData.timeZone);
    const todaySlots = generateDailySlots(
      activeMedications,
      contextData.schedules,
      todayStr,
      contextData.doseLogs
    );
    const takenToday = todaySlots.filter((s) => s.status === "TAKEN").length;
    const totalLogs = contextData.doseLogs.length;
    const takenLogs = contextData.doseLogs.filter(
      (l) => l.status === "TAKEN"
    ).length;
    const skippedLogs = contextData.doseLogs.filter(
      (l) => l.status === "SKIPPED"
    ).length;
    const adherence = calculateAdherenceMetrics(
      totalLogs,
      takenLogs,
      skippedLogs
    );

    return {
      activeMedCount: activeMedications.length,
      todayTotalCount: todaySlots.length,
      todayTakenCount: takenToday,
      adherencePercentage: adherence.adherencePercentage,
      labResultCount: contextData.labResults.length,
      flaggedLabCount: contextData.labResults.filter((r) => r.isOutOfRange)
        .length,
    };
  }, [contextData]);

  const starterPrompts = useMemo(
    () =>
      language === "ar"
        ? [
            "ما هي جرعاتي اليوم؟",
            "ما هي نسبة التزامي بالأدوية؟",
            "لخّص أدويتي الحالية",
            "اشرح نتائج تحاليلي",
          ]
        : [
            "What are my doses today?",
            "How is my medication adherence?",
            "Summarize my active medications",
            "Explain my lab results",
          ],
    [language]
  );

  return {
    messages,
    isSending,
    contextLoading,
    error,
    summaryStats,
    starterPrompts,
    sendMessage,
    clearMessages,
    refreshContext,
  };
}
