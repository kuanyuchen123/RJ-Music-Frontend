"use client";

import { useRouter } from "next/navigation";
import {
  createContext,
  use,
  useCallback,
  useEffect,
  useMemo,
  useRef,
} from "react";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { useConfirm } from "@/hooks/use-confirm";

type Discard = () => void;
type UnsavedChanges = {
  setDiscard: (discard: Discard | null) => void;
  /** Returns a function for a Link's onNavigate. */
  guard: (href: string) => (event: { preventDefault: () => void }) => void;
};

const UnsavedChangesContext = createContext<UnsavedChanges | null>(null);

/** Asks before an admin link would lose unsaved changes. */
export function UnsavedChangesProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  // Set while there are unsaved changes.
  const discard = useRef<Discard | null>(null);
  const { item: href, open, ask, close, visit } = useConfirm<string>();

  const setDiscard = useCallback((next: Discard | null) => {
    discard.current = next;
  }, []);
  const guard = useCallback(
    (next: string) => (event: { preventDefault: () => void }) => {
      if (!discard.current) return;
      event.preventDefault();
      ask(next);
    },
    [ask],
  );
  const value = useMemo(() => ({ setDiscard, guard }), [setDiscard, guard]);

  return (
    <UnsavedChangesContext value={value}>
      {children}
      <ConfirmDialog
        key={visit}
        open={open}
        title="Leave without saving?"
        description="Your changes will be lost."
        action="Leave"
        cancel="Keep editing"
        onClose={close}
        onConfirm={() => {
          close();
          // Next.js keeps recent pages, so the changes must be cleared too.
          discard.current?.();
          if (href) router.push(href);
        }}
      />
    </UnsavedChangesContext>
  );
}

function useContext() {
  const value = use(UnsavedChangesContext);
  if (!value) throw new Error("This needs UnsavedChangesProvider.");
  return value;
}

/** Use on links that could leave the editor. */
export const useNavigationGuard = () => useContext().guard;

/**
 * Closing or reloading the tab also asks, but only with the browser's own
 * message. Websites can't change that one.
 */
export function useUnsavedChanges(changed: boolean, discard: Discard) {
  const { setDiscard } = useContext();

  useEffect(() => {
    if (!changed) return;
    const ask = (event: BeforeUnloadEvent) => event.preventDefault();
    setDiscard(discard);
    window.addEventListener("beforeunload", ask);
    return () => {
      setDiscard(null);
      window.removeEventListener("beforeunload", ask);
    };
  }, [changed, discard, setDiscard]);
}
