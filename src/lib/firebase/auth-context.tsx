"use client";

/**
 * Authentication Context & Provider
 * Smart Medication Adherence Platform
 */

import React, { createContext, useContext, useEffect, useState } from "react";
import {
  User,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  signOut as firebaseSignOut,
  sendEmailVerification,
  setPersistence,
  browserLocalPersistence,
  browserSessionPersistence,
} from "firebase/auth";
import { doc, getDoc, setDoc, serverTimestamp } from "firebase/firestore";
import { auth, db } from "./client";
import { UserProfile } from "@/types";

interface AuthContextType {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  isDemoUser: boolean;
  signIn: (email: string, pass: string, rememberMe?: boolean) => Promise<void>;
  signUp: (email: string, pass: string, displayName: string) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  signInAsDemo: (role?: "PATIENT" | "CAREGIVER") => void;
  exitDemoMode: () => void;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Synthetic demo profiles for deterministic offline evaluation
const DEMO_PATIENT: UserProfile = {
  uid: "demo_patient_eleanor",
  email: "eleanor.vance@example.com",
  displayName: "Eleanor Vance",
  timeZone: "America/New_York",
  createdAt: "2026-01-15T08:00:00Z",
  updatedAt: "2026-10-24T12:00:00Z",
  accountStatus: "ACTIVE",
  role: "PATIENT",
};

const DEMO_CAREGIVER: UserProfile = {
  uid: "demo_caregiver_sarah",
  email: "sarah.vance@example.com",
  displayName: "Sarah Vance (Caregiver)",
  timeZone: "America/New_York",
  createdAt: "2026-03-01T10:00:00Z",
  updatedAt: "2026-10-24T12:00:00Z",
  accountStatus: "ACTIVE",
  role: "CAREGIVER",
};

function mergeDemoProfileOverrides(base: UserProfile): UserProfile {
  if (typeof window === "undefined") return base;
  try {
    const raw = localStorage.getItem(`smart_med_demo_profile_${base.uid}`);
    if (raw) {
      return { ...base, ...(JSON.parse(raw) as Partial<UserProfile>) };
    }
  } catch {
    // Ignore parse issue
  }
  return base;
}

function buildDemoUser(demo: UserProfile): User {
  return {
    uid: demo.uid,
    email: demo.email,
    displayName: demo.displayName,
    emailVerified: true,
    isAnonymous: false,
    metadata: {},
    providerData: [],
    refreshToken: "",
    tenantId: null,
    delete: async () => {},
    getIdToken: async () => "demo_token",
    getIdTokenResult: async () => ({
      token: "demo",
      authTime: "",
      issuedAtTime: "",
      expirationTime: "",
      signInProvider: null,
      claims: {},
    }),
    reload: async () => {},
    toJSON: () => ({}),
    phoneNumber: null,
    photoURL: null,
    providerId: "demo",
  } as unknown as User;
}

function clearBrowserSessionCaches() {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.removeItem("smart_med_active_patient_id");
    navigator.serviceWorker?.controller?.postMessage({ type: "CLEAR_USER_CACHES" });
  } catch {
    // Ignore storage/SW purge errors
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [isDemoUser, setIsDemoUser] = useState(false);

  useEffect(() => {
    // Primary authenticator: Real Firebase Auth listener
    const unsubscribe = onAuthStateChanged(auth, async (currentUser: any) => {
      setUser(currentUser);
      if (currentUser) {
        // Real authenticated Firebase session detected: immediately clear any guest demo state
        localStorage.removeItem("smart_med_demo_user");
        setIsDemoUser(false);
        try {
          const userDocRef = doc(db, "users", currentUser.uid);
          const snap = await getDoc(userDocRef);
          if (snap.exists()) {
            setProfile(snap.data() as UserProfile);
          } else {
            // Automatically initialize basic user profile in Cloud Firestore
            const newProfile: UserProfile = {
              uid: currentUser.uid,
              email: currentUser.email || "",
              displayName: currentUser.displayName || currentUser.email?.split("@")[0] || "Patient",
              timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
              accountStatus: "ACTIVE",
              role: "PATIENT",
            };
            await setDoc(userDocRef, {
              ...newProfile,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
            setProfile(newProfile);
          }
        } catch (err) {
          console.error("Error loading user profile doc from Firestore:", err);
          // Set basic local profile so user can still proceed even if offline
          setProfile({
            uid: currentUser.uid,
            email: currentUser.email || "",
            displayName: currentUser.displayName || currentUser.email?.split("@")[0] || "Patient",
            timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            accountStatus: "ACTIVE",
            role: "PATIENT",
          });
        }
      } else {
        // No active Firebase user: check if guest demo preview was explicitly requested
        const savedDemo = localStorage.getItem("smart_med_demo_user");
        if (savedDemo) {
          const demoData = mergeDemoProfileOverrides(
            savedDemo === "CAREGIVER" ? DEMO_CAREGIVER : DEMO_PATIENT
          );
          setProfile(demoData);
          setUser(buildDemoUser(demoData));
          setIsDemoUser(true);
        } else {
          setProfile(null);
          setIsDemoUser(false);
        }
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const exitDemoMode = () => {
    localStorage.removeItem("smart_med_demo_user");
    clearBrowserSessionCaches();
    setIsDemoUser(false);
    setProfile(null);
    setUser(null);
  };

  const signIn = async (email: string, pass: string, rememberMe: boolean = true) => {
    localStorage.removeItem("smart_med_demo_user");
    setIsDemoUser(false);
    try {
      await setPersistence(auth, rememberMe ? browserLocalPersistence : browserSessionPersistence);
    } catch {
      // Non-fatal fallback if browser storage policy restricts persistence switching
    }
    await signInWithEmailAndPassword(auth, email, pass);
  };

  const refreshProfile = async () => {
    if (isDemoUser && profile?.uid) {
      try {
        const key = `smart_med_demo_profile_${profile.uid}`;
        const raw = localStorage.getItem(key);
        if (raw) {
          setProfile(JSON.parse(raw) as UserProfile);
        }
      } catch {
        // Ignore storage parse issue
      }
      return;
    }
    if (!user?.uid) return;
    try {
      const snap = await getDoc(doc(db, "users", user.uid));
      if (snap.exists()) {
        setProfile(snap.data() as UserProfile);
      }
    } catch (err) {
      console.error("Error refreshing user profile:", err);
    }
  };

  const signUp = async (email: string, pass: string, displayName: string) => {
    localStorage.removeItem("smart_med_demo_user");
    setIsDemoUser(false);
    const cred = await createUserWithEmailAndPassword(auth, email, pass);
    const newProfile: UserProfile = {
      uid: cred.user.uid,
      email: cred.user.email || email,
      displayName,
      timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      accountStatus: "ACTIVE",
      role: "PATIENT",
    };
    await setDoc(doc(db, "users", cred.user.uid), {
      ...newProfile,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    setProfile(newProfile);
    try {
      await sendEmailVerification(cred.user);
    } catch {
      // Non-blocking email verification dispatch
    }
  };

  const signInWithGoogle = async () => {
    localStorage.removeItem("smart_med_demo_user");
    setIsDemoUser(false);
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: "select_account" });
    const cred = await signInWithPopup(auth, provider);
    setUser(cred.user);

    // Verify or initialize user profile document in Firestore
    try {
      const userDocRef = doc(db, "users", cred.user.uid);
      const snap = await getDoc(userDocRef);
      if (snap.exists()) {
        setProfile(snap.data() as UserProfile);
      } else {
        const newProfile: UserProfile = {
          uid: cred.user.uid,
          email: cred.user.email || "",
          displayName: cred.user.displayName || cred.user.email?.split("@")[0] || "Patient",
          timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          accountStatus: "ACTIVE",
          role: "PATIENT",
        };
        await setDoc(userDocRef, {
          ...newProfile,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        setProfile(newProfile);
      }
    } catch (err) {
      console.error("Error establishing Google user profile in Firestore:", err);
    }
  };

  const signOut = async () => {
    localStorage.removeItem("smart_med_demo_user");
    clearBrowserSessionCaches();
    setIsDemoUser(false);
    setProfile(null);
    setUser(null);
    try {
      await firebaseSignOut(auth);
    } catch {
      // Ignored if offline or demo
    }
  };

  const signInAsDemo = (role: "PATIENT" | "CAREGIVER" = "PATIENT") => {
    const demo = mergeDemoProfileOverrides(role === "CAREGIVER" ? DEMO_CAREGIVER : DEMO_PATIENT);
    localStorage.setItem("smart_med_demo_user", role);
    setIsDemoUser(true);
    setProfile(demo);
    setUser(buildDemoUser(demo));
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        isDemoUser,
        signIn,
        signUp,
        signInWithGoogle,
        signOut,
        signInAsDemo,
        exitDemoMode,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
