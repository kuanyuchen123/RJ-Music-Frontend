import type { PublicCatalog } from "@rj-music/shared";
import { connection } from "next/server";
import { Suspense } from "react";
import { CatalogLoader, CatalogLoading } from "@/components/catalog-loader";
import { PageTitle } from "@/components/page-title";
import { SiteHeader } from "@/components/site-header";
import { loadCatalog } from "@/lib/catalog";

const LOADING_DELAY_MS = 300;

// Wait briefly for the albums when coming from outside these pages. Moving
// between these pages doesn't load them again.
export const instant = false;

/** The public pages. (site) isn't part of the address. */
export default async function SiteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Nothing below should run during a build, including the timer.
  await connection();

  // Usually the albums are ready in time, so the page appears complete and
  // doesn't flicker. If not, show a loading animation while they arrive.
  const loading = loadCatalog();
  const tooSlow = Symbol();
  const result = await Promise.race([
    loading,
    new Promise<typeof tooSlow>((resolve) =>
      setTimeout(() => resolve(tooSlow), LOADING_DELAY_MS),
    ),
  ]);

  return (
    <div className="shell">
      <PageTitle />
      <SiteHeader />
      {result === tooSlow ? (
        <Suspense fallback={<CatalogLoading />}>
          <SlowCatalog loading={loading}>{children}</SlowCatalog>
        </Suspense>
      ) : (
        <CatalogLoader initialCatalog={result}>{children}</CatalogLoader>
      )}
    </div>
  );
}

async function SlowCatalog({
  loading,
  children,
}: {
  loading: Promise<PublicCatalog | null>;
  children: React.ReactNode;
}) {
  return (
    <CatalogLoader initialCatalog={await loading}>{children}</CatalogLoader>
  );
}
