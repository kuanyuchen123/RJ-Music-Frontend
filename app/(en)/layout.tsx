import { LanguageLayout, languageMetadata } from "@/app/_pages/layout";

export const generateMetadata = () => languageMetadata("en");

export default function Layout({ children }: { children: React.ReactNode }) {
  return <LanguageLayout locale="en">{children}</LanguageLayout>;
}
