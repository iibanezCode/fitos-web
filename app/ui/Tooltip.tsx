"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { cx } from "./classes";
import "./ui.css";

/**
 * A raised label shown while its positioned parent is hovered or holds keyboard focus (DESIGN.md
 * «Feedback»). Escape hides it without moving the pointer or the focus (WCAG 1.4.13); a new hover
 * or focus of the parent, or leaving it, shows it again next time. Decorative: the parent carries
 * the accessible name.
 */
export function Tooltip({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [dismissed, setDismissed] = useState(false);
  useEffect(() => {
    const anchor = ref.current?.parentElement;
    if (!anchor) return;
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setDismissed(true);
    };
    const reset = () => setDismissed(false);
    const resets = ["pointerenter", "pointerleave", "focusin", "focusout"] as const;
    document.addEventListener("keydown", escape);
    for (const name of resets) anchor.addEventListener(name, reset);
    return () => {
      document.removeEventListener("keydown", escape);
      for (const name of resets) anchor.removeEventListener(name, reset);
    };
  }, []);
  return (
    <span ref={ref} className={cx("ui-tooltip", dismissed && "ui-tooltip--dismissed")} aria-hidden="true">
      {children}
    </span>
  );
}
