"use client";

import { MenuIcon } from "lucide-react";
import Link from "next/link";
import { useSelectedLayoutSegment } from "next/navigation";
import { useState } from "react";
import { useI18n } from "@/components/i18n-provider";
import { LanguageSwitch } from "@/components/language-switch";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer";

// The segment is the first part of the address. The main page has none.
const pages = [
  { segment: null, key: "music" },
  { segment: "characters", key: "characters" },
  { segment: "about", key: "about" },
] as const;

export function SiteHeader() {
  const { dict } = useI18n();
  const selected = useSelectedLayoutSegment();
  const [menuOpen, setMenuOpen] = useState(false);
  const links = pages.map(({ segment, key }) => ({
    href: segment ? `/${segment}` : "/",
    label: dict.nav[key],
    current: selected === segment ? ("page" as const) : undefined,
  }));

  return (
    <header className="header">
      <Link href="/" className="brand">
        RJ <span>Music AI</span>
      </Link>

      <div className="flex items-center gap-1">
        <nav aria-label={dict.nav.label} className="mr-2 hidden md:flex">
          {links.map(({ href, label, current }) => (
            <Link
              key={href}
              href={href}
              aria-current={current}
              className="nav-link"
            >
              {label}
            </Link>
          ))}
        </nav>

        <LanguageSwitch />
        <ThemeToggle />

        <Drawer
          open={menuOpen}
          onOpenChange={(open) => setMenuOpen(open)}
          showSwipeHandle
        >
          <DrawerTrigger
            render={
              <Button
                variant="ghost"
                size="icon-touch"
                className="md:hidden"
                aria-label={dict.nav.openMenu}
              />
            }
          >
            <MenuIcon />
          </DrawerTrigger>
          <DrawerContent>
            <DrawerHeader>
              <DrawerTitle className="sr-only">{dict.nav.menu}</DrawerTitle>
            </DrawerHeader>
            <nav
              aria-label={dict.nav.label}
              className="flex flex-col px-4 pb-[calc(1rem+env(safe-area-inset-bottom,0px))]"
            >
              {links.map(({ href, label, current }) => (
                <Link
                  key={href}
                  href={href}
                  aria-current={current}
                  className="menu-link"
                  onClick={() => setMenuOpen(false)}
                >
                  {label}
                </Link>
              ))}
            </nav>
          </DrawerContent>
        </Drawer>
      </div>
    </header>
  );
}
