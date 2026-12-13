import { CircleAlert, Info, Sparkles, TriangleAlert } from "lucide-react";
import type { ReactNode } from "react";
import { cx } from "./classes";
import "./ui.css";
import type { CalloutTone } from "./variants";

const ICONS = { info: Info, caution: CircleAlert, error: TriangleAlert, estimate: Sparkles } as const;

/**
 * A carved block with an icon, a bold first line, the detail and optional actions
 * (DESIGN.md «Feedback»). role="alert" only with alert: errors that need attention now. With
 * level the title is a heading of that level instead of a paragraph.
 */
export function Callout({ tone = "info", title, children, actions, alert, level }: { tone?: CalloutTone; title: ReactNode; children?: ReactNode; actions?: ReactNode; alert?: boolean; level?: 2 | 3 }) {
  const Icon = ICONS[tone];
  const Title = level ? (`h${level}` as const) : "p";
  return (
    <div className={cx("ui-callout", `ui-callout--${tone}`)} role={alert ? "alert" : undefined}>
      <Icon className="ui-callout-icon" aria-hidden="true" />
      <div className="ui-callout-body">
        <Title className="ui-callout-title">{title}</Title>
        {children && <div className="ui-callout-detail">{children}</div>}
      </div>
      {actions && <div className="ui-callout-actions">{actions}</div>}
    </div>
  );
}
