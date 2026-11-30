import type { Viewport } from "next";
import { Figtree, Saira } from "next/font/google";
import { MusicProvider } from "@/components/music-provider";
import { defaultLocale, locales } from "@/i18n/config";
import { cn } from "@/lib/utils";
import "./globals.css";

const figtree = Figtree({ variable: "--font-figtree", subsets: ["latin"] });
const saira = Saira({ variable: "--font-saira", subsets: ["latin"] });

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

// Runs before the first paint. Applies a saved light theme (dark is the
// default) and sets the page language from the address. I18nProvider updates
// the language after that.
const startScript = `(function(){var d=document.documentElement,l=location.pathname.split("/")[1];if(${JSON.stringify(locales)}.indexOf(l)>-1)d.lang=l;try{if(localStorage.getItem("theme")==="light")d.classList.remove("dark")}catch(e){}})()`;

/**
 * Shared by every language, so changing language doesn't reload the page or
 * reset the theme, selected album or preview. It can't tell which language is
 * showing, so LanguageLayout also sets the language on the content.
 */
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang={defaultLocale}
      className={cn("dark", figtree.variable, saira.variable)}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: startScript }} />
      </head>
      <body>
        <MusicProvider>{children}</MusicProvider>
      </body>
    </html>
  );
}
