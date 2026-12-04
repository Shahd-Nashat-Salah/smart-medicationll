import React from "react";
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: "default" | "muted" | "highlight" | "bordered";
}

export function Card({
  className,
  variant = "default",
  children,
  ...props
}: CardProps) {
  const variantStyles = {
    default: "bg-surface-card border border-hairline shadow-card",
    muted: "bg-surface-subtle border border-hairline",
    highlight: "bg-accent-tint/70 border border-accent-border shadow-card",
    bordered: "bg-surface-card border border-control shadow-subtle",
  };

  return (
    <div
      className={twMerge(
        clsx("rounded-lg p-4 sm:p-5 md:p-6 transition-colors duration-150", variantStyles[variant], className)
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardHeader({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={twMerge(clsx("mb-4 flex flex-col space-y-1.5", className))} {...props}>
      {children}
    </div>
  );
}

export interface CardTitleProps extends React.HTMLAttributes<HTMLHeadingElement> {
  as?: "h1" | "h2" | "h3" | "h4" | "div";
}

export function CardTitle({
  as: Component = "h3",
  className,
  children,
  ...props
}: CardTitleProps) {
  return (
    <Component
      className={twMerge(
        clsx("text-[15px] font-semibold tracking-tight text-label-primary", className)
      )}
      {...props}
    >
      {children}
    </Component>
  );
}

export function CardDescription({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p
      className={twMerge(clsx("text-xs sm:text-sm text-label-secondary leading-relaxed", className))}
      {...props}
    >
      {children}
    </p>
  );
}

export function CardContent({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={twMerge(clsx("space-y-4", className))} {...props}>
      {children}
    </div>
  );
}

export function CardFooter({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={twMerge(
        clsx("mt-5 flex items-center justify-between border-t border-hairline pt-4", className)
      )}
      {...props}
    >
      {children}
    </div>
  );
}
