"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Pill,
  CalendarDays,
  History,
  FileText,
  ClipboardCheck,
  LineChart,
  Users,
  Settings,
  ShieldCheck,
  Coins,
  Clock,
  MessageSquareText,
  X,
} from "lucide-react";
import { clsx } from "clsx";
import { useAuth } from "@/lib/firebase/auth-context";
import { useLanguage } from "@/lib/i18n/language-context";
import { useCaregiverContext } from "@/lib/caregivers/caregiver-context";
import { BrandLogo } from "@/components/ui/brand-logo";

interface NavItem {
  key: string;
  href: string;
  icon: React.ElementType;
  matchExact?: boolean;
}

interface NavGroup {
  groupKey: string;
  items: NavItem[];
}

const navGroups: NavGroup[] = [
  {
    groupKey: "nav.groupDailyCare",
    items: [
      { key: "nav.dashboard", href: "/dashboard", icon: LayoutDashboard, matchExact: true },
      { key: "nav.assistant", href: "/assistant", icon: MessageSquareText, matchExact: true },
      { key: "nav.medications", href: "/medications", icon: Pill },
      { key: "nav.schedules", href: "/schedules", icon: CalendarDays },
      { key: "nav.doseHistory", href: "/dose-history", icon: History },
      { key: "nav.costCompare", href: "/medications/cost-comparison", icon: Coins },
    ],
  },
  {
    groupKey: "nav.groupHealthRecords",
    items: [
      { key: "nav.timeline", href: "/timeline", icon: Clock },
      { key: "nav.labReports", href: "/lab-reports", icon: FileText },
      { key: "nav.labResults", href: "/lab-results", icon: ClipboardCheck, matchExact: true },
      { key: "nav.labTrends", href: "/lab-results/trends", icon: LineChart },
    ],
  },
  {
    groupKey: "nav.groupCoordination",
    items: [
      { key: "nav.caregivers", href: "/caregivers", icon: Users },
      { key: "nav.settings", href: "/settings", icon: Settings },
    ],
  },
];

interface SidebarProps {
  className?: string;
  onNavigate?: () => void;
  onCloseDrawer?: () => void;
}

export function Sidebar({ className, onNavigate, onCloseDrawer }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { isDemoUser, profile, signOut, signInAsDemo } = useAuth();
  const { dependentPatients, activePatientId, isCaregiverView, setSelectedPatientId } =
    useCaregiverContext();
  const { t, isRTL } = useLanguage();

  const checkActive = (item: NavItem) => {
    if (item.matchExact) return pathname === item.href;
    if (item.href === "/medications") {
      return (
        pathname === "/medications" ||
        (pathname.startsWith("/medications/") &&
          !pathname.startsWith("/medications/cost-comparison"))
      );
    }
    return pathname.startsWith(item.href);
  };

  return (
    <aside
      className={clsx(
        "flex flex-col w-64 max-w-[85vw] bg-surface-card text-label-primary min-h-screen border-e border-hairline shadow-subtle select-none overflow-y-auto transition-colors duration-150",
        className
      )}
      aria-label={t("nav.navigationDrawer")}
    >
      {/* Brand Lockup (Non-H1 chrome element so page content owns single H1) */}
      <div className="flex items-center justify-between gap-2 px-4 h-14 border-b border-hairline flex-shrink-0">
        <Link
          href="/dashboard"
          onClick={() => onNavigate?.()}
          className="flex items-center gap-2.5 min-w-0 rounded-md p-1 -m-1 hover:bg-surface-elevated/60 transition-colors"
        >
          <BrandLogo size="sm" />
          <div className="min-w-0">
            <span className="block font-semibold text-sm leading-tight tracking-tight text-label-primary truncate">
              {t("common.appName")}
            </span>
            <span className="block text-[11px] text-label-tertiary font-medium truncate">
              {t("common.appTagline")}
            </span>
          </div>
        </Link>

        {onCloseDrawer && (
          <button
            type="button"
            onClick={onCloseDrawer}
            className="lg:hidden h-8 w-8 rounded-md text-label-secondary hover:bg-surface-elevated hover:text-label-primary flex items-center justify-center flex-shrink-0"
            aria-label={t("common.close")}
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Mobile/Tablet Quick Persona & Patient Switcher (visible inside drawer under lg:) */}
      {(isDemoUser || dependentPatients.length > 0) && (
        <div className="lg:hidden mx-3 mt-3 p-2.5 rounded-md bg-surface-subtle border border-hairline space-y-2 flex-shrink-0">
          {isDemoUser && (
            <div className="grid grid-cols-2 gap-1 bg-surface-elevated p-1 rounded-md border border-hairline">
              <button
                type="button"
                onClick={() => {
                  signInAsDemo("PATIENT");
                  onNavigate?.();
                }}
                className={clsx(
                  "px-2 h-8 rounded-md text-xs font-medium transition-colors",
                  profile?.role === "PATIENT"
                    ? "bg-surface-card text-label-primary shadow-subtle font-semibold"
                    : "text-label-secondary"
                )}
              >
                {t("nav.patientView")}
              </button>
              <button
                type="button"
                onClick={() => {
                  signInAsDemo("CAREGIVER");
                  onNavigate?.();
                }}
                className={clsx(
                  "px-2 h-8 rounded-md text-xs font-medium transition-colors",
                  profile?.role === "CAREGIVER"
                    ? "bg-surface-card text-label-primary shadow-subtle font-semibold"
                    : "text-label-secondary"
                )}
              >
                {t("nav.caregiverView")}
              </button>
            </div>
          )}

          {dependentPatients.length > 0 && (
            <div>
              <label
                htmlFor="drawer-patient-switch"
                className="block text-xs font-medium text-label-secondary mb-1"
              >
                {isRTL ? "نطاق العرض السريري" : "Active Clinical Context"}
              </label>
              <select
                id="drawer-patient-switch"
                value={isCaregiverView ? activePatientId : profile?.uid || ""}
                onChange={(e) => {
                  const next = e.target.value;
                  setSelectedPatientId(next === profile?.uid ? null : next);
                  onNavigate?.();
                }}
                className="w-full h-9 px-3 rounded-lg border border-hairline bg-surface-card text-xs font-medium text-label-primary"
              >
                {profile?.role !== "CAREGIVER" && (
                  <option value={profile?.uid || ""}>
                    {t("nav.myHealth")} ({profile?.displayName})
                  </option>
                )}
                {dependentPatients.map((dep) => (
                  <option key={dep.id} value={dep.patientUserId}>
                    {t("nav.caregiverPrefix")}: {dep.patientName}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      )}

      {/* Demo Persona Banner */}
      {isDemoUser && (
        <div className="mx-3 mt-3 p-3 rounded-md bg-clinical-warning-subtle border border-clinical-warning-border flex flex-col gap-2 text-xs text-clinical-warning-text flex-shrink-0">
          <div className="flex items-center gap-1.5 font-bold">
            <ShieldCheck className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
            <span>{isRTL ? "وضع التجربة التوضيحية" : "Demo Preview Mode"}</span>
          </div>
          <p className="text-xs opacity-90 leading-snug">
            {isRTL
              ? "بيانات افتراضية غير متصلة بحسابك السحابي."
              : "Browsing sample data in guest sandbox."}
          </p>
          <button
            type="button"
            onClick={async () => {
              await signOut();
              onNavigate?.();
              router.push("/login");
            }}
            className="w-full h-8 px-2.5 rounded-md bg-amber-700 hover:bg-amber-800 text-white font-medium text-xs text-center transition-colors"
          >
            {isRTL ? "الخروج وتسجيل الدخول" : "Exit Demo & Sign In"}
          </button>
        </div>
      )}

      {/* Grouped Nav List */}
      <nav className="flex-1 px-2.5 py-3.5 space-y-4" aria-label={t("nav.navigationDrawer")}>
        {navGroups.map((group) => {
          const groupItems =
            group.groupKey === "nav.groupCoordination" && profile?.role === "ADMIN"
              ? [...group.items, { key: "nav.admin", href: "/admin", icon: ShieldCheck }]
              : group.items;

          return (
          <div key={group.groupKey} className="space-y-0.5">
            <p className="px-2.5 text-[11px] font-medium uppercase tracking-wider text-label-tertiary mb-1">
              {t(group.groupKey)}
            </p>
            {groupItems.map((item) => {
              const isActive = checkActive(item);
              const Icon = item.icon;
              return (
                <Link
                  key={item.key}
                  href={item.href}
                  onClick={() => onNavigate?.()}
                  className={clsx(
                    "flex items-center gap-2.5 px-2.5 h-9 rounded-lg text-[13px] transition-colors duration-150",
                    isActive
                      ? "bg-surface-elevated text-label-primary font-semibold"
                      : "text-label-secondary font-medium hover:bg-surface-elevated/60 hover:text-label-primary"
                  )}
                  aria-current={isActive ? "page" : undefined}
                >
                  <Icon
                    className={clsx(
                      "w-4 h-4 flex-shrink-0 transition-colors",
                      isActive ? "text-label-primary" : "text-label-tertiary"
                    )}
                    aria-hidden="true"
                  />
                  <span className="truncate">{t(item.key)}</span>
                </Link>
              );
            })}
          </div>
          );
        })}
      </nav>

      {/* Footnote Compliance Statement */}
      <div className="p-3.5 border-t border-hairline text-[11px] text-label-tertiary leading-relaxed flex-shrink-0">
        <p className="font-medium text-label-secondary mb-0.5">
          {isRTL ? "منصة تنظيم ومتابعة" : "Non-Diagnostic Companion"}
        </p>
        <p>
          {isRTL
            ? "لتنظيم وتذكير الأدوية. استشر طبيبك دائماً قبل تعديل الجرعات."
            : "Adherence organization tool. Always consult your physician before altering prescriptions."}
        </p>
      </div>
    </aside>
  );
}
