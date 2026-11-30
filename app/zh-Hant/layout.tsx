import { LanguageLayout, languageMetadata } from "@/app/_pages/layout";

export const generateMetadata = () => languageMetadata("zh-Hant");

export default function Layout({ children }: { children: React.ReactNode }) {
  return <LanguageLayout locale="zh-Hant">{children}</LanguageLayout>;
}
