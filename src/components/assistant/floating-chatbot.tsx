"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Headset,
  MessageSquareText,
  X,
  Maximize2,
  Trash2,
} from "lucide-react";
import { useLanguage } from "@/lib/i18n/language-context";
import { useCaregiverContext } from "@/lib/caregivers/caregiver-context";
import { useHealthChat } from "@/features/assistant/use-health-chat";
import { ChatPanel } from "@/components/assistant/chat-panel";

export function FloatingChatbot() {
  const pathname = usePathname();
  const { isRTL } = useLanguage();
  const { activePatientName, isCaregiverView } = useCaregiverContext();
  const [isOpen, setIsOpen] = useState(false);
  const [showGreeting, setShowGreeting] = useState(true);

  const {
    messages,
    isSending,
    error,
    starterPrompts,
    sendMessage,
    clearMessages,
  } = useHealthChat();

  // Close popover on Escape key
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen]);

  // Do not render floating launcher on the dedicated full-page assistant route
  if (pathname === "/assistant") {
    return null;
  }

  return (
    <div className="fixed bottom-4 end-4 sm:bottom-6 sm:end-6 z-40 flex flex-col items-end gap-3">
      {isOpen && (
        <section
          role="dialog"
          aria-modal="false"
          aria-label={isRTL ? "المساعد الصحي" : "Health Assistant"}
          className="w-[calc(100vw-2rem)] sm:w-[390px] h-[520px] max-h-[78vh] rounded-2xl border border-hairline bg-surface-card shadow-2xl flex flex-col overflow-hidden anim-fade-in"
        >
          {/* Widget Header */}
          <header className="px-4 py-3 border-b border-hairline bg-surface-elevated flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-accent-tint border border-accent-primary/20 flex items-center justify-center text-accent-primary shrink-0">
                <MessageSquareText className="w-4 h-4" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <h2 className="text-sm font-bold text-label-primary truncate">
                  {isRTL ? "المساعد الصحي" : "Health Assistant"}
                </h2>
                <p className="text-[11px] text-label-tertiary truncate">
                  {isCaregiverView && activePatientName
                    ? isRTL
                      ? `متابعة: ${activePatientName}`
                      : `Viewing: ${activePatientName}`
                    : isRTL
                      ? "مرتبط بسجلاتك الطبية"
                      : "Grounded in your records"}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={clearMessages}
                  title={isRTL ? "مسح المحادثة" : "Clear chat"}
                  aria-label={isRTL ? "مسح المحادثة" : "Clear chat"}
                  className="p-2 rounded-lg text-label-tertiary hover:text-label-primary hover:bg-surface-card transition-colors"
                >
                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                </button>
              )}
              <Link
                href="/assistant"
                onClick={() => setIsOpen(false)}
                title={isRTL ? "فتح في صفحة كاملة" : "Open full page"}
                aria-label={isRTL ? "فتح في صفحة كاملة" : "Open full page"}
                className="p-2 rounded-lg text-label-tertiary hover:text-label-primary hover:bg-surface-card transition-colors"
              >
                <Maximize2 className="w-4 h-4" aria-hidden="true" />
              </Link>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                title={isRTL ? "إغلاق" : "Close"}
                aria-label={isRTL ? "إغلاق" : "Close"}
                className="p-2 rounded-lg text-label-tertiary hover:text-label-primary hover:bg-surface-card transition-colors"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </header>

          {/* Chat Body */}
          <div className="flex-1 min-h-0">
            <ChatPanel
              messages={messages}
              isSending={isSending}
              error={error}
              starterPrompts={starterPrompts}
              onSend={sendMessage}
              onClear={clearMessages}
              compact
            />
          </div>
        </section>
      )}

      {/* Greeting Pop-up Bubble + Circular Headset Launcher */}
      <div className="flex items-center gap-2.5">
        {!isOpen && showGreeting && (
          <div className="flex items-center gap-1.5 rounded-2xl rounded-ee-xs border border-hairline bg-surface-card px-3.5 py-2 shadow-lg anim-fade-in">
            <button
              type="button"
              onClick={() => {
                setIsOpen(true);
                setShowGreeting(false);
              }}
              className="text-xs sm:text-sm font-semibold text-label-primary hover:text-accent-primary transition-colors text-start"
            >
              {isRTL ? "أقدر أساعدك ازاي؟" : "How can I help you?"}
            </button>
            <button
              type="button"
              onClick={() => setShowGreeting(false)}
              aria-label={isRTL ? "إخفاء الرسالة" : "Dismiss greeting"}
              className="p-0.5 rounded-full text-label-tertiary hover:text-label-primary transition-colors"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={() => {
            setIsOpen((v) => !v);
            setShowGreeting(false);
          }}
          aria-expanded={isOpen}
          aria-label={
            isOpen
              ? isRTL
                ? "إغلاق المساعد الصحي"
                : "Close Health Assistant"
              : isRTL
                ? "فتح المساعد الصحي"
                : "Open Health Assistant"
          }
          className="w-14 h-14 rounded-full bg-accent-primary hover:bg-accent-primary-hover text-accent-on-primary border border-accent-primary shadow-lg active:scale-[0.97] transition-all flex items-center justify-center focus:outline-none focus:ring-2 focus:ring-accent-primary/50"
        >
          {isOpen ? (
            <X className="w-6 h-6" aria-hidden="true" />
          ) : (
            <Headset className="w-6 h-6" aria-hidden="true" />
          )}
        </button>
      </div>
    </div>
  );
}
