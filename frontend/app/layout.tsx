import type { Viewport } from "next";
import { Figtree, Saira } from "next/font/google";
import { I18nProvider } from "@/components/i18n-provider";
import { QueryProvider } from "@/components/query-provider";
import { getLocale, getTheme } from "@/lib/server-preferences";
import { cn } from "@/lib/utils";
import "./globals.css";

const figtree = Figtree({ variable: "--font-figtree", subsets: ["latin"] });
const saira = Saira({ variable: "--font-saira", subsets: ["latin"] });

// Let full page loads wait for the cookies, so the page opens in the right
// language and theme. Nothing needs to load again to change either one.
export const instant = false;

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const [locale, theme] = await Promise.all([getLocale(), getTheme()]);

  return (
    <html
      lang={locale}
      className={cn(theme === "dark" && "dark", figtree.variable, saira.variable)}
    >
      <body>
        <QueryProvider>
          <I18nProvider initialLocale={locale}>{children}</I18nProvider>
        </QueryProvider>
      </body>
    </html>
  );
}
