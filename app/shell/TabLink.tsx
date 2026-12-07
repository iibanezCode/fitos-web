"use client";

import Link from "next/link";
import type { MouseEvent, ReactNode } from "react";
import type { Tab } from "./destinations";
import { target } from "./tab-memory";

export function TabLink({ id, active, navigate, children, label, title }: {
  id: Tab; active: boolean; navigate: (tab: Tab) => void; children: ReactNode; label?: string; title?: string;
}) {
  function onClick(event: MouseEvent<HTMLAnchorElement>) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    navigate(id);
  }
  return <Link href={target(id).href} onClick={onClick} aria-current={active ? "page" : undefined} aria-label={label} title={title}>{children}</Link>;
}
