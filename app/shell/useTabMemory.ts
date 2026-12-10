"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";
import { tabForPath, type Tab } from "./destinations";
import { remember, target } from "./tab-memory";

const RESTORE_MS = 2000;
const INTERACTION = ["wheel", "touchstart", "keydown"] as const;

export function useTabMemory() {
  const pathname = usePathname();
  const search = useSearchParams();
  const router = useRouter();
  const pending = useRef<{ href: string; scrollY: number } | null>(null);
  const restoring = useRef<(() => void) | null>(null);
  const query = search.toString();
  // The route's content loads on the client, so the page can be too short on the first frame.
  // Keep scrolling toward the remembered offset until it is reached, the time runs out or the member takes over.
  function restore(offset: number) {
    const started = performance.now();
    let frame = 0;
    const stop = () => {
      cancelAnimationFrame(frame);
      INTERACTION.forEach((name) => window.removeEventListener(name, stop));
      if (restoring.current === stop) restoring.current = null;
    };
    const step = () => {
      window.scrollTo(0, offset);
      if (Math.abs(window.scrollY - offset) < 1 || performance.now() - started > RESTORE_MS) stop();
      else frame = requestAnimationFrame(step);
    };
    restoring.current?.();
    restoring.current = stop;
    INTERACTION.forEach((name) => window.addEventListener(name, stop, { passive: true }));
    frame = requestAnimationFrame(step);
  }
  useEffect(() => {
    const href = pathname + (query ? `?${query}` : "");
    if (pending.current?.href === href) {
      const offset = pending.current.scrollY;
      pending.current = null;
      restore(offset);
    }
  }, [pathname, query]);
  // Cancelled only on unmount or a new navigation, so a strict-mode effect cycle cannot drop a restore in progress.
  useEffect(() => () => restoring.current?.(), []);
  function navigate(tab: Tab) {
    restoring.current?.();
    const current = tabForPath(pathname);
    if (current) remember(current.id, pathname + window.location.search, window.scrollY);
    const next = target(tab);
    pending.current = next;
    if (next.href === pathname + window.location.search) {
      pending.current = null;
      window.scrollTo(0, next.scrollY);
    } else router.push(next.href, { scroll: false });
  }
  return navigate;
}
