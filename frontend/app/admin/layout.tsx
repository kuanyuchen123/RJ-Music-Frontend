import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { AdminHeader } from "@/components/admin/admin-header";
import { UnsavedChangesProvider } from "@/components/admin/unsaved-changes";
import { Toaster } from "@/components/ui/toast";
import { canUseAdmin } from "@/lib/admin-access";

export const metadata: Metadata = {
  title: "Admin | RJ Music AI",
  robots: { index: false, follow: false },
};

// Wait for the access check before showing anything.
export const instant = false;

/**
 * Hides the page when it isn't allowed. The data is protected separately in
 * api/[...path]/route.ts, because layouts don't run again between pages.
 */
export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  if (!canUseAdmin(await headers())) notFound();

  return (
    // The admin page is only in English, whatever language the site is in.
    <div className="admin" lang="en">
      <Toaster>
        <UnsavedChangesProvider>
          <AdminHeader />
          <main className="admin-main">{children}</main>
        </UnsavedChangesProvider>
      </Toaster>
    </div>
  );
}
