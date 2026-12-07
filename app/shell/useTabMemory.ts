"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";
import { tabForPath, type Tab } from "./destinations";
import { remember, target } from "./tab-memory";

export function useTabMemory() {
  const pathname = usePathname();
  const search = useSearchParams();
  const router = useRouter();
  const pending = useRef<{ href: string; scrollY: number } | null>(null);
  const query = search.toString();
  useEffect(() => {
    const href = pathname + (query ? `?${query}` : "");
    if (pending.current?.href === href) {
      const offset = pending.current.scrollY;
      pending.current = null;
      requestAnimationFrame(() => window.scrollTo(0, offset));
    }
  }, [pathname, query]);
  function navigate(tab: Tab) {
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
