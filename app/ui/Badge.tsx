import { CircleAlert } from "lucide-react";
import type { ReactNode } from "react";
import { cx } from "./classes";
import "./ui.css";
import type { BadgeTone } from "./variants";

/** A flat status pill; always with text (DESIGN.md «Badges, chips, and status»). */
export function Badge({ tone = "neutral", children }: { tone?: BadgeTone; children: ReactNode }) {
  return (
    <span className={cx("ui-badge", `ui-badge--${tone}`)}>
      {tone === "error" && <CircleAlert className="ui-badge-icon" aria-hidden="true" />}
      {children}
    </span>
  );
}

/** A raised pill: static for sources and change pills, or a selectable filter (carved when selected). */
export function Chip({ children, icon, selected, disabled, onClick }: { children: ReactNode; icon?: ReactNode; selected?: boolean; disabled?: boolean; onClick?: () => void }) {
  const content = (
    <>
      {icon && <span className="ui-chip-icon" aria-hidden="true">{icon}</span>}
      {children}
    </>
  );
  if (!onClick) return <span className="ui-chip ui-chip--static">{content}</span>;
  return (
    <button type="button" className={cx("ui-chip", "ui-chip--selectable", selected && "ui-chip--selected")} aria-pressed={Boolean(selected)} disabled={disabled} onClick={onClick}>
      {content}
    </button>
  );
}
