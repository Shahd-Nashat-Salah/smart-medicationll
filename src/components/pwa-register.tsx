"use client";

import { useEffect, useState } from "react";
import { WifiOff, RefreshCw } from "lucide-react";
import { useLanguage } from "@/lib/i18n/language-context";

export function PwaRegister() {
  const { isRTL } = useLanguage();
  const [isOffline, setIsOffline] = useState(false);
  const [updateWaiting, setUpdateWaiting] = useState<ServiceWorkerRegistration | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;

    setIsOffline(!navigator.onLine);
    const goOffline = () => setIsOffline(true);
    const goOnline = () => setIsOffline(false);
    window.addEventListener("offline", goOffline);
    window.addEventListener("online", goOnline);

    if ("serviceWorker" in navigator) {
      const registerSw = () => {
        navigator.serviceWorker
          .register("/sw.js")
          .then((registration) => {
            if (registration.waiting) {
              setUpdateWaiting(registration);
            }
            registration.addEventListener("updatefound", () => {
              const installing = registration.installing;
              if (!installing) return;
              installing.addEventListener("statechange", () => {
                if (installing.state === "installed" && navigator.serviceWorker.controller) {
                  setUpdateWaiting(registration);
                }
              });
            });
          })
          .catch((error) => {
            console.warn("Service Worker registration failed:", error);
          });
      };

      if (document.readyState === "complete") {
        registerSw();
      } else {
        window.addEventListener("load", registerSw, { once: true });
      }
    }

    return () => {
      window.removeEventListener("offline", goOffline);
      window.removeEventListener("online", goOnline);
    };
  }, []);

  if (!isOffline && !updateWaiting) return null;

  return (
    <div className="sticky top-0 z-50 no-print">
      {isOffline && (
        <div
          role="status"
          className="bg-amber-800 text-white text-xs font-semibold px-4 py-2 flex items-center justify-center gap-2"
        >
          <WifiOff className="w-3.5 h-3.5 flex-shrink-0" aria-hidden="true" />
          <span>
            {isRTL
              ? "أنت تعمل الآن دون اتصال بالإنترنت — يتم حفظ التغييرات محلياً."
              : "You are offline. Cached medications and schedules remain available."}
          </span>
        </div>
      )}
      {updateWaiting && (
        <div
          role="status"
          className="bg-brand-deep text-white text-xs font-semibold px-4 py-2 flex items-center justify-center gap-3"
        >
          <span>
            {isRTL ? "يتوفر تحديث جديد للتطبيق." : "A newer version of SmartMed is ready."}
          </span>
          <button
            type="button"
            onClick={() => {
              updateWaiting.waiting?.postMessage({ type: "SKIP_WAITING" });
              window.location.reload();
            }}
            className="inline-flex items-center gap-1 underline font-medium h-7 px-2"
          >
            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{isRTL ? "تحديث الآن" : "Reload"}</span>
          </button>
        </div>
      )}
    </div>
  );
}
