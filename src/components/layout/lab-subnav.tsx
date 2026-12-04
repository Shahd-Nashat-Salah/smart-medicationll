"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { FileText, FlaskConical, LineChart } from "lucide-react";
import { useLanguage } from "@/lib/i18n/language-context";

/**
 * Shared segmented sub-navigation connecting Lab Reports, Confirmed Results,
 * and Longitudinal Biomarker Trends.
 */
export function LabSubNav() {
  const pathname = usePathname();
  const { t, isRTL } = useLanguage();

  const items = [
    {
      href: "/lab-reports",
      label: t("nav.labReports"),
      icon: FileText,
      active: pathname === "/lab-reports" || (pathname.startsWith("/lab-reports/") && pathname !== "/lab-reports/upload"),
    },
    {
      href: "/lab-results",
      label: t("nav.labResults"),
      icon: FlaskConical,
      active: pathname === "/lab-results",
    },
    {
      href: "/lab-results/trends",
      label: t("nav.labTrends"),
      icon: LineChart,
      active: pathname.startsWith("/lab-results/trends"),
    },
  ];

  return (
    <nav
      aria-label={isRTL ? "أقسام التحاليل المخبرية" : "Laboratory sections"}
      className="grid grid-cols-3 sm:inline-flex items-center p-0.5 bg-surface-elevated border border-hairline rounded-lg gap-0.5 w-full sm:w-auto max-w-full"
    >
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={item.active ? "page" : undefined}
            className={`inline-flex items-center justify-center sm:justify-start gap-1.5 px-2 sm:px-3 h-8 rounded-md text-[11px] xs:text-xs font-medium min-w-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary ${
              item.active
                ? "bg-surface-card text-label-primary font-semibold shadow-subtle"
                : "text-label-secondary hover:text-label-primary hover:bg-surface-card/60"
            }`}
          >
            <Icon className="w-3.5 h-3.5 flex-shrink-0" aria-hidden="true" />
            <span className="truncate">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
