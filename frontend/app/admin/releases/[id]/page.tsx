import { Suspense } from "react";
import { EditorLoading } from "@/components/admin/loading";
import { EditRelease } from "@/components/admin/release-editor";

export default function ReleasePage({
  params,
}: PageProps<"/admin/releases/[id]">) {
  // Shows the loading animation until the ID in the address is ready.
  return (
    <Suspense fallback={<EditorLoading />}>
      {params.then(({ id }) => (
        <EditRelease key={id} id={id} />
      ))}
    </Suspense>
  );
}
