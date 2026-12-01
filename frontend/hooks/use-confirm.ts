"use client";

import { useCallback, useState } from "react";
import { useOnPageHide } from "@/hooks/use-on-page-hide";

/**
 * Remembers what a confirmation is about. The item is kept after closing, so
 * the text doesn't change while the dialog fades out.
 */
export function useConfirm<Item>() {
  const [item, setItem] = useState<Item | null>(null);
  const [open, setOpen] = useState(false);

  const ask = useCallback((next: Item) => {
    setItem(next);
    setOpen(true);
  }, []);
  const close = useCallback(() => setOpen(false), []);
  const visit = useOnPageHide(close);

  return { item, open, ask, close, visit };
}
