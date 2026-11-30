"use client";

import Link from "next/link";
import { useSelectedLayoutSegments } from "next/navigation";
import { useI18n } from "@/components/i18n-provider";
import { Button } from "@/components/ui/button";
import { localeNames, localePath, locales } from "@/i18n/config";

/**
 * Links to this page in the other language. The page is loaded in advance and
 * keeps its scroll position, so only the text appears to change.
 */
export function LanguageSwitch() {
  const { locale } = useI18n();
  const path = `/${useSelectedLayoutSegments().join("/")}`;

  return locales
    .filter((item) => item !== locale)
    .map((item) => (
      <Button
        key={item}
        variant="ghost"
        size="touch"
        className="min-w-11 px-3 text-sm"
        nativeButton={false}
        render={
          <Link
            href={localePath(item, path)}
            prefetch
            scroll={false}
            hrefLang={item}
            lang={item}
            aria-label={localeNames[item].full}
          />
        }
      >
        {localeNames[item].short}
      </Button>
    ));
}
