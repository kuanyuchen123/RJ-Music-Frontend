"use client";

import { MoonIcon, SunIcon } from "lucide-react";
import { useI18n } from "@/components/i18n-provider";
import { Button } from "@/components/ui/button";
import { savePreference, THEME_COOKIE } from "@/lib/preferences";

/** Changes the theme now. The server reads the cookie on the next visit. */
export function ThemeToggle() {
  const { dict } = useI18n();

  function toggle() {
    const isDark = document.documentElement.classList.toggle("dark");
    savePreference(THEME_COOKIE, isDark ? "dark" : "light");
  }

  return (
    <Button
      variant="ghost"
      size="icon-touch"
      onClick={toggle}
      aria-label={dict.nav.toggleTheme}
    >
      <SunIcon className="hidden size-5 dark:block" />
      <MoonIcon className="size-5 dark:hidden" />
    </Button>
  );
}
