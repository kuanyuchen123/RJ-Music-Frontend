import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";

/**
 * A button for something that takes a moment. While it waits, it keeps its size,
 * colour and focus. The spinner only appears after a short delay, so quick
 * changes don't flash.
 */
export function ActionButton({
  pending,
  disabled,
  className,
  children,
  ...props
}: React.ComponentProps<typeof Button> & { pending: boolean }) {
  return (
    <Button
      disabled={disabled || pending}
      focusableWhenDisabled={pending}
      aria-busy={pending}
      className={cn("relative", className)}
      {...props}
    >
      <span
        className={cn(
          "flex items-center gap-2",
          pending && "opacity-0 transition-opacity delay-150 duration-0",
        )}
      >
        {children}
      </span>
      {pending && (
        <span className="absolute inset-0 grid animate-in place-items-center delay-150 fill-mode-both fade-in-0">
          <Spinner />
        </span>
      )}
    </Button>
  );
}
