"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/lib/firebase/auth-context";
import { useLanguage } from "@/lib/i18n/language-context";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Alert } from "@/components/ui/alert";
import { SkeletonCard } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/toast";
import { Bell, ArrowLeft } from "lucide-react";
import {
  getNotificationPreferences,
  saveNotificationPreferences,
} from "@/features/settings/actions";
import { getClientAuthHeaders } from "@/lib/firebase/auth-headers";

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export default function NotificationSettingsPage() {
  const { profile } = useAuth();
  const { t, isRTL } = useLanguage();
  const { showToast } = useToast();

  const [enableInApp, setEnableInApp] = useState(true);
  const [enableWebPush, setEnableWebPush] = useState(false);
  const [leadMinutes, setLeadMinutes] = useState(15);
  const [missedEscalationMinutes, setMissedEscalationMinutes] = useState(60);
  const [notifyCaregiverOnMissed, setNotifyCaregiverOnMissed] = useState(true);
  const [privacyMaskContent, setPrivacyMaskContent] = useState(false);
  const [quietHoursStart, setQuietHoursStart] = useState("22:00");
  const [quietHoursEnd, setQuietHoursEnd] = useState("07:00");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [pushMessage, setPushMessage] = useState<string | null>(null);
  const [browserPermission, setBrowserPermission] = useState<NotificationPermission | "unsupported">("default");

  useEffect(() => {
    if (typeof window !== "undefined" && "Notification" in window) {
      setBrowserPermission(Notification.permission);
    } else {
      setBrowserPermission("unsupported");
    }
  }, []);

  useEffect(() => {
    if (!profile?.uid) return;
    setLoading(true);
    getNotificationPreferences(profile.uid)
      .then((prefs) => {
        setEnableInApp(prefs.enableInApp);
        setEnableWebPush(prefs.enableWebPush);
        setLeadMinutes(prefs.reminderLeadMinutes);
        setMissedEscalationMinutes(prefs.missedDoseEscalationMinutes);
        setNotifyCaregiverOnMissed(prefs.notifyCaregiverOnMissed);
        setPrivacyMaskContent(Boolean(prefs.privacyMaskContent));
        if (prefs.quietHoursStart) setQuietHoursStart(prefs.quietHoursStart);
        if (prefs.quietHoursEnd) setQuietHoursEnd(prefs.quietHoursEnd);
      })
      .finally(() => setLoading(false));
  }, [profile?.uid]);

  const requestBrowserPermission = async (): Promise<boolean> => {
    setPushMessage(null);
    if (typeof window === "undefined" || !("Notification" in window)) {
      setBrowserPermission("unsupported");
      return false;
    }
    const perm = await Notification.requestPermission();
    setBrowserPermission(perm);
    if (perm !== "granted") {
      setEnableWebPush(false);
      setPushMessage(
        isRTL
          ? "تم رفض إذن إشعارات المتصفح أو تجاهله. ستستمر التنبيهات داخل التطبيق."
          : "Browser notification permission was denied or dismissed. Using in-app alerts."
      );
      return false;
    }
    try {
      const keyRes = await fetch("/api/notifications/subscribe");
      const keyData = keyRes.ok ? await keyRes.json() : null;
      if (keyData?.vapidPublicKey && "serviceWorker" in navigator) {
        const reg = await navigator.serviceWorker.ready;
        const sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(keyData.vapidPublicKey) as BufferSource,
        });
        const headers = await getClientAuthHeaders({ "Content-Type": "application/json" });
        await fetch("/api/notifications/subscribe", {
          method: "POST",
          headers,
          body: JSON.stringify({ subscription: sub.toJSON() }),
        });
      }
    } catch {
      // VAPID key or PushManager unavailable; retain in-app reminder notification
    }

    new Notification("SmartMed", {
      body: isRTL
        ? "تم تفعيل إشعارات تذكير الأدوية في هذا المتصفح."
        : "Medication reminder alerts are now enabled in this browser.",
    });
    return true;
  };

  const handleToggleWebPush = async (checked: boolean) => {
    if (checked && typeof window !== "undefined" && "Notification" in window) {
      const ok = await requestBrowserPermission();
      if (!ok) return;
    } else if (!checked) {
      try {
        const headers = await getClientAuthHeaders();
        await fetch("/api/notifications/subscribe", { method: "DELETE", headers });
      } catch {
        // Ignore network errors when clearing push subscription
      }
    }
    setEnableWebPush(checked);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile?.uid) return;
    setSaving(true);
    try {
      await saveNotificationPreferences(profile.uid, {
        enableInApp,
        enableWebPush,
        reminderLeadMinutes: leadMinutes,
        missedDoseEscalationMinutes: missedEscalationMinutes,
        notifyCaregiverOnMissed,
        privacyMaskContent,
        quietHoursStart,
        quietHoursEnd,
      });
      setSaved(true);
      showToast({ message: t("notifications.savedToast"), variant: "success" });
      setTimeout(() => setSaved(false), 3000);
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="max-w-2xl mx-auto space-y-6 w-full min-w-0">
        <Link
          href="/settings"
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-label-secondary hover:text-label-primary min-h-[24px] py-1"
        >
          <ArrowLeft className="w-4 h-4 rtl:rotate-180" aria-hidden="true" />
          <span>{t("common.back")}</span>
        </Link>

        <Card>
          <CardHeader className="border-b border-hairline pb-4">
            <CardTitle as="h1" className="flex items-center gap-2 text-lg sm:text-xl font-semibold text-label-primary">
              <Bell className="w-5 h-5 text-accent-primary flex-shrink-0" aria-hidden="true" />
              <span>{t("notifications.title")}</span>
            </CardTitle>
            <p className="text-xs sm:text-sm text-label-secondary leading-relaxed mt-1">
              {t("notifications.subtitle")}
            </p>
          </CardHeader>

          <CardContent className="pt-6">
            {loading ? (
              <SkeletonCard rows={6} />
            ) : (
              <>
                {saved && (
                  <Alert variant="success" className="mb-6">
                    {t("notifications.savedToast")}
                  </Alert>
                )}
                {pushMessage && (
                  <Alert variant="warning" className="mb-6">
                    {pushMessage}
                  </Alert>
                )}

                <form onSubmit={handleSave} className="space-y-5">
                  <div className="space-y-3">
                    <Switch
                      checked={enableInApp}
                      onCheckedChange={setEnableInApp}
                      label={t("notifications.enableInApp")}
                      description={t("notifications.enableInAppDesc")}
                    />

                    <div className="space-y-2">
                      <Switch
                        checked={enableWebPush}
                        onCheckedChange={handleToggleWebPush}
                        label={t("notifications.enableWebPush")}
                        description={t("notifications.enableWebPushDesc")}
                      />
                      {browserPermission === "default" && (
                        <div className="flex justify-end">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={async () => {
                              const ok = await requestBrowserPermission();
                              if (ok) setEnableWebPush(true);
                            }}
                            className=" text-xs"
                          >
                            {t("notifications.enableBrowserPermission")}
                          </Button>
                        </div>
                      )}
                    </div>

                    <Switch
                      checked={notifyCaregiverOnMissed}
                      onCheckedChange={setNotifyCaregiverOnMissed}
                      label={t("notifications.notifyCaregiver")}
                      description={t("notifications.notifyCaregiverDesc")}
                    />

                    <Switch
                      checked={privacyMaskContent}
                      onCheckedChange={setPrivacyMaskContent}
                      label={t("notifications.privacyMask")}
                      description={t("notifications.privacyMaskDesc")}
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Select
                      label={t("notifications.leadMinutes")}
                      value={leadMinutes}
                      onChange={(e) => setLeadMinutes(parseInt(e.target.value, 10))}
                    >
                      <option value={0}>
                        {isRTL ? "في وقت الجرعة تماماً (0 دقائق)" : "At scheduled time (0 min prior)"}
                      </option>
                      <option value={5}>
                        {isRTL ? "قبل الموعد بـ 5 دقائق" : "5 minutes prior"}
                      </option>
                      <option value={10}>
                        {isRTL ? "قبل الموعد بـ 10 دقائق" : "10 minutes prior"}
                      </option>
                      <option value={15}>
                        {isRTL ? "قبل الموعد بـ 15 دقيقة" : "15 minutes prior"}
                      </option>
                    </Select>

                    <Select
                      label={t("notifications.escalationMinutes")}
                      value={missedEscalationMinutes}
                      onChange={(e) => setMissedEscalationMinutes(parseInt(e.target.value, 10))}
                    >
                      <option value={30}>
                        {isRTL ? "بعد 30 دقيقة من الموعد" : "30 minutes after scheduled time"}
                      </option>
                      <option value={60}>
                        {isRTL ? "بعد 60 دقيقة من الموعد" : "60 minutes after scheduled time"}
                      </option>
                      <option value={120}>
                        {isRTL ? "بعد ساعتين من الموعد" : "2 hours after scheduled time"}
                      </option>
                    </Select>
                  </div>

                  {/* Do-Not-Disturb Quiet Hours */}
                  <div className="p-4 sm:p-5 rounded-lg bg-surface-elevated border border-hairline space-y-4">
                    <div>
                      <span className="font-bold text-sm text-label-primary block">
                        {isRTL ? "ساعات الهدوء وعدم الإزعاج" : "Do-Not-Disturb Quiet Hours"}
                      </span>
                      <span className="text-xs text-label-secondary block mt-0.5 leading-relaxed">
                        {isRTL
                          ? "كتم الأصوات والتنبيهات السمعية خلال ساعات النوم المحددة."
                          : "Mute auditory chimes during designated sleep intervals."}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                      <Input
                        type="time"
                        label={t("notifications.quietStart")}
                        value={quietHoursStart}
                        onChange={(e) => setQuietHoursStart(e.target.value)}
                        dir="ltr"
                      />
                      <Input
                        type="time"
                        label={t("notifications.quietEnd")}
                        value={quietHoursEnd}
                        onChange={(e) => setQuietHoursEnd(e.target.value)}
                        dir="ltr"
                      />
                    </div>
                  </div>

                  <div className="pt-3 border-t border-hairline flex justify-end">
                    <Button
                      type="submit"
                      variant="primary"
                      isLoading={saving}
                      className="w-full sm:w-auto"
                    >
                      {t("common.save")}
                    </Button>
                  </div>
                </form>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
