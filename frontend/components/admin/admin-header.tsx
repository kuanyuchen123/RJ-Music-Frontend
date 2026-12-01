"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useNavigationGuard } from "@/components/admin/unsaved-changes";
import { ThemeToggle } from "@/components/theme-toggle";

const links = [
  { href: "/admin", label: "Releases" },
  { href: "/admin/bin", label: "Bin" },
];

export function AdminHeader() {
  const pathname = usePathname();
  const guard = useNavigationGuard();

  return (
    <header className="header">
      <Link
        href="/admin"
        className="brand"
        onNavigate={guard("/admin")}
      >
        RJ <span>Admin</span>
      </Link>
      <div className="flex items-center gap-1">
        <nav aria-label="Admin" className="flex">
          {links.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              className="nav-link"
              aria-current={pathname === href ? "page" : undefined}
              onNavigate={guard(href)}
            >
              {label}
            </Link>
          ))}
        </nav>
        <a href="/" target="_blank" rel="noopener" className="nav-link">
          View site
        </a>
        <ThemeToggle />
      </div>
    </header>
  );
}
