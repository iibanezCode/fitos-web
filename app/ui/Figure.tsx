import type { ReactNode } from "react";
import { cx } from "./classes";
import "./ui.css";

/**
 * A figure of a stat grid: a term and its value, placed inside the caller's description list
 * (dl). The value is one formatted text («5,20 km»); without it the caller's missing text shows.
 */
export function Figure({ label, value, missing }: { label: ReactNode; value: string | null; missing?: ReactNode }) {
  const empty = value === null;
  return (
    <div className={cx("ui-figure", empty && "ui-figure--empty")}>
      <dt className="ui-figure-label">{label}</dt>
      <dd className="ui-figure-value">{empty ? missing : value}</dd>
    </div>
  );
}
