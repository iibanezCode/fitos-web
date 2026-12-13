import type { ReactNode } from "react";
import "./ui.css";

/**
 * The sticky raised bar of a long form or a logger (DESIGN.md «Page structure»): it floats above
 * the content and the safe area at --z-sticky, its actions in equal columns.
 */
export function ActionBar({ children }: { children: ReactNode }) {
  return <footer className="ui-action-bar">{children}</footer>;
}
