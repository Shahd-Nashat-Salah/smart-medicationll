"use client";

import React, { useRef } from "react";
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export interface TabsListProps extends React.HTMLAttributes<HTMLDivElement> {}

export function TabsList({ className, children, ...props }: TabsListProps) {
  const listRef = useRef<HTMLDivElement>(null);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const isRtl = typeof document !== "undefined" && document.documentElement.dir === "rtl";
    const tabs = Array.from(
      listRef.current?.querySelectorAll<HTMLButtonElement>('[role="tab"]:not([disabled])') || []
    );
    if (tabs.length === 0) return;

    const currentIdx = tabs.indexOf(document.activeElement as HTMLButtonElement);
    if (currentIdx === -1) return;

    const forwardKey = isRtl ? "ArrowLeft" : "ArrowRight";
    const backwardKey = isRtl ? "ArrowRight" : "ArrowLeft";

    let nextIdx: number | null = null;
    if (e.key === forwardKey) nextIdx = (currentIdx + 1) % tabs.length;
    else if (e.key === backwardKey) nextIdx = (currentIdx - 1 + tabs.length) % tabs.length;
    else if (e.key === "Home") nextIdx = 0;
    else if (e.key === "End") nextIdx = tabs.length - 1;

    if (nextIdx !== null) {
      e.preventDefault();
      tabs[nextIdx]?.focus();
      tabs[nextIdx]?.click();
    }
  };

  return (
    <div
      ref={listRef}
      role="tablist"
      onKeyDown={handleKeyDown}
      className={twMerge(
        clsx(
          "inline-flex flex-wrap sm:flex-nowrap items-center gap-1 p-1 rounded-md bg-surface-elevated text-label-secondary border border-hairline max-w-full overflow-x-auto touch-scroll",
          className
        )
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export interface TabsTriggerProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  active?: boolean;
  count?: number;
}

export function TabsTrigger({
  className,
  active = false,
  count,
  children,
  ...props
}: TabsTriggerProps) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      tabIndex={active ? 0 : -1}
      className={twMerge(
        clsx(
          "inline-flex items-center justify-center gap-1.5 h-8 px-3 text-xs sm:text-[13px] font-medium rounded-sm transition-all duration-150 whitespace-nowrap",
          active
            ? "bg-surface-card text-label-primary shadow-subtle font-semibold"
            : "text-label-secondary hover:text-label-primary",
          className
        )
      )}
      {...props}
    >
      <span>{children}</span>
      {typeof count === "number" && (
        <span
          className={clsx(
            "inline-flex items-center justify-center px-1.5 py-0.5 rounded-sm text-xs tabular-numbers",
            active ? "bg-accent-tint text-accent-primary" : "bg-surface-card/80 text-label-tertiary"
          )}
        >
          {count}
        </span>
      )}
    </button>
  );
}
