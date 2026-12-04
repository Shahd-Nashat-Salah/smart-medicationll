import React from "react";
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "outline" | "danger" | "ghost" | "success" | "warning";
  size?: "sm" | "md" | "lg";
  isLoading?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = "primary",
      size = "md",
      isLoading = false,
      disabled,
      children,
      type = "button",
      ...props
    },
    ref
  ) => {
    const baseStyles =
      "inline-flex items-center justify-center font-medium rounded-lg transition-all duration-150 ease-out select-none whitespace-nowrap active:scale-[0.98] disabled:opacity-45 disabled:cursor-not-allowed disabled:active:scale-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900/75 dark:focus-visible:ring-slate-200 focus-visible:ring-offset-2";

    const sizeStyles = {
      sm: "h-8 px-2.5 text-xs gap-1.5 rounded-md",
      md: "h-9 px-3.5 text-[13px] gap-1.5 rounded-lg",
      lg: "h-10 px-5 text-sm gap-2 rounded-lg",
    };

    // High-contrast Obsidian / Ivory button hierarchy across Daylight, Warm, Dark
    const variantStyles = {
      primary:
        "bg-accent-primary hover:bg-accent-primary-hover text-accent-on-primary shadow-[0_1px_2px_rgba(0,0,0,0.08),inset_0_1px_0_rgba(255,255,255,0.14)] dark:shadow-[0_1px_2px_rgba(0,0,0,0.35),inset_0_1px_0_rgba(255,255,255,0.45)] border border-accent-primary",
      secondary:
        "bg-surface-elevated text-label-primary hover:bg-surface-elevated/80 border border-hairline",
      outline:
        "border border-hairline bg-surface-card text-label-primary hover:bg-surface-elevated hover:border-control/40 shadow-subtle",
      danger:
        "bg-red-700 hover:bg-red-800 text-white shadow-subtle border border-red-700 dark:bg-red-600 dark:hover:bg-red-500 dark:border-red-500",
      ghost:
        "bg-transparent text-label-secondary hover:bg-surface-elevated hover:text-label-primary",
      success:
        "bg-emerald-700 hover:bg-emerald-800 text-white shadow-subtle border border-emerald-700 dark:bg-emerald-600 dark:hover:bg-emerald-500 dark:border-emerald-500",
      warning:
        "bg-amber-700 hover:bg-amber-800 text-white shadow-subtle border border-amber-700 dark:bg-amber-600 dark:hover:bg-amber-500 dark:border-amber-500",
    };

    return (
      <button
        ref={ref}
        type={type}
        disabled={disabled || isLoading}
        aria-busy={isLoading || undefined}
        className={twMerge(clsx(baseStyles, sizeStyles[size], variantStyles[variant], className))}
        {...props}
      >
        {isLoading && (
          <svg
            className="animate-spin motion-reduce:animate-none h-4 w-4 text-current flex-shrink-0"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            />
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8v8H4z"
            />
          </svg>
        )}
        {children}
      </button>
    );
  }
);

Button.displayName = "Button";
