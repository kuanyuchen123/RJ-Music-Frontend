export const locales = ["en", "zh-Hant"] as const;
export type Locale = (typeof locales)[number];

/** Used until a visitor chooses a language. The choice is saved in a cookie. */
export const defaultLocale: Locale = "en";

/** Content that has its own text in each language, such as an album's genre. */
export type Localized = Record<Locale, string>;

/** Each language in its own words. The short name is used in the top bar. */
export const localeNames: Record<Locale, { short: string; full: string }> = {
  en: { short: "EN", full: "English" },
  "zh-Hant": { short: "中文", full: "繁體中文" },
};

export function hasLocale(value: string): value is Locale {
  return (locales as readonly string[]).includes(value);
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
