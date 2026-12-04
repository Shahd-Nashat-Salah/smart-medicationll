"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { useAuth } from "@/lib/firebase/auth-context";
import { getPatientsForCaregiver } from "@/features/caregivers/actions";
import { getNotificationsForUser, markNotificationRead } from "@/features/schedules/events";
import type { CaregiverRelationship, CaregiverScope, UserNotification } from "@/types";

interface CaregiverContextValue {
  activePatientId: string;
  activePatientName: string;
  isCaregiverView: boolean;
  activeRelationship: CaregiverRelationship | null;
  grantedScopes: CaregiverScope[];
  hasScope: (scope: CaregiverScope) => boolean;
  dependentPatients: CaregiverRelationship[];
  setSelectedPatientId: (patientUserId: string | null) => void;
  notifications: UserNotification[];
  unreadCount: number;
  markAsRead: (notificationId: string) => Promise<void>;
  refreshContext: () => Promise<void>;
}

const CaregiverContext = createContext<CaregiverContextValue>({
  activePatientId: "",
  activePatientName: "",
  isCaregiverView: false,
  activeRelationship: null,
  grantedScopes: [],
  hasScope: () => true,
  dependentPatients: [],
  setSelectedPatientId: () => {},
  notifications: [],
  unreadCount: 0,
  markAsRead: async () => {},
  refreshContext: async () => {},
});

const STORAGE_SELECTED_PATIENT = "smart_med_active_patient_id";

export function CaregiverProvider({ children }: { children: React.ReactNode }) {
  const { profile } = useAuth();
  const [dependentPatients, setDependentPatients] = useState<CaregiverRelationship[]>([]);
  const [selectedId, setSelectedIdState] = useState<string | null>(null);
  const [notifications, setNotifications] = useState<UserNotification[]>([]);

  const refreshContext = useCallback(async () => {
    if (!profile?.uid) {
      setDependentPatients([]);
      setNotifications([]);
      return;
    }

    const [patients, notifs] = await Promise.all([
      getPatientsForCaregiver(profile.uid),
      getNotificationsForUser(profile.uid),
    ]);

    setDependentPatients(patients);
    setNotifications(notifs);

    // Default demo caregiver directly onto Eleanor Vance's monitored profile
    if (profile.uid === "demo_caregiver_sarah" && patients.length > 0) {
      setSelectedIdState((prev) => prev || patients[0].patientUserId);
    } else if (typeof window !== "undefined") {
      const saved = sessionStorage.getItem(STORAGE_SELECTED_PATIENT);
      if (saved && patients.some((p) => p.patientUserId === saved)) {
        setSelectedIdState(saved);
      } else {
        setSelectedIdState(null);
      }
    }
  }, [profile?.uid]);

  useEffect(() => {
    refreshContext();
  }, [refreshContext]);

  const setSelectedPatientId = (patientUserId: string | null) => {
    if (!patientUserId || patientUserId === profile?.uid) {
      setSelectedIdState(null);
      if (typeof window !== "undefined") sessionStorage.removeItem(STORAGE_SELECTED_PATIENT);
      return;
    }
    setSelectedIdState(patientUserId);
    if (typeof window !== "undefined") sessionStorage.setItem(STORAGE_SELECTED_PATIENT, patientUserId);
  };

  const activeRelationship =
    dependentPatients.find((p) => p.patientUserId === selectedId && p.status === "ACTIVE") || null;

  const isCaregiverView = Boolean(
    activeRelationship && activeRelationship.patientUserId !== profile?.uid
  );

  const activePatientId = activeRelationship?.patientUserId || profile?.uid || "";
  const activePatientName =
    activeRelationship?.patientName || profile?.displayName || "Patient";
  const grantedScopes: CaregiverScope[] = isCaregiverView
    ? activeRelationship?.permissions || []
    : ["VIEW_SCHEDULE", "VIEW_DOSE_LOGS", "VIEW_LAB_RESULTS"];

  const hasScope = (scope: CaregiverScope) => {
    if (!isCaregiverView) return true;
    return grantedScopes.includes(scope);
  };

  const markAsRead = async (notificationId: string) => {
    if (!profile?.uid) return;
    await markNotificationRead(profile.uid, notificationId);
    setNotifications((prev) =>
      prev.map((n) => (n.id === notificationId ? { ...n, read: true } : n))
    );
  };

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <CaregiverContext.Provider
      value={{
        activePatientId,
        activePatientName,
        isCaregiverView,
        activeRelationship,
        grantedScopes,
        hasScope,
        dependentPatients,
        setSelectedPatientId,
        notifications,
        unreadCount,
        markAsRead,
        refreshContext,
      }}
    >
      {children}
    </CaregiverContext.Provider>
  );
}

export function useCaregiverContext() {
  return useContext(CaregiverContext);
}
