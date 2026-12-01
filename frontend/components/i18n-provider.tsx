"use client";

import {
  createContext,
  use,
  useLayoutEffect,
  useMemo,
  useState,
} from "react";
import type { Locale } from "@/i18n/config";
import { dictionaries, type Dictionary } from "@/i18n/dictionaries";
import { LOCALE_COOKIE, savePreference } from "@/lib/preferences";

type I18n = {
  locale: Locale;
  dict: Dictionary;
  setLocale: (locale: Locale) => void;
};

const I18nContext = createContext<I18n | null>(null);

/**
 * Holds the current language. All page text should come from useI18n(), so it
 * changes straight away, even on pages Next.js is keeping in the background.
 */
export function I18nProvider({
  initialLocale,
  children,
}: {
  /** From the visitor's cookie, so the first page is already right. */
  initialLocale: Locale;
  children: React.ReactNode;
}) {
  const [locale, setLocale] = useState(initialLocale);

  const value = useMemo(
    () => ({
      locale,
      dict: dictionaries[locale],
      setLocale: (next: Locale) => {
        savePreference(LOCALE_COOKIE, next);
        setLocale(next);
      },
    }),
    [locale],
  );

  // The server sets this on the first page. This keeps it right after a switch.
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
