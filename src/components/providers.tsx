"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MotionConfig } from "framer-motion";
import { Toaster } from "sonner";
import { CapacitorBridge } from "@/components/mobile/capacitor-bridge";
import type { Locale } from "@/lib/i18n/dictionaries";

export type AccentTheme = "indigo" | "emerald" | "rose" | "amber" | "cyan";
export type ColorMode = "dark" | "light";

interface PreferencesContextValue {
  mode: ColorMode;
  setMode: (mode: ColorMode) => void;
  accent: AccentTheme;
  setAccent: (accent: AccentTheme) => void;
  locale: Locale;
  setLocale: (locale: Locale) => void;
}

const PreferencesContext = createContext<PreferencesContextValue>({
  mode: "dark",
  setMode: () => {},
  accent: "indigo",
  setAccent: () => {},
  locale: "en",
  setLocale: () => {},
});

export function usePreferences() {
  return useContext(PreferencesContext);
}

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30_000,
            retry: 1,
            refetchOnWindowFocus: false,
          },
        },
      })
  );

  const [mode, setMode] = useState<ColorMode>("dark");
  const [accent, setAccent] = useState<AccentTheme>("indigo");
  const [locale, setLocale] = useState<Locale>("en");

  useEffect(() => {
    const savedMode = localStorage.getItem("schoolos:mode") as ColorMode | null;
    const savedAccent = localStorage.getItem("schoolos:accent") as AccentTheme | null;
    const savedLocale = localStorage.getItem("schoolos:locale") as Locale | null;
    if (savedMode === "dark" || savedMode === "light") setMode(savedMode);
    if (savedAccent) setAccent(savedAccent);
    if (savedLocale === "en" || savedLocale === "hi") setLocale(savedLocale);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove("dark", "light");
    root.classList.add(mode);
    root.lang = locale;
    root.setAttribute("data-accent", accent);
    localStorage.setItem("schoolos:mode", mode);
    localStorage.setItem("schoolos:accent", accent);
    localStorage.setItem("schoolos:locale", locale);
  }, [mode, accent, locale]);

  return (
    <PreferencesContext.Provider value={{ mode, setMode, accent, setAccent, locale, setLocale }}>
      <QueryClientProvider client={queryClient}>
        <MotionConfig reducedMotion="user">
          <CapacitorBridge />
          {children}
          <Toaster
            theme={mode}
            position="top-center"
            toastOptions={{
              style: {
                background: "var(--bg-elevated)",
                color: "var(--text-primary)",
                border: "1px solid var(--border-strong)",
              },
            }}
          />
        </MotionConfig>
      </QueryClientProvider>
    </PreferencesContext.Provider>
  );
}
