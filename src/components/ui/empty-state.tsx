import React from "react";
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export interface EmptyStateProps extends React.HTMLAttributes<HTMLDivElement> {
  icon?: React.ElementType;
  title: string;
  description?: string;
  action?: React.ReactNode;
  as?: "h1" | "h2" | "h3" | "h4";
  size?: "default" | "compact";
}

export function EmptyState({
  className,
  icon: Icon,
  title,
  description,
  action,
  as: Heading = "h2",
  size = "default",
  ...props
}: EmptyStateProps) {
  return (
    <div
      className={twMerge(
        clsx(
          "flex flex-col items-center justify-center text-center",
          size === "compact" ? "p-6 sm:p-8" : "p-8 sm:p-12",
          className
        )
      )}
      {...props}
    >
      {Icon && (
        <div
          className={clsx(
            "rounded-lg bg-surface-elevated text-label-secondary flex items-center justify-center border border-hairline",
            size === "compact" ? "w-10 h-10 mb-3" : "w-12 h-12 mb-3.5"
          )}
          aria-hidden="true"
        >
          <Icon className={size === "compact" ? "w-5 h-5" : "w-6 h-6"} />
        </div>
      )}
      <Heading className="text-sm sm:text-[15px] font-semibold text-label-primary mb-1">
        {title}
      </Heading>
      {description && (
        <p className="text-xs sm:text-sm text-label-secondary max-w-md leading-relaxed mb-4">
          {description}
        </p>
      )}
      {action && <div className="mt-1">{action}</div>}
    </div>
  );
}
