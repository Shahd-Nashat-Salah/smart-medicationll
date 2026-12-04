import React from "react";
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: "default" | "success" | "warning" | "danger" | "info" | "outline";
  icon?: React.ReactNode;
}

export function Badge({
  className,
  variant = "default",
  icon,
  children,
  ...props
}: BadgeProps) {
  const variantStyles = {
    default: "bg-surface-elevated text-label-secondary border-hairline",
    success: "bg-clinical-success-subtle text-clinical-success-text border-clinical-success-border",
    warning: "bg-clinical-warning-subtle text-clinical-warning-text border-clinical-warning-border",
    danger: "bg-clinical-danger-subtle text-clinical-danger-text border-clinical-danger-border",
    info: "bg-clinical-info-subtle text-clinical-info-text border-clinical-info-border",
    outline: "bg-transparent text-label-primary border-control",
  };

  return (
    <span
      className={twMerge(
        clsx(
          "inline-flex items-center gap-1.5 rounded-sm border px-2.5 py-0.5 text-xs font-semibold tracking-wide",
          variantStyles[variant],
          className
        )
      )}
      {...props}
    >
      {icon && (
        <span className="flex-shrink-0" aria-hidden="true">
          {icon}
        </span>
      )}
      {children}
    </span>
  );
}
