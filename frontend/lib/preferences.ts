/** Cookies that remember a visitor's choices. The server reads them too. */
export const LOCALE_COOKIE = "locale";
export const THEME_COOKIE = "theme";

const ONE_YEAR = 60 * 60 * 24 * 365;

/** Call this in the browser. If cookies are blocked, nothing is saved. */
export function savePreference(
  name: typeof LOCALE_COOKIE | typeof THEME_COOKIE,
  value: string,
) {
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${name}=${encodeURIComponent(value)}; Path=/; Max-Age=${ONE_YEAR}; SameSite=Lax${secure}`;
}
