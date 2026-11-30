import { CharactersPage, charactersMetadata } from "@/app/_pages/characters";

export const generateMetadata = () => charactersMetadata("en");

export default function Page() {
  return <CharactersPage locale="en" />;
}
