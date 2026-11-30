import { HomePage, homeMetadata } from "@/app/_pages/home";

export const generateMetadata = () => homeMetadata("zh-Hant");

export default function Page() {
  return <HomePage />;
}
