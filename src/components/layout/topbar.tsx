"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/lib/firebase/auth-context";
import { useCaregiverContext } from "@/lib/caregivers/caregiver-context";
import { useLanguage } from "@/lib/i18n/language-context";
import { Button } from "@/components/ui/button";
import {
  Bell,
  LogOut,
  Globe,
  UserCheck,
  Menu,
  X,
  Users,
  CheckCheck,
} from "lucide-react";
import { BrandLogo } from "@/components/ui/brand-logo";
import { LightingControl } from "@/components/ui/lighting-control";
import { LanguageToggle } from "@/components/ui/language-toggle";

interface TopbarProps {
  onToggleMobileMenu?: () => void;
  isMobileMenuOpen?: boolean;
  menuButtonRef?: React.RefObject<HTMLButtonElement>;
}

export function Topbar({
  onToggleMobileMenu,
  isMobileMenuOpen,
  menuButtonRef,
}: TopbarProps) {
  const { profile, signOut, signInAsDemo, isDemoUser } = useAuth();
  const {
    activePatientId,
    dependentPatients,
    setSelectedPatientId,
    notifications,
    unreadCount,
    markAsRead,
    isCaregiverView,
  } = useCaregiverContext();
  const { t, isRTL } = useLanguage();
  const router = useRouter();
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);
  const bellRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!notifOpen) return;
    const onMouseDown = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setNotifOpen(false);
        bellRef.current?.focus();
      }
    };
    document.addEventListener("mousedown", onMouseDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onMouseDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [notifOpen]);

  const handleSignOut = async () => {
    setIsLoggingOut(true);
    try {
      await signOut();
      router.push("/login");
    } finally {
      setIsLoggingOut(false);
    }
  };

  const handleMarkAllRead = async () => {
    const unread = notifications.filter((n) => !n.read);
    await Promise.all(unread.map((n) => markAsRead(n.id)));
  };

  const activeTimeZone =
    profile?.timeZone ||
    (typeof Intl !== "undefined" ? Intl.DateTimeFormat().resolvedOptions().timeZone : "UTC") ||
    "UTC";

  return (
    <header className="h-14 border-b border-hairline bg-surface-card/95 backdrop-blur-md px-3 sm:px-5 lg:px-7 flex items-center justify-between gap-2 sticky top-0 z-30 select-none transition-colors duration-150 no-print">
      {/* Start: Mobile/Tablet Drawer Toggle, Brand Mark (< lg), Timezone Badge */}
      <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
        {onToggleMobileMenu && (
          <button
            ref={menuButtonRef}
            type="button"
            onClick={onToggleMobileMenu}
            className="lg:hidden h-8 w-8 rounded-md text-label-primary hover:bg-surface-elevated active:scale-95 transition-all flex items-center justify-center flex-shrink-0"
            aria-label={t("nav.navigationDrawer")}
            aria-expanded={isMobileMenuOpen}
          >
            {isMobileMenuOpen ? (
              <X className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Menu className="w-4 h-4" aria-hidden="true" />
            )}
          </button>
        )}

        {/* Brand Identity visible in mobile/tablet header when Sidebar is collapsed */}
        <Link
          href="/dashboard"
          className="lg:hidden inline-flex items-center gap-2 h-8 rounded-md px-0.5"
        >
          <BrandLogo size="xs" />
          <span className="font-semibold text-sm text-label-primary truncate hidden sm:inline">
            {t("common.appName")}
          </span>
        </Link>

        {/* Timezone Pill */}
        <div
          className="hidden xl:flex items-center gap-1.5 h-8 px-2.5 rounded-md bg-surface-subtle border border-hairline text-xs text-label-secondary min-w-0 max-w-[200px]"
          title={activeTimeZone}
        >
          <Globe className="w-3.5 h-3.5 text-label-tertiary flex-shrink-0" aria-hidden="true" />
          <span className="font-medium text-label-primary truncate">{activeTimeZone}</span>
        </div>
      </div>

      {/* End: Switchers, Notifications, Appearance, Identity, Sign Out */}
      <div className="flex items-center gap-1.5 flex-shrink-0">
        {/* Demo Persona Switcher */}
        {isDemoUser && (
          <div className="hidden lg:flex items-center gap-0.5 bg-surface-elevated p-0.5 rounded-lg text-xs border border-hairline">
            <button
              type="button"
              onClick={() => signInAsDemo("PATIENT")}
              className={`px-2.5 h-7 rounded-md font-medium transition-all whitespace-nowrap ${
                profile?.role === "PATIENT"
                  ? "bg-surface-card text-label-primary shadow-subtle font-semibold"
                  : "text-label-secondary hover:text-label-primary"
              }`}
            >
              {t("nav.patientView")}
            </button>
            <button
              type="button"
              onClick={() => signInAsDemo("CAREGIVER")}
              className={`px-2.5 h-7 rounded-md font-medium transition-all whitespace-nowrap ${
                profile?.role === "CAREGIVER"
                  ? "bg-surface-card text-label-primary shadow-subtle font-semibold"
                  : "text-label-secondary hover:text-label-primary"
              }`}
            >
              {t("nav.caregiverView")}
            </button>
          </div>
        )}

        {/* Dependent Patient Switcher */}
        {dependentPatients.length > 0 && (
          <div className="hidden sm:flex items-center gap-1.5 bg-surface-elevated px-2.5 h-8 rounded-md border border-hairline text-xs">
            <Users className="w-3.5 h-3.5 text-label-secondary flex-shrink-0" aria-hidden="true" />
            <select
              aria-label={isRTL ? "اختيار ملف المريض" : "Select patient portal"}
              value={isCaregiverView ? activePatientId : profile?.uid || ""}
              onChange={(e) => {
                const next = e.target.value;
                setSelectedPatientId(next === profile?.uid ? null : next);
              }}
              className="bg-transparent text-xs font-medium text-label-primary focus:outline-none py-1 max-w-[130px] lg:max-w-[165px]"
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

        {/* Notifications Bell Popover */}
        <div className="relative" ref={notifRef}>
          <button
            ref={bellRef}
            type="button"
            onClick={() => setNotifOpen((v) => !v)}
            className="relative h-8 w-8 rounded-md border border-hairline bg-surface-card text-label-secondary hover:text-label-primary hover:bg-surface-elevated hover:border-control/40 inline-flex items-center justify-center transition-colors shadow-subtle"
            aria-label={`${t("nav.notifications")}${unreadCount > 0 ? ` (${unreadCount})` : ""}`}
            aria-expanded={notifOpen}
            aria-haspopup="dialog"
          >
            <Bell className="w-3.5 h-3.5" aria-hidden="true" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -end-1 min-w-[16px] h-[16px] px-1 rounded-full bg-red-600 text-white text-[10px] font-semibold flex items-center justify-center tabular-numbers shadow-subtle">
                {unreadCount > 9 ? "9+" : unreadCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <div
              role="dialog"
              aria-label={t("nav.notifications")}
              className="fixed sm:absolute inset-x-3 sm:inset-x-auto sm:end-0 top-[62px] sm:top-full sm:mt-2 sm:w-80 rounded-lg border border-hairline bg-surface-card shadow-dialog z-50 overflow-hidden anim-modal-enter"
            >
              <div className="px-3.5 py-2 border-b border-hairline flex items-center justify-between gap-2 bg-surface-subtle">
                <span className="text-xs font-semibold text-label-primary">
                  {t("nav.notifications")} ({unreadCount} {t("nav.unreadCount")})
                </span>
                <div className="flex items-center gap-1">
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={handleMarkAllRead}
                      className="inline-flex items-center gap-1 px-2 h-7 rounded text-xs font-medium text-label-primary hover:bg-surface-elevated"
                    >
                      <CheckCheck className="w-3.5 h-3.5" aria-hidden="true" />
                      <span className="sr-only sm:not-sr-only">{t("nav.markAllRead")}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setNotifOpen(false);
                      bellRef.current?.focus();
                    }}
                    className="h-7 w-7 rounded-md text-label-secondary hover:bg-surface-elevated hover:text-label-primary inline-flex items-center justify-center"
                    aria-label={t("common.close")}
                  >
                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div className="max-h-72 overflow-y-auto divide-y divide-hairline">
                {notifications.length === 0 ? (
                  <p className="p-6 text-xs text-label-secondary text-center">
                    {t("nav.noNotifications")}
                  </p>
                ) : (
                  notifications.slice(0, 8).map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      onClick={async () => {
                        await markAsRead(n.id);
                        setNotifOpen(false);
                        if (n.actionUrl) router.push(n.actionUrl);
                      }}
                      className={`w-full text-start p-3 text-xs transition-colors hover:bg-surface-elevated/60 ${
                        n.read
                          ? "bg-surface-card text-label-secondary"
                          : "bg-surface-elevated/50 text-label-primary"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-label-primary">{n.title}</span>
                        {!n.read && (
                          <span
                            className="w-2 h-2 rounded-full bg-label-primary flex-shrink-0"
                            aria-hidden="true"
                          />
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-label-secondary leading-relaxed">
                        {n.message}
                      </p>
                      <p className="mt-1 text-[11px] text-label-tertiary tabular-numbers">
                        <bdi dir="ltr">{new Date(n.createdAt).toLocaleString()}</bdi>
                      </p>
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* Language Toggle */}
        <LanguageToggle variant="compact" className="xl:hidden" />
        <LanguageToggle variant="button" className="hidden xl:inline-flex" />

        {/* Lighting Controller */}
        <LightingControl variant="icon-only" className="xl:hidden" />
        <LightingControl variant="compact" className="hidden xl:inline-block" />

        {/* Interactive Profile Link */}
        <Link
          href="/settings/profile"
          className="hidden sm:inline-flex items-center gap-1.5 text-xs text-label-primary font-medium h-8 px-2.5 rounded-md bg-surface-card hover:bg-surface-elevated border border-hairline hover:border-control/40 transition-colors shadow-subtle"
          title={profile?.displayName || t("nav.demoPersona")}
        >
          <UserCheck className="w-3.5 h-3.5 text-label-secondary flex-shrink-0" aria-hidden="true" />
          <span className="hidden xl:inline-block max-w-[140px] truncate">
            {(profile?.displayName || t("nav.demoPersona")).split(" (")[0]}
          </span>
        </Link>

        {/* Sign Out Button */}
        <Button
          variant="outline"
          size="sm"
          onClick={handleSignOut}
          isLoading={isLoggingOut}
          className="h-8 px-2.5 xl:px-3 gap-1.5 flex-shrink-0"
          aria-label={t("nav.signOut")}
          title={t("nav.signOut")}
        >
          <LogOut className="w-3.5 h-3.5 text-label-secondary" aria-hidden="true" />
          <span className="hidden xl:inline whitespace-nowrap">{t("nav.signOut")}</span>
        </Button>
      </div>
    </header>
  );
}
