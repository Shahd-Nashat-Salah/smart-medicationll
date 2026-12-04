"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { Language, Direction, translations } from "./translations";

interface LanguageContextType {
  language: Language;
  direction: Direction;
  isRTL: boolean;
  setLanguage: (lang: Language) => void;
  toggleLanguage: () => void;
  t: (path: string, fallback?: string) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

const STORAGE_KEY = "smartmed_language";

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<Language>("en");
  const [direction, setDirection] = useState<Direction>("ltr");

  // Read language preference from localStorage on mount
  useEffect(() => {
    try {
      const savedLang = localStorage.getItem(STORAGE_KEY) as Language | null;
      if (savedLang && (savedLang === "en" || savedLang === "ar")) {
        setLanguageState(savedLang);
        setDirection(savedLang === "ar" ? "rtl" : "ltr");
      }
    } catch {
      // Default to English if storage not accessible
    }
  }, []);

  // Update HTML attributes whenever language changes
  useEffect(() => {
    const isAr = language === "ar";
    const dir: Direction = isAr ? "rtl" : "ltr";
    setDirection(dir);

    if (typeof document !== "undefined") {
      document.documentElement.lang = language;
      document.documentElement.dir = dir;
      document.body.dir = dir;

      if (isAr) {
        document.documentElement.classList.add("rtl");
      } else {
        document.documentElement.classList.remove("rtl");
      }
    }
  }, [language]);

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    try {
      localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      // Ignore storage errors
    }
  };

  const toggleLanguage = () => {
    const nextLang: Language = language === "en" ? "ar" : "en";
    setLanguage(nextLang);
  };

  /**
   * Helper to retrieve translated strings by dot-path (e.g. "nav.dashboard")
   */
  const t = (path: string, fallback?: string): string => {
    const keys = path.split(".");

    let current: any = translations[language];
    for (const key of keys) {
      if (current && typeof current === "object" && key in current) {
        current = current[key];
      } else {
        current = undefined;
        break;
      }
    }

    if (typeof current === "string") {
      return current;
    }

    // Fallback to English if missing in current language
    let fallbackValue: any = translations.en;
    for (const key of keys) {
      if (fallbackValue && typeof fallbackValue === "object" && key in fallbackValue) {
        fallbackValue = fallbackValue[key];
      } else {
        fallbackValue = undefined;
        break;
      }
    }

    if (typeof fallbackValue === "string") {
      return fallbackValue;
    }

    return fallback || path;
  };

  return (
    <LanguageContext.Provider
      value={{
        language,
        direction,
        isRTL: direction === "rtl",
        setLanguage,
        toggleLanguage,
        t,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error("useLanguage must be used within a LanguageProvider");
  }
  return context;
}
