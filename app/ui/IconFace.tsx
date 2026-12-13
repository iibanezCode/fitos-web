import type { ReactNode } from "react";
import "./ui.css";

/**
 * The raised 44 px face of an icon control whose element belongs to the caller, such as a link of
 * the top bar (DESIGN.md «Buttons», IconButton): it lifts on hover, presses on :active and is
 * carved while its control is the current page. Decorative: the control carries the name.
 */
export function IconFace({ icon }: { icon: ReactNode }) {
  return (
    <span className="ui-icon-face" aria-hidden="true">
      {icon}
    </span>
  );
}
