"use client";

import React from "react";
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { ChevronDown } from "lucide-react";

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  srOnlyLabel?: string;
  helperText?: string;
  error?: string;
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, label, srOnlyLabel, helperText, error, id, children, ...props }, ref) => {
    const generatedId = React.useId();
    const selectId = id || `select-${generatedId}`;

    return (
      <div className="w-full space-y-1.5">
        {label ? (
          <label
            htmlFor={selectId}
            className="block text-xs font-medium text-label-secondary"
          >
            {label}
          </label>
        ) : srOnlyLabel ? (
          <label htmlFor={selectId} className="sr-only">
            {srOnlyLabel}
          </label>
        ) : null}
        <div className="relative">
          <select
            id={selectId}
            ref={ref}
            className={twMerge(
              clsx(
                "w-full h-9 appearance-none rounded-lg border border-hairline hover:border-control/45 bg-surface-card ps-3 pe-9 text-[13px] sm:text-sm text-label-primary shadow-subtle transition-colors",
                "focus:border-accent-primary focus:outline-none focus:ring-2 focus:ring-accent-primary/20",
                "disabled:cursor-not-allowed disabled:bg-surface-elevated disabled:text-label-tertiary",
                error && "border-clinical-danger focus:border-clinical-danger focus:ring-clinical-danger/25",
                className
              )
            )}
            aria-invalid={error ? "true" : undefined}
            aria-describedby={
              error ? `${selectId}-error` : helperText ? `${selectId}-helper` : undefined
            }
            {...props}
          >
            {children}
          </select>
          <div
            className="pointer-events-none absolute inset-y-0 end-0 flex items-center pe-3.5 text-label-tertiary"
            aria-hidden="true"
          >
            <ChevronDown className="w-4 h-4" />
          </div>
        </div>
        {error ? (
          <p id={`${selectId}-error`} className="text-xs font-medium text-clinical-danger-text">
            {error}
          </p>
        ) : helperText ? (
          <p id={`${selectId}-helper`} className="text-xs text-label-tertiary">
            {helperText}
          </p>
        ) : null}
      </div>
    );
  }
);

Select.displayName = "Select";
