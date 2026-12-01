"use client";

import { useSelectedLayoutSegment } from "next/navigation";
import { useI18n } from "@/components/i18n-provider";

const SITE_NAME = "RJ Music AI";

/** React puts this in <head> and updates it when the page or language changes. */
export function PageTitle() {
  const { dict } = useI18n();
  const segment = useSelectedLayoutSegment();
  const page =
    segment === "characters" || segment === "about"
      ? dict[segment].title
      : null;

  return <title>{page ? `${page} | ${SITE_NAME}` : SITE_NAME}</title>;
}
