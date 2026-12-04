"use client";

import React, { createContext, useCallback, useContext, useRef, useState } from "react";
import { CheckCircle2, Info, AlertTriangle, AlertCircle, RotateCcw, X } from "lucide-react";
import { clsx } from "clsx";

export type ToastVariant = "success" | "info" | "warning" | "danger";

export interface ToastItem {
  id: string;
  message: string;
  variant: ToastVariant;
  undoLabel?: string;
  onUndo?: () => Promise<void> | void;
}

interface ToastOptions {
  message: string;
  variant?: ToastVariant;
  undoLabel?: string;
  onUndo?: () => Promise<void> | void;
  durationMs?: number;
}

interface ToastContextValue {
  showToast: (opts: ToastOptions) => void;
  dismissToast: (id: string) => void;
}

const ToastContext = createContext<ToastContextValue>({
  showToast: () => {},
  dismissToast: () => {},
});

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const timersRef = useRef<Record<string, number>>({});

  const dismissToast = useCallback((id: string) => {
    if (timersRef.current[id]) {
      window.clearTimeout(timersRef.current[id]);
      delete timersRef.current[id];
    }
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const showToast = useCallback(
    ({
      message,
      variant = "success",
      undoLabel,
      onUndo,
      durationMs = onUndo ? 8000 : 4500,
    }: ToastOptions) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-2), { id, message, variant, undoLabel, onUndo }]);
      timersRef.current[id] = window.setTimeout(() => {
        dismissToast(id);
      }, durationMs);
    },
    [dismissToast]
  );

  const iconFor = (variant: ToastVariant) => {
    if (variant === "success")
      return <CheckCircle2 className="w-4 h-4 text-clinical-success flex-shrink-0" aria-hidden="true" />;
    if (variant === "warning")
      return <AlertTriangle className="w-4 h-4 text-clinical-warning flex-shrink-0" aria-hidden="true" />;
    if (variant === "danger")
      return <AlertCircle className="w-4 h-4 text-clinical-danger flex-shrink-0" aria-hidden="true" />;
    return <Info className="w-4 h-4 text-clinical-info flex-shrink-0" aria-hidden="true" />;
  };

  return (
    <ToastContext.Provider value={{ showToast, dismissToast }}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="false"
        className="fixed bottom-4 end-4 z-40 flex flex-col gap-2.5 w-[calc(100vw-2rem)] sm:w-96 pointer-events-none no-print"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            role="status"
            className={clsx(
              "pointer-events-auto flex items-center justify-between gap-3 rounded-lg border border-hairline bg-surface-card px-4 py-3 text-xs sm:text-sm font-medium text-label-primary shadow-elevated anim-toast-enter"
            )}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              {iconFor(toast.variant)}
              <span className="truncate sm:whitespace-normal">{toast.message}</span>
            </div>
            <div className="flex items-center gap-1 flex-shrink-0">
              {toast.onUndo && (
                <button
                  type="button"
                  onClick={async () => {
                    const undoFn = toast.onUndo;
                    dismissToast(toast.id);
                    if (undoFn) await undoFn();
                  }}
                  className="inline-flex items-center gap-1 rounded-md px-2 h-7 text-xs font-semibold text-label-primary hover:bg-surface-elevated transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{toast.undoLabel || "Undo"}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                className="rounded-md h-7 w-7 text-label-tertiary hover:bg-surface-elevated hover:text-label-primary inline-flex items-center justify-center transition-colors"
                aria-label="Dismiss notification"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}
