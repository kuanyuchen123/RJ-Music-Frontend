import "server-only";
import { cookies } from "next/headers";
import { defaultLocale, hasLocale, type Locale } from "@/i18n/config";
import { LOCALE_COOKIE, THEME_COOKIE } from "./preferences";

/** Visitors can edit cookies, so anything unexpected becomes the default. */
export async function getLocale(): Promise<Locale> {
  const value = (await cookies()).get(LOCALE_COOKIE)?.value;
  return value && hasLocale(value) ? value : defaultLocale;
}

export async function getTheme(): Promise<"dark" | "light"> {
  const value = (await cookies()).get(THEME_COOKIE)?.value;
  return value === "light" ? "light" : "dark";
}
