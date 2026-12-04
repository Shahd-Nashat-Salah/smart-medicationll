import React from "react";
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  srOnlyLabel?: string;
  helperText?: string;
  error?: string;
  leadingIcon?: React.ReactNode;
  trailingAction?: React.ReactNode;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  (
    {
      className,
      type = "text",
      label,
      srOnlyLabel,
      helperText,
      error,
      leadingIcon,
      trailingAction,
      id,
      ...props
    },
    ref
  ) => {
    const generatedId = React.useId();
    const inputId = id || `input-${generatedId}`;

    return (
      <div className="w-full space-y-1.5">
        {label ? (
          <label
            htmlFor={inputId}
            className="block text-xs font-medium text-label-secondary"
          >
            {label}
          </label>
        ) : srOnlyLabel ? (
          <label htmlFor={inputId} className="sr-only">
            {srOnlyLabel}
          </label>
        ) : null}

        <div className="relative flex items-center">
          {leadingIcon && (
            <span
              className="pointer-events-none absolute inset-y-0 start-0 flex items-center ps-3 text-label-tertiary"
              aria-hidden="true"
            >
              {leadingIcon}
            </span>
          )}
          <input
            type={type}
            id={inputId}
            ref={ref}
            className={twMerge(
              clsx(
                "w-full h-9 rounded-lg border border-hairline hover:border-control/45 bg-surface-card px-3 text-[13px] sm:text-sm text-label-primary shadow-subtle transition-colors",
                "placeholder:text-label-tertiary focus:border-accent-primary focus:outline-none focus:ring-2 focus:ring-accent-primary/20",
                "disabled:cursor-not-allowed disabled:bg-surface-elevated disabled:text-label-tertiary",
                leadingIcon && "ps-9",
                trailingAction && "pe-10",
                error && "border-clinical-danger focus:border-clinical-danger focus:ring-clinical-danger/25",
                className
              )
            )}
            aria-invalid={error ? "true" : undefined}
            aria-describedby={
              error ? `${inputId}-error` : helperText ? `${inputId}-helper` : undefined
            }
            {...props}
          />
          {trailingAction && (
            <div className="absolute inset-y-0 end-0 flex items-center pe-1">
              {trailingAction}
            </div>
          )}
        </div>

        {error ? (
          <p id={`${inputId}-error`} className="text-xs font-medium text-clinical-danger-text">
            {error}
          </p>
        ) : helperText ? (
          <p id={`${inputId}-helper`} className="text-xs text-label-tertiary">
            {helperText}
          </p>
        ) : null}
      </div>
    );
  }
);

Input.displayName = "Input";
