"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Sidebar } from "./sidebar";
import { Topbar } from "./topbar";
import { PublicUtilityHeader } from "./onboarding-shell";
import { useAuth } from "@/lib/firebase/auth-context";
import { useLanguage } from "@/lib/i18n/language-context";
import { FloatingChatbot } from "@/components/assistant/floating-chatbot";

export function DashboardLayout({
  children,
  allowUnauthenticated = false,
}: {
  children: React.ReactNode;
  allowUnauthenticated?: boolean;
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { user, profile, loading } = useAuth();
  const { t } = useLanguage();
  const router = useRouter();
  const drawerRef = useRef<HTMLDivElement>(null);
  const triggerButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!allowUnauthenticated && !loading && !user && !profile) {
      router.replace("/login");
    }
  }, [allowUnauthenticated, loading, user, profile, router]);

  // Accessible mobile/tablet drawer focus trap, Escape dismiss, and focus restoration
  useEffect(() => {
    if (!mobileMenuOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const focusTimer = window.setTimeout(() => {
      const firstFocusable = drawerRef.current?.querySelector<HTMLElement>(
        'a[href], button:not([disabled]), select:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])'
      );
      firstFocusable?.focus();
    }, 15);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setMobileMenuOpen(false);
        return;
      }

      if (e.key === "Tab" && drawerRef.current) {
        const focusables = Array.from(
          drawerRef.current.querySelectorAll<HTMLElement>(
            'a[href], button:not([disabled]), select:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])'
          )
        ).filter((el) => el.offsetParent !== null);
        if (focusables.length === 0) return;

        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    const triggerEl = triggerButtonRef.current;
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = prevOverflow;
      triggerEl?.focus();
    };
  }, [mobileMenuOpen]);

  // Signed-out invite / unauthenticated route gets clean minimal shell (never exposes app nav or Sign Out)
  if (allowUnauthenticated && !loading && !user && !profile) {
    return (
      <div className="min-h-screen flex flex-col bg-surface-canvas text-label-primary font-sans">
        <PublicUtilityHeader backHref="/" showBrand />
        <main className="flex-1 p-4 sm:p-6 md:p-8 max-w-4xl mx-auto w-full min-w-0">
          {children}
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex bg-surface-canvas text-label-primary font-sans transition-colors duration-150">
      {/* Desktop Persistent Sidebar (lg: 1024px+ prevents tablet 768px squeezing) */}
      <Sidebar className="hidden lg:flex fixed inset-y-0 start-0 z-20 lg:w-60 xl:w-64" />

      {/* Mobile & Tablet Accessible Slide-over Navigation Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs lg:hidden anim-fade-in"
          role="dialog"
          aria-modal="true"
          aria-label={t("nav.navigationDrawer")}
          onClick={() => setMobileMenuOpen(false)}
        >
          <div
            ref={drawerRef}
            className="fixed inset-y-0 start-0 w-72 max-w-[85vw] h-full z-50 anim-drawer-enter"
            onClick={(e) => e.stopPropagation()}
          >
            <Sidebar
              onNavigate={() => setMobileMenuOpen(false)}
              onCloseDrawer={() => setMobileMenuOpen(false)}
            />
          </div>
        </div>
      )}

      {/* Main Workspace Area */}
      <div className="flex-1 lg:ps-60 xl:ps-64 flex flex-col min-w-0 w-full overflow-x-clip">
        <Topbar
          menuButtonRef={triggerButtonRef}
          onToggleMobileMenu={() => setMobileMenuOpen((v) => !v)}
          isMobileMenuOpen={mobileMenuOpen}
        />
        <main className="flex-1 p-3.5 sm:p-5 md:p-6 lg:p-8 max-w-[1360px] mx-auto w-full min-w-0">
          {children}
        </main>
      </div>

      {/* Persistent Grounded Health Chatbot Widget */}
      <FloatingChatbot />
    </div>
  );
}
