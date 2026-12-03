"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import {
  detectLocale,
  list as listCopy,
  persistLocale,
  t as translate,
  type Locale,
} from "@/lib/i18n";

interface Ctx {
  locale: Locale;
  setLocale: (l: Locale) => void;
  t: (key: string, vars?: Record<string, string | number>) => string;
  /** list-shaped copy: card grids, faq pairs, privacy bullets */
  L: <T>(key: string) => T[];
}

const LocaleContext = createContext<Ctx | null>(null);

export function LocaleProvider({
  children,
  initial,
}: {
  children: React.ReactNode;
  initial?: Locale;
}) {
  // null until the client environment has been read, so SSR markup stays English
  const [locale, setLocaleState] = useState<Locale | null>(null);
  const active = locale ?? initial ?? "en";

  useEffect(() => {
    if (locale !== null) return;
    const raf = requestAnimationFrame(() => {
      const detected = detectLocale();
      setLocaleState(detected);
      persistLocale(detected);
    });
    return () => cancelAnimationFrame(raf);
  }, [locale]);

  const setLocale = useCallback((l: Locale) => {
    setLocaleState(l);
    persistLocale(l);
  }, []);

  const value = useMemo<Ctx>(
    () => ({
      locale: active,
      setLocale,
      t: (key, vars) => translate(key, active, vars),
      L: <T,>(key: string) => listCopy<T>(key, active),
    }),
    [active, setLocale],
  );

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function useT(): Ctx {
  const ctx = useContext(LocaleContext);
  if (!ctx) throw new Error("useT must be used inside LocaleProvider");
  return ctx;
}
