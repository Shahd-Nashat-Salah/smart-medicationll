"use client";

import React, { useState, useRef, useEffect } from "react";
import { Sun, Moon, Flame, Monitor, Check } from "lucide-react";
import { useTheme, LightingMode } from "@/lib/theme/theme-context";
import { useLanguage } from "@/lib/i18n/language-context";

interface LightingControlProps {
  className?: string;
  variant?: "icon-only" | "compact" | "full";
}

export function LightingControl({
  className = "",
  variant = "icon-only",
}: LightingControlProps) {
  const { lightingMode, resolvedTheme, setLightingMode } = useTheme();
  const { t, isRTL } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const options: {
    mode: LightingMode;
    label: string;
    description: string;
    icon: React.ElementType;
    swatchBg: string;
    swatchCard: string;
    swatchInk: string;
  }[] = [
    {
      mode: "light",
      label: t("common.daylight"),
      description: t("common.lightingDaylightDesc"),
      icon: Sun,
      swatchBg: "bg-[#f8fafc]",
      swatchCard: "bg-white border-[#e2e8f0]",
      swatchInk: "bg-[#0f766e]",
    },
    {
      mode: "warm",
      label: t("common.warm"),
      description: t("common.lightingWarmDesc"),
      icon: Flame,
      swatchBg: "bg-[#f7f3ea]",
      swatchCard: "bg-[#fffdf8] border-[#e4dac7]",
      swatchInk: "bg-[#b45309]",
    },
    {
      mode: "dark",
      label: t("common.dark"),
      description: t("common.lightingDarkDesc"),
      icon: Moon,
      swatchBg: "bg-[#090d16]",
      swatchCard: "bg-[#111827] border-[#334155]",
      swatchInk: "bg-[#2dd4bf]",
    },
    {
      mode: "system",
      label: t("common.system"),
      description: t("common.lightingSystemDesc"),
      icon: Monitor,
      swatchBg: "bg-gradient-to-r from-[#f8fafc] to-[#090d16]",
      swatchCard: "bg-white/80 border-[#cbd5e1]",
      swatchInk: "bg-[#0f766e]",
    },
  ];

  // Close dropdown on outside click
  useEffect(() => {
    if (!isOpen) return;
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isOpen]);

  // Menu keyboard navigation & Escape focus return
  useEffect(() => {
    if (!isOpen) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        setIsOpen(false);
        triggerRef.current?.focus();
        return;
      }
      const items = Array.from(
        menuRef.current?.querySelectorAll<HTMLButtonElement>('[role="menuitemradio"]') || []
      );
      if (items.length === 0) return;
      const idx = items.indexOf(document.activeElement as HTMLButtonElement);
      if (event.key === "ArrowDown") {
        event.preventDefault();
        items[(idx + 1) % items.length]?.focus();
      } else if (event.key === "ArrowUp") {
        event.preventDefault();
        items[(idx - 1 + items.length) % items.length]?.focus();
      } else if (event.key === "Home") {
        event.preventDefault();
        items[0]?.focus();
      } else if (event.key === "End") {
        event.preventDefault();
        items[items.length - 1]?.focus();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  // Full inline Settings radio card matrix
  if (variant === "full") {
    return (
      <div
        role="radiogroup"
        aria-label={t("common.lightingTitle")}
        className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 ${className}`}
      >
        {options.map((option) => {
          const Icon = option.icon;
          const isSelected = lightingMode === option.mode;
          return (
            <button
              key={option.mode}
              type="button"
              role="radio"
              aria-checked={isSelected}
              onClick={() => setLightingMode(option.mode)}
              className={`group flex flex-col items-start text-start p-3.5 rounded-lg border transition-all min-h-[108px] ${
                isSelected
                  ? "border-accent-primary bg-accent-tint/50 ring-1 ring-accent-primary shadow-card"
                  : "border-hairline bg-surface-card hover:border-control hover:bg-surface-elevated/40"
              }`}
            >
              <div
                className={`w-full h-11 rounded-sm p-2 mb-3 border border-hairline/70 flex items-center justify-between ${option.swatchBg}`}
                aria-hidden="true"
              >
                <div className={`px-2 py-1 rounded-sm border flex items-center gap-1.5 ${option.swatchCard}`}>
                  <span className={`w-2 h-2 rounded-full ${option.swatchInk}`} />
                  <span className="w-8 h-1.5 rounded-full bg-current opacity-25" />
                </div>
                {isSelected && (
                  <span className="w-5 h-5 rounded-full bg-accent-primary text-accent-on-primary flex items-center justify-center">
                    <Check className="w-3 h-3" />
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2 font-semibold text-sm text-label-primary">
                <Icon className="w-4 h-4 text-accent-primary flex-shrink-0" aria-hidden="true" />
                <span>{option.label}</span>
              </div>
              <p className="mt-1 text-xs text-label-secondary leading-snug">
                {option.description}
              </p>
            </button>
          );
        })}
      </div>
    );
  }

  const CurrentIconComponent =
    lightingMode === "system"
      ? Monitor
      : resolvedTheme === "dark"
      ? Moon
      : resolvedTheme === "warm"
      ? Flame
      : Sun;

  const shortModeLabel =
    lightingMode === "system"
      ? isRTL
        ? "تلقائي"
        : "Auto"
      : lightingMode === "warm"
      ? isRTL
        ? "دافئ"
        : "Warm"
      : lightingMode === "dark"
      ? isRTL
        ? "داكن"
        : "Dark"
      : isRTL
      ? "نهاري"
      : "Light";

  const ariaLabel = `${t("common.lightingTitle")}: ${
    options.find((o) => o.mode === lightingMode)?.label || t("common.system")
  }`;

  return (
    <div className={`relative inline-block text-start ${className}`} ref={containerRef}>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center justify-center gap-1.5 h-8 px-2.5 rounded-md border border-hairline bg-surface-card text-label-primary hover:bg-surface-elevated hover:border-control/40 transition-colors shadow-subtle"
        aria-label={ariaLabel}
        aria-expanded={isOpen}
        aria-haspopup="menu"
        title={ariaLabel}
      >
        <CurrentIconComponent className="w-3.5 h-3.5 text-label-secondary flex-shrink-0" aria-hidden="true" />
        {variant === "compact" && (
          <span className="text-xs font-medium hidden sm:inline whitespace-nowrap">
            {shortModeLabel}
          </span>
        )}
      </button>

      {isOpen && (
        <div
          ref={menuRef}
          role="menu"
          aria-label={t("common.lightingTitle")}
          className="absolute end-0 mt-2 w-72 max-w-[calc(100vw-24px)] rounded-lg bg-surface-card border border-hairline shadow-dialog py-1.5 z-50 anim-modal-enter"
        >
          <div className="px-3.5 py-2 border-b border-hairline text-start">
            <p className="text-xs font-semibold text-label-primary">
              {t("common.lightingTitle")}
            </p>
            <p className="text-xs text-label-secondary">{t("common.lightingSubtitle")}</p>
          </div>

          <div className="p-1.5 space-y-1">
            {options.map((option) => {
              const Icon = option.icon;
              const isSelected = lightingMode === option.mode;

              return (
                <button
                  key={option.mode}
                  type="button"
                  role="menuitemradio"
                  aria-checked={isSelected}
                  onClick={() => {
                    setLightingMode(option.mode);
                    setIsOpen(false);
                    triggerRef.current?.focus();
                  }}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-md text-start transition-colors ${
                    isSelected
                      ? "bg-surface-elevated text-label-primary font-semibold"
                      : "text-label-primary hover:bg-surface-elevated/70"
                  }`}
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <Icon
                      className="w-4 h-4 flex-shrink-0 mt-0.5 text-label-secondary"
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold">{option.label}</div>
                      <div className="text-[11px] text-label-secondary leading-snug">
                        {option.description}
                      </div>
                    </div>
                  </div>
                  {isSelected && (
                    <Check
                      className="w-3.5 h-3.5 text-label-primary flex-shrink-0 ms-2"
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
