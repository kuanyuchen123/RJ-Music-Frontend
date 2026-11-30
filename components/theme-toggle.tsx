"use client";

import { MoonIcon, SunIcon } from "lucide-react";
import { useLayoutEffect } from "react";
import { useI18n } from "@/components/i18n-provider";
import { Button } from "@/components/ui/button";

export function ThemeToggle() {
  const { dict } = useI18n();

  // React resets the class on its development remount, so apply it again.
  useLayoutEffect(() => {
    try {
      if (localStorage.getItem("theme") === "light")
        document.documentElement.classList.remove("dark");
    } catch {
      // Storage can be blocked. Dark stays on.
    }
  }, []);

  function toggle() {
    const isDark = document.documentElement.classList.toggle("dark");
    try {
      localStorage.setItem("theme", isDark ? "dark" : "light");
    } catch {
      // Storage can be blocked. The theme still changes for this visit.
    }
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
