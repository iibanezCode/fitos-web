"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";
import { tabForPath, type Tab } from "./destinations";
import { clearPending, peekPending, remember, setPending, target } from "./tab-memory";

const RESTORE_MS = 2000;
const INTERACTION = ["wheel", "touchstart", "keydown"] as const;

export function useTabMemory() {
  const pathname = usePathname();
  const search = useSearchParams();
  const router = useRouter();
  const restoring = useRef<(() => void) | null>(null);
  const query = search.toString();
  // The route's content loads on the client, so the page can be too short on the first frame.
  // Keep scrolling toward the remembered offset until it is reached, the time runs out or the member takes over.
  function restore(offset: number) {
    const started = performance.now();
    let frame = 0;
    const cancel = () => {
      cancelAnimationFrame(frame);
      INTERACTION.forEach((name) => window.removeEventListener(name, finish));
      if (restoring.current === cancel) restoring.current = null;
    };
    // Finishing (reached, timed out or the member took over) also drops the pending offset; a plain cancel keeps it.
    const finish = () => { cancel(); clearPending(); };
    const step = () => {
      window.scrollTo(0, offset);
      if (Math.abs(window.scrollY - offset) < 1 || performance.now() - started > RESTORE_MS) finish();
      else frame = requestAnimationFrame(step);
    };
    restoring.current?.();
    restoring.current = cancel;
    INTERACTION.forEach((name) => window.addEventListener(name, finish, { passive: true }));
    frame = requestAnimationFrame(step);
  }
  useEffect(() => {
    const href = pathname + (query ? `?${query}` : "");
    const next = peekPending(href);
    if (next) restore(next.scrollY);
  }, [pathname, query]);
  // Cancels only this instance's restore; the pending offset stays so a strict-mode replay or the next Shell can still apply it.
  useEffect(() => () => restoring.current?.(), []);
  function navigate(tab: Tab) {
    restoring.current?.();
    const current = tabForPath(pathname);
    if (current) remember(current.id, pathname + window.location.search, window.scrollY);
    const next = target(tab);
    if (next.href === pathname + window.location.search) {
      clearPending();
      window.scrollTo(0, next.scrollY);
    } else {
      setPending(next);
      router.push(next.href, { scroll: false });
    }
  }
  return navigate;
}
