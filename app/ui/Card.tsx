import Link from "next/link";
import { ChevronRight } from "lucide-react";
import type { ReactNode } from "react";
import { cx } from "./classes";
import "./ui.css";
import type { CardVariant, ListRowVariant, StatSize } from "./variants";

type CardElement = "section" | "article" | "div" | "ul" | "ol";

/** Content container (DESIGN.md «Cards»): carved by default, raised for a decision, flat for grouping. */
export function Card({
  variant = "carved",
  as: Element = "div",
  children,
  ...aria
}: {
  variant?: CardVariant;
  as?: CardElement;
  children: ReactNode;
  "aria-label"?: string;
  "aria-labelledby"?: string;
}) {
  return (
    <Element {...aria} className={cx("ui-card", `ui-card--${variant}`, (Element === "ul" || Element === "ol") && "ui-card--list")}>
      {children}
    </Element>
  );
}

/** A row of a carved list: plain, with an action, a whole-row link with a chevron, or selected (raised). */
export function ListRow({
  title,
  detail,
  value,
  action,
  href,
  selected,
}: {
  title: ReactNode;
  detail?: ReactNode;
  value?: ReactNode;
  action?: ReactNode;
  href?: string;
  selected?: boolean;
}) {
  const variant: ListRowVariant = selected ? "selected" : href ? "link" : action ? "action" : "plain";
  const body = (
    <>
      <span className="ui-list-row-text">
        <span className="ui-list-row-title">{title}</span>
        {detail && <span className="ui-list-row-detail">{detail}</span>}
      </span>
      {value !== undefined && <span className="ui-list-row-value">{value}</span>}
    </>
  );
  return (
    <li className={cx("ui-list-row", `ui-list-row--${variant}`)} aria-current={selected ? "true" : undefined}>
      {href ? (
        <Link className="ui-list-row-link" href={href}>
          {body}
          <ChevronRight className="ui-list-row-chevron" aria-hidden="true" />
        </Link>
      ) : (
        <div className="ui-list-row-body">
          {body}
          {action && <span className="ui-list-row-action">{action}</span>}
        </div>
      )}
    </li>
  );
}

/** A figure: label, value in Fraunces with its unit, optional change pill, goal and provenance caption. */
export function Stat({
  label,
  value,
  unit,
  change,
  goal,
  caption,
  size = "compact",
}: {
  label: ReactNode;
  /** Formatted by the caller; null when there is no record. */
  value: string | null;
  unit?: string;
  change?: ReactNode;
  goal?: ReactNode;
  caption?: ReactNode;
  size?: StatSize;
}) {
  const empty = value === null;
  return (
    <div className={cx("ui-stat", `ui-stat--${size}`, empty && "ui-stat--empty")}>
      <span className="ui-stat-label">{label}</span>
      <span className="ui-stat-figure">
        {empty ? (
          <span className="ui-stat-missing">sin registro</span>
        ) : (
          <>
            <span className="ui-stat-value">{value}</span>
            {/* Read as «78,4 kg»; whitespace between flex items does not render. */}
            {unit && " "}
            {unit && <span className="ui-stat-unit">{unit}</span>}
          </>
        )}
        {change && !empty && <span className="ui-stat-change">{change}</span>}
      </span>
      {goal && <span className="ui-stat-goal">{goal}</span>}
      {caption && <span className="ui-stat-caption">{caption}</span>}
    </div>
  );
}
