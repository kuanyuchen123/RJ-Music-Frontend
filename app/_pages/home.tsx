import type { Metadata } from "next";
import { MusicExperience } from "@/components/music-experience";
import type { Locale } from "@/i18n/config";
import { languageLinks } from "@/i18n/metadata";

export function homeMetadata(locale: Locale): Metadata {
  return { alternates: languageLinks(locale, "/") };
}

export function HomePage() {
  return <MusicExperience />;
}
