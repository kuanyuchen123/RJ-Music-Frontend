/** Each language also needs its own folder in app/, like app/zh-Hant. */
export const locales = ["en", "zh-Hant"] as const;
export type Locale = (typeof locales)[number];

/** Served without a prefix: /about. Others have one: /zh-Hant/about. */
export const defaultLocale: Locale = "en";

/** Content that has its own text in each language, such as an album's genre. */
export type Localized = Record<Locale, string>;

/** Each language in its own words. The short name is used in the top bar. */
export const localeNames: Record<Locale, { short: string; full: string }> = {
  en: { short: "EN", full: "English" },
  "zh-Hant": { short: "中文", full: "繁體中文" },
};

/** Adds the language to a path: "/about" becomes "/zh-Hant/about". */
export function localePath(locale: Locale, path: string) {
  if (locale === defaultLocale) return path;
  return path === "/" ? `/${locale}` : `/${locale}${path}`;
}

/** Fills in placeholders: format("{count} songs", { count: 12 }). */
export function format(
  template: string,
  values: Record<string, string | number>,
) {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in values ? String(values[key]) : match,
  );
}
