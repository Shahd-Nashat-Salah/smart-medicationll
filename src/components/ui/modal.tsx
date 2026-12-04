"use client";

import React, { useEffect, useId, useRef } from "react";
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { X } from "lucide-react";

export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  className?: string;
  size?: "sm" | "md" | "lg";
  preventAccidentalDismiss?: boolean;
  closeLabel?: string;
}

export function Modal({
  isOpen,
  onClose,
  title,
  description,
  children,
  className,
  size = "md",
  preventAccidentalDismiss = false,
  closeLabel = "Close dialog",
}: ModalProps) {
  const uid = useId();
  const titleId = `modal-title-${uid}`;
  const descId = `modal-desc-${uid}`;
  const panelRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    previousFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    // Focus the first form/actionable field inside content, or fallback to dialog container
    const timer = window.setTimeout(() => {
      const panel = panelRef.current;
      if (!panel) return;
      const bodyArea = panel.querySelector<HTMLElement>("[data-modal-body]");
      const preferredTarget = bodyArea?.querySelector<HTMLElement>(
        'input:not([disabled]), select:not([disabled]), textarea:not([disabled]), button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])'
      );
      if (preferredTarget) {
        preferredTarget.focus();
      } else {
        panel.focus();
      }
    }, 10);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        // Allow native <select> popups to handle Escape first if active
        const activeTag = document.activeElement?.tagName;
        if (activeTag === "SELECT") return;
        e.preventDefault();
        onClose();
        return;
      }

      if (e.key === "Tab" && panelRef.current) {
        const focusables = Array.from(
          panelRef.current.querySelectorAll<HTMLElement>(
            'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
          )
        ).filter((el) => el.offsetParent !== null || el === document.activeElement);

        if (focusables.length === 0) {
          e.preventDefault();
          panelRef.current.focus();
          return;
        }

        const first = focusables[0];
        const last = focusables[focusables.length - 1];

        if (e.shiftKey) {
          if (document.activeElement === first || document.activeElement === panelRef.current) {
            e.preventDefault();
            last.focus();
          }
        } else {
          if (document.activeElement === last) {
            e.preventDefault();
            first.focus();
          }
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = prevOverflow;
      previousFocusRef.current?.focus();
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const sizeClass = {
    sm: "max-w-md",
    md: "max-w-lg",
    lg: "max-w-2xl",
  }[size];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 md:p-6 bg-slate-950/60 backdrop-blur-xs anim-fade-in overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      aria-describedby={description ? descId : undefined}
      onClick={() => {
        if (!preventAccidentalDismiss) onClose();
      }}
    >
      <div
        ref={panelRef}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        className={twMerge(
          clsx(
            "relative w-full max-h-[92vh] flex flex-col rounded-t-xl sm:rounded-xl bg-surface-card border border-hairline p-4 sm:p-6 shadow-dialog anim-modal-enter overflow-hidden focus:outline-none",
            sizeClass,
            className
          )
        )}
      >
        {/* Modal Header */}
        <div className="flex items-start justify-between border-b border-hairline pb-3 flex-shrink-0 gap-3">
          <div className="min-w-0 flex-1">
            <h2
              id={titleId}
              className="text-base font-semibold tracking-tight text-label-primary break-words"
            >
              {title}
            </h2>
            {description && (
              <p
                id={descId}
                className="mt-0.5 text-xs text-label-secondary leading-relaxed"
              >
                {description}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md h-8 w-8 text-label-tertiary hover:bg-surface-elevated hover:text-label-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary flex items-center justify-center flex-shrink-0 transition-colors"
            aria-label={closeLabel}
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Modal Content */}
        <div data-modal-body className="mt-4 overflow-y-auto flex-1 pe-1 -me-1">
          {children}
        </div>
      </div>
    </div>
  );
}
