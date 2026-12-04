"use client";

import React, { createContext, useContext, useEffect, useState } from "react";

export type LightingMode = "light" | "dark" | "warm" | "system";

interface ThemeContextType {
  lightingMode: LightingMode;
  resolvedTheme: "light" | "dark" | "warm";
  setLightingMode: (mode: LightingMode) => void;
  cycleLightingMode: () => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

const STORAGE_KEY = "smartmed_lighting_mode";

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [lightingMode, setLightingModeState] = useState<LightingMode>("system");
  const [resolvedTheme, setResolvedTheme] = useState<"light" | "dark" | "warm">("light");

  // Initialize theme from localStorage on client mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY) as LightingMode | null;
      if (saved && ["light", "dark", "warm", "system"].includes(saved)) {
        setLightingModeState(saved);
      }
    } catch {
      // In restricted environments, default to system
    }
  }, []);

  // Update DOM classes and resolved theme whenever lightingMode changes
  useEffect(() => {
    const root = document.documentElement;

    const applyTheme = (mode: LightingMode) => {
      let active: "light" | "dark" | "warm" = "light";

      if (mode === "system") {
        const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
        active = prefersDark ? "dark" : "light";
      } else {
        active = mode;
      }

      setResolvedTheme(active);

      // Remove existing lighting classes
      root.classList.remove("dark", "theme-warm", "theme-light");

      if (active === "dark") {
        root.classList.add("dark");
        root.style.colorScheme = "dark";
      } else if (active === "warm") {
        root.classList.add("theme-warm");
        root.style.colorScheme = "light";
      } else {
        root.classList.add("theme-light");
        root.style.colorScheme = "light";
      }
    };

    applyTheme(lightingMode);

    // If system mode, listen for OS color scheme changes
    if (lightingMode === "system") {
      const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
      const handler = () => applyTheme("system");
      mediaQuery.addEventListener("change", handler);
      return () => mediaQuery.removeEventListener("change", handler);
    }
  }, [lightingMode]);

  const setLightingMode = (mode: LightingMode) => {
    setLightingModeState(mode);
    try {
      localStorage.setItem(STORAGE_KEY, mode);
    } catch {
      // Ignore localStorage errors
    }
  };

  const cycleLightingMode = () => {
    const order: LightingMode[] = ["light", "warm", "dark", "system"];
    const nextIndex = (order.indexOf(lightingMode) + 1) % order.length;
    setLightingMode(order[nextIndex]);
  };

  return (
    <ThemeContext.Provider
      value={{
        lightingMode,
        resolvedTheme,
        setLightingMode,
        cycleLightingMode,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return context;
}
