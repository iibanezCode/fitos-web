import type { ReactNode } from "react";
import { cx } from "./classes";
import "./ui.css";
import type { MeterVariant } from "./variants";

type MeterProps = {
  label: string;
  /** null when there is no record. */
  value: number | null;
  max: number;
  min?: number;
  /** The value as text, shown beside the bar and read by assistive technology. */
  valueText: string;
  /** The maximum is a goal to reach, not a limit: at or past it the meter is reached, never over. */
  goal?: boolean;
};

function measure({ value, max, min = 0, goal }: MeterProps) {
  const empty = value === null;
  const variant: MeterVariant = empty ? "within" : goal && value >= max ? "reached" : value > max ? "over" : "within";
  const share = empty || max <= min ? 0 : Math.min(Math.max((value - min) / (max - min), 0), 1);
  return { empty, variant, share };
}

function meterAria({ label, value, max, min = 0, valueText }: MeterProps) {
  return {
    role: "meter",
    "aria-label": label,
    "aria-valuemin": min,
    "aria-valuemax": max,
    "aria-valuenow": value ?? undefined,
    "aria-valuetext": value === null ? "sin registro" : valueText,
  } as const;
}

/** A bar meter (DESIGN.md «Meters»): label and value text beside a carved-small track. */
export function Meter({ goal, ...props }: MeterProps) {
  const { empty, variant, share } = measure({ ...props, goal });
  return (
    <div className={cx("ui-meter", `ui-meter--${variant}`, empty && "ui-meter--empty")}>
      <div className="ui-meter-row">
        <span className="ui-meter-label">{props.label}</span>
        <span className="ui-meter-value">{empty ? "sin registro" : props.valueText}</span>
      </div>
      <div className="ui-meter-track" {...meterAria(props)}>
        {!empty && <span className="ui-meter-fill" style={{ inlineSize: `${share * 100}%` }} />}
      </div>
    </div>
  );
}

const RADIUS = 36;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

/** The same meter in a circle, with an optional figure at its centre. */
export function Ring({ figure, goal, ...props }: MeterProps & { figure?: ReactNode }) {
  const { empty, variant, share } = measure({ ...props, goal });
  return (
    <div className={cx("ui-ring", `ui-ring--${variant}`, empty && "ui-ring--empty")} {...meterAria(props)}>
      <svg className="ui-ring-svg" viewBox="0 0 84 84" aria-hidden="true">
        <circle className="ui-ring-track" cx="42" cy="42" r={RADIUS} />
        {!empty && share > 0 && (
          <circle
            className="ui-ring-arc"
            cx="42"
            cy="42"
            r={RADIUS}
            strokeDasharray={`${share * CIRCUMFERENCE} ${CIRCUMFERENCE}`}
            transform="rotate(-90 42 42)"
          />
        )}
      </svg>
      <span className={cx("ui-ring-figure", empty && "ui-ring-missing")} aria-hidden="true">{empty ? "sin registro" : figure}</span>
    </div>
  );
}
