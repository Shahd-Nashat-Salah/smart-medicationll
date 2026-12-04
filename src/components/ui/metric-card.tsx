import React from "react";
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export interface MetricCardProps extends React.HTMLAttributes<HTMLDivElement> {
  icon?: React.ElementType;
  title: string;
  value: React.ReactNode;
  subtitle?: string;
  badge?: React.ReactNode;
  tone?: "default" | "accent" | "success" | "warning" | "danger";
  compact?: boolean;
}

export function MetricCard({
  className,
  icon: Icon,
  title,
  value,
  subtitle,
  badge,
  tone = "default",
  compact = false,
  ...props
}: MetricCardProps) {
  const toneBorder = {
    default: "border-hairline",
    accent: "border-accent-border bg-accent-tint/30",
    success: "border-clinical-success-border bg-clinical-success-subtle/30",
    warning: "border-clinical-warning-border bg-clinical-warning-subtle/30",
    danger: "border-clinical-danger-border bg-clinical-danger-subtle/30",
  }[tone];

  return (
    <div
      className={twMerge(
        clsx(
          "rounded-lg border bg-surface-card shadow-card transition-colors min-w-0",
          compact ? "p-3 sm:p-3.5" : "p-4 sm:p-5",
          toneBorder,
          className
        )
      )}
      {...props}
    >
      <div className="flex items-start justify-between gap-2 mb-1 min-w-0">
        <span className="text-xs font-medium text-label-tertiary leading-snug break-words min-w-0">
          {title}
        </span>
        {Icon && (
          <Icon className="w-4 h-4 text-label-tertiary flex-shrink-0" aria-hidden="true" />
        )}
      </div>

      <div className="flex items-baseline flex-wrap gap-2">
        <div
          className={clsx(
            "font-semibold tracking-[-0.02em] text-label-primary tabular-numbers",
            compact ? "text-lg sm:text-xl" : "text-xl sm:text-2xl"
          )}
        >
          {value}
        </div>
        {badge}
      </div>

      {subtitle && (
        <p className="mt-1 text-xs text-label-tertiary leading-snug break-words">{subtitle}</p>
      )}
    </div>
  );
}
