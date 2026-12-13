import type { ComponentType, ReactNode } from "react";
import "./ui.css";

type IconComponent = ComponentType<{ className?: string; "aria-hidden"?: "true" }>;

/**
 * An empty list or section (DESIGN.md «Empty, loading, and error states»): an icon, a Fraunces
 * title (a heading when level is given), one sentence about what will appear and at most one
 * action. Flat, so a caller may put it in a card.
 */
export function EmptyState({ icon: Icon, title, level, children, action }: { icon?: IconComponent; title: ReactNode; level?: 2 | 3 | 4; children?: ReactNode; action?: ReactNode }) {
  const Title = level ? (`h${level}` as const) : "p";
  return (
    <div className="ui-empty-state">
      {Icon && <Icon className="ui-empty-state-icon" aria-hidden="true" />}
      <Title className="ui-empty-state-title">{title}</Title>
      {children && <p className="ui-empty-state-text">{children}</p>}
      {action && <div className="ui-empty-state-action">{action}</div>}
    </div>
  );
}
