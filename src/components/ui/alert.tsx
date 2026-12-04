import React from "react";
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { AlertCircle, CheckCircle2, Info, AlertTriangle } from "lucide-react";

export interface AlertProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: "info" | "success" | "warning" | "danger";
  title?: string;
}

export function Alert({
  className,
  variant = "info",
  title,
  children,
  role,
  ...props
}: AlertProps) {
  const icons = {
    info: <Info className="h-5 w-5 text-clinical-info flex-shrink-0 mt-0.5" aria-hidden="true" />,
    success: (
      <CheckCircle2 className="h-5 w-5 text-clinical-success flex-shrink-0 mt-0.5" aria-hidden="true" />
    ),
    warning: (
      <AlertTriangle className="h-5 w-5 text-clinical-warning flex-shrink-0 mt-0.5" aria-hidden="true" />
    ),
    danger: (
      <AlertCircle className="h-5 w-5 text-clinical-danger flex-shrink-0 mt-0.5" aria-hidden="true" />
    ),
  };

  const variantStyles = {
    info: "bg-clinical-info-subtle border-clinical-info-border text-clinical-info-text",
    success: "bg-clinical-success-subtle border-clinical-success-border text-clinical-success-text",
    warning: "bg-clinical-warning-subtle border-clinical-warning-border text-clinical-warning-text",
    danger: "bg-clinical-danger-subtle border-clinical-danger-border text-clinical-danger-text",
  };

  // Reserve intrusive role="alert" exclusively for danger/urgent notices; use non-interrupting roles otherwise
  const resolvedRole = role ?? (variant === "danger" ? "alert" : variant === "info" ? "region" : "status");

  return (
    <div
      role={resolvedRole}
      className={twMerge(
        clsx(
          "flex items-start gap-3 rounded-lg border p-3.5 sm:p-4 text-xs sm:text-sm leading-relaxed",
          variantStyles[variant],
          className
        )
      )}
      {...props}
    >
      {icons[variant]}
      <div className="flex-1 min-w-0 break-words">
        {title && <p className="font-bold mb-0.5">{title}</p>}
        <div className="text-xs sm:text-sm">{children}</div>
      </div>
    </div>
  );
}
