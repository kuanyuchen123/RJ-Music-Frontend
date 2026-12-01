"use client";

import { CharacterGallery } from "@/components/character-gallery";
import { useI18n } from "@/components/i18n-provider";

export function CharactersContent() {
  const { dict } = useI18n();

  return (
    <main className="page">
      <h1>{dict.characters.title}</h1>
      <p className="page-intro">{dict.characters.intro}</p>
      <CharacterGallery />
    </main>
  );
}
