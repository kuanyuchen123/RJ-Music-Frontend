import { CharactersPage, charactersMetadata } from "@/app/_pages/characters";

export const generateMetadata = () => charactersMetadata("zh-Hant");

export default function Page() {
  return <CharactersPage locale="zh-Hant" />;
}
