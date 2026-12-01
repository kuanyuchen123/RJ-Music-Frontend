import { ActionButton } from "@/components/admin/action-button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { errorMessage, type Issue } from "@/lib/admin-api";
import { describeIssue } from "@/lib/issues";

/**
 * For problems to fix on this page. How a change went is shown in a toast
 * instead. See lib/admin-toast.ts.
 */
export function Notice({
  title,
  issues = [],
}: {
  title: string;
  issues?: Issue[];
}) {
  return (
    <Alert variant="destructive" role="alert">
      <AlertTitle>{title}</AlertTitle>
      {issues.length > 0 && (
        <AlertDescription>
          <ul className="list-disc pl-5">
            {issues.map(describeIssue).map((text) => (
              <li key={text}>{text}</li>
            ))}
          </ul>
        </AlertDescription>
      )}
    </Alert>
  );
}

/** For when a page's data couldn't be loaded. */
export function LoadError({
  error,
  retrying,
  onRetry,
}: {
  error: unknown;
  retrying: boolean;
  onRetry: () => void;
}) {
  return (
    <div className="flex flex-col items-start gap-4">
      <Notice title={errorMessage(error)} />
      <ActionButton
        size="touch"
        className="max-md:px-5"
        pending={retrying}
        onClick={onRetry}
      >
        Try again
      </ActionButton>
    </div>
  );
}
