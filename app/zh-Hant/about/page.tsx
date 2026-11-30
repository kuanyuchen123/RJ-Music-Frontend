import { AboutPage, aboutMetadata } from "@/app/_pages/about";

export const generateMetadata = () => aboutMetadata("zh-Hant");

export default function Page() {
  return <AboutPage locale="zh-Hant" />;
}
