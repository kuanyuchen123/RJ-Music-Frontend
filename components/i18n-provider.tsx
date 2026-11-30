"use client";

import { createContext, use, useLayoutEffect, useMemo } from "react";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";

type I18n = { locale: Locale; dict: Dictionary };

const I18nContext = createContext<I18n | null>(null);

/** Gives Client Components the current language. Only its text is sent. */
export function I18nProvider({
  locale,
  dict,
  children,
}: I18n & { children: React.ReactNode }) {
  const value = useMemo(() => ({ locale, dict }), [locale, dict]);

  // <html> stays in place when the language changes, so update it here. Pop-ups
  // are added directly to <body> and rely on it.
  useLayoutEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  return <I18nContext value={value}>{children}</I18nContext>;
}

export function useI18n() {
  const value = use(I18nContext);
  if (!value) throw new Error("useI18n needs I18nProvider.");
  return value;
}
