import { CharactersContent } from "@/components/characters-content";
import { pageMetadata } from "@/i18n/metadata";

export const generateMetadata = () =>
  pageMetadata("/characters", (dict) => dict.characters.description);

export default function CharactersPage() {
  return <CharactersContent />;
}
