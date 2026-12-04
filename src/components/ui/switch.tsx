"use client";

import React, { useId } from "react";
import { clsx } from "clsx";

export interface SwitchProps {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  label: string;
  description?: string;
  disabled?: boolean;
  id?: string;
  className?: string;
}

/**
 * Accessible clinical toggle row (`role="switch"`) with >=44px full-row tap region
 * and compliant >=3:1 unchecked track border contrast across all lighting modes.
 */
export function Switch({
  checked,
  onCheckedChange,
  label,
  description,
  disabled = false,
  id,
  className = "",
}: SwitchProps) {
  const generatedId = useId();
  const switchId = id || `switch-${generatedId}`;
  const labelId = `${switchId}-label`;
  const descId = `${switchId}-desc`;

  return (
    <div
      className={clsx(
        "flex items-center justify-between gap-4 rounded-lg border border-hairline bg-surface-card p-3.5 sm:p-4 min-h-[56px] transition-colors",
        !disabled && "hover:bg-surface-elevated/40",
        disabled && "opacity-55",
        className
      )}
    >
      <label
        id={labelId}
        htmlFor={switchId}
        className={clsx("flex-1 min-w-0 space-y-0.5 select-none", !disabled && "cursor-pointer")}
      >
        <span className="block text-sm font-semibold text-label-primary">{label}</span>
        {description && (
          <span id={descId} className="block text-xs text-label-secondary leading-relaxed">
            {description}
          </span>
        )}
      </label>

      <button
        id={switchId}
        type="button"
        role="switch"
        aria-checked={checked}
        aria-labelledby={labelId}
        aria-describedby={description ? descId : undefined}
        disabled={disabled}
        onClick={() => onCheckedChange(!checked)}
        className="relative inline-flex min-h-[32px] min-w-[44px] flex-shrink-0 items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary focus-visible:ring-offset-2"
      >
        <span
          aria-hidden="true"
          className={clsx(
            "relative inline-flex h-6 w-11 items-center rounded-full border transition-colors duration-150",
            checked
              ? "bg-accent-primary border-accent-primary"
              : "bg-surface-elevated border-hairline"
          )}
        >
          <span
            className={clsx(
              "pointer-events-none inline-block h-4 w-4 transform rounded-full shadow-subtle transition-transform duration-150",
              checked
                ? "bg-accent-on-primary ltr:translate-x-5 rtl:-translate-x-5"
                : "bg-surface-card border border-control/40 ltr:translate-x-1 rtl:-translate-x-1"
            )}
          />
        </span>
      </button>
    </div>
  );
}
