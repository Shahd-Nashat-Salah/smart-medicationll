"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/lib/firebase/auth-context";
import { useCaregiverContext } from "@/lib/caregivers/caregiver-context";
import { useLanguage } from "@/lib/i18n/language-context";
import { translateBiomarkerName, translateMedicationName } from "@/lib/i18n/translations";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { SkeletonList } from "@/components/ui/skeleton";
import {
  Clock,
  Pill,
  CheckCircle2,
  XCircle,
  FlaskConical,
  ShieldCheck,
  Filter,
} from "lucide-react";
import { getMedications } from "@/features/medications/actions";
import { getDoseLogs } from "@/features/dose-logs/actions";
import { getConfirmedLabResults, getLabReports } from "@/features/laboratory/actions";
import { getAuditLogs } from "@/lib/audit/logger";

type TimelineCategory = "ALL" | "DOSE" | "MEDICATION" | "LAB" | "SECURITY";

interface TimelineEvent {
  id: string;
  timestamp: string;
  dateKey: string;
  category: Exclude<TimelineCategory, "ALL">;
  title: string;
  subtitle: string;
  badgeText: string;
  badgeVariant: "success" | "warning" | "danger" | "info" | "default";
  href?: string;
}

export default function HealthTimelinePage() {
  const { profile } = useAuth();
  const { activePatientId, activePatientName, isCaregiverView, hasScope } = useCaregiverContext();
  const { t, language, isRTL } = useLanguage();
  const [events, setEvents] = useState<TimelineEvent[]>([]);
  const [filter, setFilter] = useState<TimelineCategory>("ALL");
  const [loading, setLoading] = useState(true);

  const targetUid = activePatientId || profile?.uid || "";

  useEffect(() => {
    if (!targetUid) {
      setLoading(false);
      return;
    }

    const loadAll = async () => {
      setLoading(true);
      try {
        const [meds, logs, reports, results, audits] = await Promise.all([
          !isCaregiverView || hasScope("VIEW_SCHEDULE") ? getMedications(targetUid) : Promise.resolve([]),
          !isCaregiverView || hasScope("VIEW_DOSE_LOGS") ? getDoseLogs(targetUid, 50) : Promise.resolve([]),
          !isCaregiverView || hasScope("VIEW_LAB_RESULTS") ? getLabReports(targetUid) : Promise.resolve([]),
          !isCaregiverView || hasScope("VIEW_LAB_RESULTS") ? getConfirmedLabResults(targetUid) : Promise.resolve([]),
          !isCaregiverView ? getAuditLogs(targetUid, 40) : Promise.resolve([]),
        ]);

        const combined: TimelineEvent[] = [];

        meds.forEach((m) => {
          const ts = m.updatedAt || m.createdAt || `${m.startDate}T08:00:00Z`;
          combined.push({
            id: `tl_med_${m.id}`,
            timestamp: ts,
            dateKey: ts.slice(0, 10),
            category: "MEDICATION",
            title: `${translateMedicationName(m.name, language)} (${m.strength})`,
            subtitle: isRTL
              ? `الحالة: ${m.status}${m.activeIngredient ? ` • المادة الفعالة: ${m.activeIngredient}` : ""}`
              : `Status: ${m.status}${m.activeIngredient ? ` • Active ingredient: ${m.activeIngredient}` : ""}`,
            badgeText: m.status,
            badgeVariant: m.status === "ACTIVE" ? "success" : "default",
            href: `/medications/${m.id}`,
          });
        });

        logs.forEach((l) => {
          const ts = l.loggedAt || `${l.scheduledDate}T${l.scheduledTime}:00Z`;
          combined.push({
            id: `tl_dose_${l.id}`,
            timestamp: ts,
            dateKey: l.scheduledDate,
            category: "DOSE",
            title: `${translateMedicationName(l.medicationName, language)} — ${l.scheduledTime}`,
            subtitle: isRTL
              ? `التاريخ: ${l.scheduledDate}${l.skipReason ? ` • السبب: ${l.skipReason}` : ""}`
              : `Date: ${l.scheduledDate}${l.skipReason ? ` • Reason: ${l.skipReason}` : ""}`,
            badgeText:
              l.status === "TAKEN"
                ? t("dashboard.taken")
                : l.status === "SKIPPED"
                ? t("dashboard.skipped")
                : t("dashboard.missed"),
            badgeVariant:
              l.status === "TAKEN" ? "success" : l.status === "SKIPPED" ? "warning" : "danger",
            href: "/dose-history",
          });
        });

        reports.forEach((r) => {
          const ts = r.verifiedAt || r.uploadedAt;
          combined.push({
            id: `tl_rep_${r.id}`,
            timestamp: ts,
            dateKey: ts.slice(0, 10),
            category: "LAB",
            title: isRTL ? `تقرير مخبري: ${r.fileName}` : `Lab Report: ${r.fileName}`,
            subtitle: `${r.labFacility || (isRTL ? "مختبر سريري" : "Clinical Lab")}${
              r.collectionDate ? ` • ${r.collectionDate}` : ""
            }`,
            badgeText: r.status,
            badgeVariant: r.status === "VERIFIED" ? "success" : "info",
            href: `/lab-reports/${r.id}`,
          });
        });

        results.forEach((res) => {
          const ts = res.verifiedAt || `${res.collectionDate}T12:00:00Z`;
          combined.push({
            id: `tl_res_${res.id}`,
            timestamp: ts,
            dateKey: res.collectionDate || ts.slice(0, 10),
            category: "LAB",
            title: `${translateBiomarkerName(res.testName, language)}: ${res.numericValue} ${res.unit}`,
            subtitle: `${res.collectionDate} • ${res.reportFileName || res.reportId}`,
            badgeText: res.isOutOfRange
              ? isRTL
                ? "خارج النطاق"
                : "Flagged"
              : isRTL
              ? "ضمن النطاق"
              : "In Range",
            badgeVariant: res.isOutOfRange ? "danger" : "success",
            href: `/lab-results/trends?biomarker=${encodeURIComponent(res.testName)}`,
          });
        });

        audits.forEach((a) => {
          combined.push({
            id: `tl_aud_${a.id}`,
            timestamp: a.timestamp,
            dateKey: a.timestamp.slice(0, 10),
            category: "SECURITY",
            title: a.action.replace(/_/g, " "),
            subtitle: a.summary,
            badgeText: a.recordType,
            badgeVariant: "default",
            href: "/settings/privacy",
          });
        });

        combined.sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp));
        setEvents(combined);
      } finally {
        setLoading(false);
      }
    };

    loadAll();
  }, [targetUid, isCaregiverView, hasScope, language, isRTL, t]);

  const filtered = useMemo(
    () => (filter === "ALL" ? events : events.filter((e) => e.category === filter)),
    [events, filter]
  );

  const groupedByDate = useMemo(() => {
    const groups: { dateKey: string; items: TimelineEvent[] }[] = [];
    const indexMap = new Map<string, number>();
    filtered.forEach((ev) => {
      const idx = indexMap.get(ev.dateKey);
      if (idx === undefined) {
        indexMap.set(ev.dateKey, groups.length);
        groups.push({ dateKey: ev.dateKey, items: [ev] });
      } else {
        groups[idx].items.push(ev);
      }
    });
    return groups;
  }, [filtered]);

  const categoryLabel = (cat: TimelineCategory) => {
    if (cat === "ALL") return t("timeline.allEvents");
    if (cat === "DOSE") return t("timeline.doses");
    if (cat === "MEDICATION") return t("timeline.medications");
    if (cat === "LAB") return t("timeline.labs");
    return t("timeline.security");
  };

  const renderIcon = (cat: TimelineEvent["category"], variant: TimelineEvent["badgeVariant"]) => {
    if (variant === "danger" && cat === "DOSE") {
      return <XCircle className="w-4 h-4 text-clinical-danger" aria-hidden="true" />;
    }
    switch (cat) {
      case "DOSE":
        return <CheckCircle2 className="w-4 h-4 text-clinical-success" aria-hidden="true" />;
      case "MEDICATION":
        return <Pill className="w-4 h-4 text-accent-primary" aria-hidden="true" />;
      case "LAB":
        return <FlaskConical className="w-4 h-4 text-clinical-info" aria-hidden="true" />;
      case "SECURITY":
        return <ShieldCheck className="w-4 h-4 text-label-secondary" aria-hidden="true" />;
      default:
        return <Clock className="w-4 h-4 text-label-secondary" aria-hidden="true" />;
    }
  };

  return (
    <DashboardLayout>
      <div className="max-w-4xl mx-auto space-y-6 w-full min-w-0">
        <div className="space-y-3 pb-2 border-b border-hairline">
          <div>
            <h1 className="text-xl sm:text-2xl font-semibold text-label-primary flex items-center gap-2 tracking-tight">
              <Clock className="w-6 h-6 text-accent-primary flex-shrink-0" aria-hidden="true" />
              <span>{t("timeline.title")}</span>
            </h1>
            <p className="text-xs sm:text-sm text-label-secondary mt-1">
              {t("timeline.subtitle")} &bull;{" "}
              <span className="font-semibold text-label-primary">{activePatientName}</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={t("common.filter")}>
            <Filter className="w-4 h-4 text-label-tertiary me-1" aria-hidden="true" />
            {(["ALL", "DOSE", "MEDICATION", "LAB", "SECURITY"] as TimelineCategory[]).map((cat) => (
              <button
                key={cat}
                type="button"
                aria-pressed={filter === cat}
                onClick={() => setFilter(cat)}
                className={`px-3.5 py-2 rounded-md text-xs font-semibold border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary ${
                  filter === cat
                    ? "bg-accent-primary text-[color:var(--accent-on-primary)] border-accent-primary"
                    : "bg-surface-card text-label-secondary border-control hover:text-label-primary"
                }`}
              >
                {categoryLabel(cat)}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <SkeletonList count={5} />
        ) : filtered.length === 0 ? (
          <Card>
            <EmptyState
              icon={Clock}
              title={t("timeline.emptyTitle")}
              description={t("timeline.emptyDesc")}
            />
          </Card>
        ) : (
          <div className="space-y-5">
            {groupedByDate.map((group) => (
              <section key={group.dateKey} className="space-y-2.5">
                <h2 className="text-xs font-bold uppercase tracking-wider text-label-tertiary px-1 tabular-numbers">
                  <bdi dir="ltr">{group.dateKey}</bdi>
                </h2>
                <Card className="p-0 overflow-hidden">
                  <div className="divide-y divide-hairline">
                    {group.items.map((ev) => (
                      <div
                        key={ev.id}
                        className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 hover:bg-surface-elevated/60 transition-colors"
                      >
                        <div className="flex items-start gap-3 min-w-0">
                          <div className="mt-0.5 p-2 rounded-md bg-surface-elevated border border-hairline flex-shrink-0">
                            {renderIcon(ev.category, ev.badgeVariant)}
                          </div>
                          <div className="min-w-0">
                            {ev.href ? (
                              <Link
                                href={ev.href}
                                className="text-sm font-bold text-label-primary hover:text-accent-primary hover:underline inline-flex items-center py-1 break-words"
                              >
                                {ev.title}
                              </Link>
                            ) : (
                              <p className="text-sm font-bold text-label-primary break-words">{ev.title}</p>
                            )}
                            <p className="text-xs text-label-secondary mt-0.5 break-words">{ev.subtitle}</p>
                            <p className="text-xs text-label-tertiary mt-0.5 tabular-numbers">
                              <bdi dir="ltr">{new Date(ev.timestamp).toLocaleString()}</bdi>
                            </p>
                          </div>
                        </div>

                        <Badge variant={ev.badgeVariant} className="self-start sm:self-center flex-shrink-0">
                          {ev.badgeText}
                        </Badge>
                      </div>
                    ))}
                  </div>
                </Card>
              </section>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
