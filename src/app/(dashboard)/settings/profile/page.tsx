"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/lib/firebase/auth-context";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Alert } from "@/components/ui/alert";
import { SkeletonCard } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/toast";
import { User, ArrowLeft, Globe, Phone, LocateFixed } from "lucide-react";
import { useLanguage } from "@/lib/i18n/language-context";
import { getUserProfile, updateUserProfile } from "@/features/settings/actions";
import { UpdateProfileSchema } from "@/lib/validation/schemas";

const FALLBACK_TIMEZONES = [
  "Africa/Cairo",
  "Asia/Riyadh",
  "Asia/Dubai",
  "America/New_York",
  "America/Chicago",
  "America/Denver",
  "America/Los_Angeles",
  "America/Phoenix",
  "America/Toronto",
  "Europe/London",
  "Europe/Paris",
  "Europe/Berlin",
  "Asia/Tokyo",
  "Australia/Sydney",
  "UTC",
];

function getAllSupportedTimezones(): string[] {
  try {
    if (
      typeof Intl !== "undefined" &&
      typeof (Intl as unknown as { supportedValuesOf?: (k: string) => string[] }).supportedValuesOf === "function"
    ) {
      const list = (Intl as unknown as { supportedValuesOf: (k: string) => string[] }).supportedValuesOf("timeZone");
      if (Array.isArray(list) && list.length > 0) {
        return Array.from(new Set([...FALLBACK_TIMEZONES, ...list])).sort();
      }
    }
  } catch {
    // Fallback below
  }
  return FALLBACK_TIMEZONES;
}

export default function ProfileSettingsPage() {
  const { profile, refreshProfile } = useAuth();
  const { t, isRTL } = useLanguage();
  const { showToast } = useToast();

  const [displayName, setDisplayName] = useState(profile?.displayName || "");
  const [timeZone, setTimeZone] = useState(profile?.timeZone || "Africa/Cairo");
  const [emergencyContact, setEmergencyContact] = useState("");
  const [emergencyPhone, setEmergencyPhone] = useState("");
  const [tzFilter, setTzFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const allTimezones = useMemo(() => getAllSupportedTimezones(), []);

  const filteredTimezones = useMemo(() => {
    const q = tzFilter.trim().toLowerCase();
    const matched = q
      ? allTimezones.filter((tz) => tz.toLowerCase().includes(q))
      : allTimezones;
    if (timeZone && !matched.includes(timeZone)) {
      return [timeZone, ...matched];
    }
    return matched;
  }, [allTimezones, tzFilter, timeZone]);

  useEffect(() => {
    if (!profile?.uid) return;
    setLoading(true);
    getUserProfile(profile.uid, {
      email: profile.email,
      displayName: profile.displayName,
    })
      .then((loaded) => {
        setDisplayName(loaded.displayName);
        setTimeZone(loaded.timeZone);
        setEmergencyContact(loaded.emergencyContact || "");
        setEmergencyPhone(loaded.emergencyPhone || "");
      })
      .finally(() => setLoading(false));
  }, [profile?.uid, profile?.email, profile?.displayName]);

  const handleDetectBrowserTimezone = () => {
    try {
      const detected = Intl.DateTimeFormat().resolvedOptions().timeZone;
      if (detected) {
        setTimeZone(detected);
        setTzFilter("");
        showToast({
          message: isRTL
            ? `تم ضبط المنطقة الزمنية المكتشفة: ${detected}`
            : `Detected browser timezone: ${detected}`,
          variant: "info",
        });
      }
    } catch {
      // Ignore unsupported Intl API
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile?.uid) return;
    setError(null);
    const parsed = UpdateProfileSchema.safeParse({
      displayName,
      timeZone,
      emergencyContact,
      emergencyPhone,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0].message);
      return;
    }

    setSaving(true);
    try {
      await updateUserProfile(profile.uid, parsed.data, profile.email);
      await refreshProfile();
      setSaved(true);
      showToast({ message: t("settings.profileSaved"), variant: "success" });
      setTimeout(() => setSaved(false), 3000);
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : isRTL
          ? "فشل حفظ بيانات الملف الشخصي."
          : "Failed saving profile."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="max-w-2xl mx-auto space-y-6 w-full min-w-0">
        <Link
          href="/settings"
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-label-secondary hover:text-label-primary py-2"
        >
          <ArrowLeft className="w-4 h-4 rtl:rotate-180" aria-hidden="true" />
          <span>{t("common.back")}</span>
        </Link>

        <Card>
          <CardHeader className="border-b border-hairline pb-4">
            <CardTitle as="h1" className="flex items-center gap-2 text-lg sm:text-xl font-semibold text-label-primary">
              <User className="w-5 h-5 text-accent-primary flex-shrink-0" aria-hidden="true" />
              <span>{t("settings.profileTitle")}</span>
            </CardTitle>
            <p className="text-xs sm:text-sm text-label-secondary mt-1">
              {isRTL
                ? "إدارة معلومات الهوية الشخصية، المنطقة الزمنية السريرية، وجهات الاتصال للطوارئ."
                : "Manage your personal identification details, clinical timezone, and emergency contacts."}
            </p>
          </CardHeader>

          <CardContent className="pt-6">
            {loading ? (
              <SkeletonCard rows={5} />
            ) : (
              <>
                {error && (
                  <Alert variant="danger" className="mb-6">
                    {error}
                  </Alert>
                )}
                {saved && (
                  <Alert variant="success" className="mb-6">
                    {t("settings.profileSaved")}
                  </Alert>
                )}

                <form onSubmit={handleSave} className="space-y-5">
                  <Input
                    label={t("settings.displayNameLabel")}
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    required
                  />

                  <Input
                    label={
                      isRTL
                        ? "البريد الإلكتروني المسجل (للقراءة فقط)"
                        : "Registered Email Address (Read-Only)"
                    }
                    type="email"
                    value={profile?.email || "patient@example.com"}
                    disabled
                    dir="ltr"
                  />

                  {/* Timezone Selector with IANA Filter & Browser Detection */}
                  <div className="p-4 sm:p-5 rounded-lg bg-surface-elevated border border-hairline space-y-3.5">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <span className="font-bold text-sm text-label-primary flex items-center gap-2">
                        <Globe className="w-4 h-4 text-accent-primary" aria-hidden="true" />
                        <span>{t("settings.timeZoneLabel")}</span>
                      </span>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={handleDetectBrowserTimezone}
                        className="gap-1.5 w-full sm:w-auto"
                      >
                        <LocateFixed className="w-4 h-4" aria-hidden="true" />
                        <span>
                          {isRTL ? "استخدام توقيت المتصفح" : "Detect Browser Timezone"}
                        </span>
                      </Button>
                    </div>

                    <Input
                      label={isRTL ? "تصفية المناطق الزمنية" : "Filter IANA Timezones"}
                      srOnlyLabel={isRTL ? "تصفية المناطق الزمنية" : "Filter IANA Timezones"}
                      value={tzFilter}
                      onChange={(e) => setTzFilter(e.target.value)}
                      placeholder={isRTL ? "ابحث مثل Cairo أو London..." : "Filter e.g. Cairo, New_York, Riyadh..."}
                    />

                    <Select
                      label={t("settings.timeZoneLabel")}
                      value={timeZone}
                      onChange={(e) => setTimeZone(e.target.value)}
                      helperText={
                        isRTL
                          ? "تُحسب جميع تذكيرات الجرعات وخانات الجداول استناداً إلى هذه المنطقة الزمنية."
                          : "All daily dose reminders and schedule slots are evaluated against this wall-clock timezone."
                      }
                    >
                      {filteredTimezones.map((tz) => (
                        <option key={tz} value={tz}>
                          {tz}
                        </option>
                      ))}
                    </Select>
                  </div>

                  {/* Emergency Contact */}
                  <div className="p-4 sm:p-5 rounded-lg bg-surface-elevated border border-hairline space-y-4">
                    <span className="font-bold text-sm text-label-primary flex items-center gap-2">
                      <Phone className="w-4 h-4 text-accent-primary" aria-hidden="true" />
                      <span>
                        {isRTL ? "جهة الاتصال في حالات الطوارئ" : "Emergency Contact"}
                      </span>
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <Input
                        label={isRTL ? "اسم جهة الاتصال والصلة" : "Contact Name & Relationship"}
                        value={emergencyContact}
                        onChange={(e) => setEmergencyContact(e.target.value)}
                      />
                      <Input
                        label={isRTL ? "رقم هاتف الطوارئ" : "Contact Phone Number"}
                        value={emergencyPhone}
                        onChange={(e) => setEmergencyPhone(e.target.value)}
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
                      {t("settings.saveProfile")}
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
