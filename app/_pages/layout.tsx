import type { Metadata } from "next";
import { I18nProvider } from "@/components/i18n-provider";
import { PlayerBar } from "@/components/player-bar";
import { SiteHeader } from "@/components/site-header";
import type { Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { siteUrl } from "@/i18n/metadata";

export async function languageMetadata(locale: Locale): Promise<Metadata> {
  const dict = await getDictionary(locale);
  return {
    metadataBase: siteUrl ? new URL(siteUrl) : undefined,
    title: { template: "%s | RJ Music AI", default: "RJ Music AI" },
    description: dict.site.description,
  };
}

export async function LanguageLayout({
  locale,
  children,
}: {
  locale: Locale;
  children: React.ReactNode;
}) {
  const dict = await getDictionary(locale);

  return (
    <I18nProvider locale={locale} dict={dict}>
      <div className="shell" lang={locale}>
        <SiteHeader />
        {children}
        <PlayerBar />
      </div>
    </I18nProvider>
  );
}
