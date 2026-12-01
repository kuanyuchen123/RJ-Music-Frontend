import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

/**
 * Keeps its space straight away, but only appears after a short delay, so quick
 * loads don't flash.
 */
function Loading({
  label,
  className,
  children,
}: {
  label: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div role="status">
      <span className="sr-only">{label}</span>
      <div
        aria-hidden="true"
        className={cn(
          "animate-in delay-150 duration-300 fill-mode-both fade-in-0",
          className,
        )}
      >
        {children}
      </div>
    </div>
  );
}

export function ListLoading({ label }: { label: string }) {
  return (
    <Loading label={label} className="border-t">
      {Array.from({ length: 6 }, (_, index) => (
        <div
          key={index}
          className="flex flex-wrap items-center gap-4 border-b py-3.5"
        >
          <div className="flex grow basis-72 items-center gap-4">
            <Skeleton className="size-14 shrink-0" />
            <div className="flex grow flex-col gap-2">
              <Skeleton className="h-4 w-2/3 max-w-56" />
              <Skeleton className="h-4 w-1/2 max-w-40" />
            </div>
          </div>
          <Skeleton className="h-11 w-48 rounded-full" />
        </div>
      ))}
    </Loading>
  );
}

export function EditorLoading() {
  return (
    <Loading
      label="Loading the release"
      className="flex max-w-3xl flex-col gap-8"
    >
      <Skeleton className="h-9 w-64 max-w-full" />
      {Array.from({ length: 2 }, (_, section) => (
        <div key={section} className="flex flex-col gap-5">
          <Skeleton className="h-5 w-24" />
          <Skeleton className="h-11 w-full" />
          <div className="grid gap-5 sm:grid-cols-2">
            {Array.from({ length: 4 }, (_, field) => (
              <Skeleton key={field} className="h-11 w-full" />
            ))}
          </div>
        </div>
      ))}
    </Loading>
  );
}
