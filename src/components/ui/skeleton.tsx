import React from "react";
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {}

export function Skeleton({ className, ...props }: SkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={twMerge(
        clsx(
          "animate-pulse motion-reduce:animate-none rounded-md bg-surface-elevated border border-hairline/40",
          className
        )
      )}
      {...props}
    />
  );
}

export function SkeletonCard({ rows = 2 }: { rows?: number }) {
  return (
    <div
      aria-hidden="true"
      className="rounded-lg border border-hairline bg-surface-card p-4 sm:p-5 space-y-3 shadow-card"
    >
      <div className="flex items-center justify-between gap-3">
        <Skeleton className="h-5 w-44" />
        <Skeleton className="h-6 w-20 rounded-sm" />
      </div>
      {Array.from({ length: rows }).map((_, i) => (
        <Skeleton key={i} className={clsx("h-4", i % 2 === 0 ? "w-5/6" : "w-2/3")} />
      ))}
    </div>
  );
}

export function SkeletonList({ count = 3 }: { count?: number }) {
  return (
    <div className="space-y-3" role="status" aria-label="Loading">
      {Array.from({ length: count }).map((_, idx) => (
        <SkeletonCard key={idx} />
      ))}
      <span className="sr-only">Loading...</span>
    </div>
  );
}

export function SkeletonAdherenceHub() {
  return (
    <div className="space-y-6" role="status" aria-label="Loading dashboard">
      <div className="rounded-lg border border-hairline bg-surface-card p-6 shadow-card flex flex-col md:flex-row items-start md:items-center gap-6">
        <Skeleton className="w-24 h-24 rounded-full flex-shrink-0" />
        <div className="flex-1 w-full space-y-3">
          <Skeleton className="h-6 w-56" />
          <Skeleton className="h-4 w-72 max-w-full" />
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-2">
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full col-span-2 sm:col-span-1" />
          </div>
        </div>
      </div>
      <SkeletonList count={3} />
    </div>
  );
}
