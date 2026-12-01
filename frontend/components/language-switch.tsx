"use client";

import { useI18n } from "@/components/i18n-provider";
import { Button } from "@/components/ui/button";
import { localeNames, locales } from "@/i18n/config";

/** Changes the text straight away and saves the choice in a cookie. */
export function LanguageSwitch() {
  const { locale, setLocale } = useI18n();

  // One button that changes, rather than one per language, so keyboard focus
  // stays on it after switching.
  const next = locales[(locales.indexOf(locale) + 1) % locales.length];

  return (
    <Button
      variant="ghost"
      size="touch"
      className="min-w-11 px-3 text-sm"
      lang={next}
      aria-label={localeNames[next].full}
      onClick={() => setLocale(next)}
    >
      {localeNames[next].short}
    </Button>
  );
}
