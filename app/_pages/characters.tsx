import type { Metadata } from "next";
import { CharacterGallery } from "@/components/character-gallery";
import type { Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { languageLinks } from "@/i18n/metadata";

export async function charactersMetadata(locale: Locale): Promise<Metadata> {
  const dict = await getDictionary(locale);
  return {
    title: dict.characters.title,
    description: dict.characters.description,
    alternates: languageLinks(locale, "/characters"),
  };
}

export async function CharactersPage({ locale }: { locale: Locale }) {
  const dict = await getDictionary(locale);

  return (
    <main className="page">
      <h1>{dict.characters.title}</h1>
      <p className="page-intro">{dict.characters.intro}</p>
      <CharacterGallery />
    </main>
  );
}
