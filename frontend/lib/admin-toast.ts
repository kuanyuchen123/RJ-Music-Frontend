import { toast } from "@/components/ui/toast";
import { AdminApiError, errorMessage } from "@/lib/admin-api";
import { describeIssue } from "@/lib/issues";

/** An id replaces the last toast that used it, instead of adding another. */
export function toastSuccess(title: string, id?: string) {
  toast.add({ id, title, type: "success" });
}

export function toastError(error: unknown, title?: string) {
  const issues = error instanceof AdminApiError ? error.issues : [];
  const message = errorMessage(error);
  const details = [...(title ? [message] : []), ...issues.map(describeIssue)];
  toast.add({
    title: title ?? message,
    description: details.length > 0 ? details.join(". ") : undefined,
    type: "error",
    priority: "high",
    // Errors take longer to read.
    timeout: 12_000,
  });
}

/**
 * Shows how a change went. Uses the promise rather than mutate's callbacks,
 * which don't run if the button that started it has gone.
 */
export const toastResult = (change: Promise<unknown>, success: string) =>
  change.then(() => toastSuccess(success), toastError);
