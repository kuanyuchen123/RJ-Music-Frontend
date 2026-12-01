import { MusicExperience } from "@/components/music-experience";
import { pageMetadata } from "@/i18n/metadata";

export const generateMetadata = () =>
  pageMetadata("/", (dict) => dict.site.description);

export default function HomePage() {
  return <MusicExperience />;
}
