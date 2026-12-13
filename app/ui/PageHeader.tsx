import type { ReactNode } from "react";
import "./ui.css";

/**
 * The page title (DESIGN.md «Page structure»): the only place an h1 is rendered. With only a
 * title it is the bare heading, so the screen's own wrappers and selectors keep their place; an
 * eyebrow, a subtitle or children (segments, actions) wrap it in a header.
 */
export function PageHeader({ title, id, eyebrow, subtitle, children }: { title: ReactNode; id?: string; eyebrow?: ReactNode; subtitle?: ReactNode; children?: ReactNode }) {
  const heading = <h1 id={id} className="ui-page-header-title">{title}</h1>;
  if (!eyebrow && !subtitle && !children) return heading;
  return (
    <header className="ui-page-header">
      {eyebrow && <p className="ui-page-header-eyebrow">{eyebrow}</p>}
      {heading}
      {subtitle && <p className="ui-page-header-subtitle">{subtitle}</p>}
      {children && <div className="ui-page-header-slot">{children}</div>}
    </header>
  );
}
