"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Send,
  Trash2,
  MessageSquareText,
  Pill,
  ClipboardCheck,
  Clock,
  ShieldCheck,
} from "lucide-react";
import { clsx } from "clsx";
import { useLanguage } from "@/lib/i18n/language-context";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { ChatCitation } from "@/lib/ai/health-chatbot";
import type { ChatMessage } from "@/features/assistant/use-health-chat";

interface ChatPanelProps {
  messages: ChatMessage[];
  isSending: boolean;
  error: string | null;
  starterPrompts: string[];
  onSend: (text: string) => Promise<void> | void;
  onClear: () => void;
  compact?: boolean;
}

function CitationIcon({ kind }: { kind: ChatCitation["kind"] }) {
  if (kind === "MEDICATION") {
    return <Pill className="w-3 h-3 shrink-0" aria-hidden="true" />;
  }
  if (kind === "LAB_RESULT") {
    return <ClipboardCheck className="w-3 h-3 shrink-0" aria-hidden="true" />;
  }
  return <Clock className="w-3 h-3 shrink-0" aria-hidden="true" />;
}

export function ChatPanel({
  messages,
  isSending,
  error,
  starterPrompts,
  onSend,
  onClear,
  compact = false,
}: ChatPanelProps) {
  const { isRTL } = useLanguage();
  const [input, setInput] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [messages, isSending]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isSending) return;
    const text = input;
    setInput("");
    await onSend(text);
  };

  return (
    <div className="flex flex-col h-full min-h-0">
      {/* Scrollable Message Thread */}
      <div
        ref={scrollRef}
        className={clsx(
          "flex-1 overflow-y-auto space-y-3.5",
          compact ? "p-3.5" : "p-4 sm:p-6"
        )}
        aria-live="polite"
      >
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center text-center py-6 px-3 space-y-4">
            <div className="w-11 h-11 rounded-xl bg-accent-tint border border-accent-primary/20 flex items-center justify-center text-accent-primary">
              <MessageSquareText className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="space-y-1 max-w-sm">
              <p className="text-sm font-semibold text-label-primary">
                {isRTL
                  ? "المساعد الصحي الموثّق"
                  : "Grounded Clinical Assistant"}
              </p>
              <p className="text-xs text-label-secondary leading-relaxed">
                {isRTL
                  ? "اسألني عن جرعاتك اليوم، أدويتك النشطة، نسبة التزامك، أو نتائج تحاليلك المعتمدة."
                  : "Ask about today's doses, active medications, adherence rate, or verified lab results."}
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1 max-w-md">
              {starterPrompts.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => onSend(prompt)}
                  disabled={isSending}
                  className="text-xs font-medium px-3 py-2 rounded-lg border border-hairline bg-surface-elevated hover:bg-surface-card hover:border-accent-primary/40 text-label-primary transition-colors text-start"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((msg) => {
            const isUser = msg.role === "user";
            return (
              <div
                key={msg.id}
                className={clsx(
                  "flex flex-col gap-1.5",
                  isUser ? "items-end" : "items-start"
                )}
              >
                <div
                  className={clsx(
                    "max-w-[88%] rounded-xl px-3.5 py-2.5 text-xs sm:text-sm leading-relaxed whitespace-pre-line",
                    isUser
                      ? "bg-accent-primary text-accent-on-primary rounded-ee-xs"
                      : "bg-surface-elevated border border-hairline text-label-primary rounded-es-xs"
                  )}
                >
                  {msg.content}
                </div>

                {/* Citations */}
                {!isUser && msg.citations && msg.citations.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 max-w-[92%]">
                    {msg.citations.map((cit) => (
                      <Badge
                        key={cit.id}
                        variant={
                          cit.status === "DANGER"
                            ? "danger"
                            : cit.status === "WARNING"
                              ? "warning"
                              : cit.status === "NORMAL"
                                ? "success"
                                : "outline"
                        }
                        className="gap-1 py-0.5 text-[11px] font-medium"
                      >
                        <CitationIcon kind={cit.kind} />
                        <span>{cit.title}</span>
                      </Badge>
                    ))}
                  </div>
                )}

                {/* Follow-up suggestions (only on the latest assistant message) */}
                {!isUser &&
                  msg.id === messages[messages.length - 1]?.id &&
                  msg.suggestedFollowUps &&
                  msg.suggestedFollowUps.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1 max-w-[92%]">
                      {msg.suggestedFollowUps.map((q) => (
                        <button
                          key={q}
                          type="button"
                          onClick={() => onSend(q)}
                          disabled={isSending}
                          className="text-[11px] font-medium px-2.5 py-1 rounded-md border border-hairline bg-surface-card hover:border-accent-primary/40 text-label-secondary hover:text-label-primary transition-colors"
                        >
                          {q}
                        </button>
                      ))}
                    </div>
                  )}

                {!isUser && msg.disclaimer && (
                  <p className="text-[10px] text-label-tertiary flex items-center gap-1 max-w-[92%]">
                    <ShieldCheck className="w-3 h-3 shrink-0" aria-hidden="true" />
                    <span>{msg.disclaimer}</span>
                  </p>
                )}
              </div>
            );
          })
        )}

        {isSending && (
          <div className="flex items-start">
            <div className="px-3.5 py-2.5 rounded-xl rounded-es-xs bg-surface-elevated border border-hairline text-xs text-label-secondary">
              {isRTL ? "جارٍ تجهيز الإجابة..." : "Preparing grounded response..."}
            </div>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="p-2.5 rounded-lg border border-red-500/30 bg-red-500/10 text-xs text-red-600 dark:text-red-400"
          >
            {error}
          </div>
        )}
      </div>

      {/* Composer Bar */}
      <form
        onSubmit={handleSubmit}
        className={clsx(
          "border-t border-hairline bg-surface-card flex items-center gap-2 shrink-0",
          compact ? "p-3" : "p-3.5 sm:p-4"
        )}
      >
        {messages.length > 0 && !compact && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onClear}
            title={isRTL ? "مسح المحادثة" : "Clear conversation"}
            aria-label={isRTL ? "مسح المحادثة" : "Clear conversation"}
            className="shrink-0 text-label-tertiary hover:text-label-primary"
          >
            <Trash2 className="w-4 h-4" aria-hidden="true" />
          </Button>
        )}
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={
            isRTL
              ? "اكتب سؤالك عن أدويتك أو تحاليلك..."
              : "Ask about your medications, doses, or labs..."
          }
          aria-label={
            isRTL ? "اكتب سؤالك للمساعد الصحي" : "Ask the health assistant"
          }
          className="flex-1 min-w-0 h-10 px-3.5 rounded-lg border border-hairline bg-surface-elevated text-sm text-label-primary placeholder:text-label-tertiary focus:outline-none focus:ring-2 focus:ring-accent-primary/40"
          disabled={isSending}
        />
        <Button
          type="submit"
          variant="primary"
          size="sm"
          isLoading={isSending}
          disabled={!input.trim()}
          aria-label={isRTL ? "إرسال" : "Send"}
          className="h-10 px-3.5 shrink-0 gap-1.5"
        >
          <Send className="w-4 h-4" aria-hidden="true" />
          {!compact && <span>{isRTL ? "إرسال" : "Send"}</span>}
        </Button>
      </form>
    </div>
  );
}
