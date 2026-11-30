"use client";

import { useEffectEvent, useLayoutEffect, useState } from "react";

/**
 * Runs when the visitor leaves the page. Next.js hides recent pages instead of
 * removing them, so an open pop-up would otherwise still be open on return.
 *
 * Returns a number that changes each time. Use it in a pop-up's `key` to remove
 * one that was still animating closed, or it flashes when the page is shown.
 */
export function useOnPageHide(callback: () => void) {
  const [visit, setVisit] = useState(0);
  const onHide = useEffectEvent(callback);

  useLayoutEffect(
    () => () => {
      onHide();
      setVisit((current) => current + 1);
    },
    [],
  );

  return visit;
}
