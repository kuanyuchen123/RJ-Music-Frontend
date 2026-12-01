import { AboutContent } from "@/components/about-content";
import { pageMetadata } from "@/i18n/metadata";

export const generateMetadata = () =>
  pageMetadata("/about", (dict) => dict.about.description);

export default function AboutPage() {
  return <AboutContent />;
}
