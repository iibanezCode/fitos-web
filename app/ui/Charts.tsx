"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode, type RefObject } from "react";
import { linearScale, roundTicks, smoothPath, type Point } from "./chart";
import { cx } from "./classes";
import "./ui.css";

// The chart family (DESIGN.md «Charts», DSN-R07): own SVG, the figure first is the caller's Stat,
// the chart sits in a carved well whose plot fills its width, the axis and every label are HTML at
// their real size, the ticks are round, a point shows its value and date on hover, touch and keys,
// and the stroke draws or the bars grow only without reduced motion.

export type ChartPoint = { date: string; value: number; /** Replaces the value in the tooltip («Sin registro»). */ text?: string };
export type ChartGoal = { value: number; label: string };
export type AxisMark = { text: string; top: string };

const WIDTH = 640;
const INSET_X = 8;
const INSET_Y = 10;

const time = (date: string) => new Date(date + "T12:00:00Z").getTime();
const shortDay = new Intl.DateTimeFormat("es-ES", { day: "numeric", month: "short", timeZone: "UTC" });
const formatShort = (date: string) => shortDay.format(new Date(date + "T12:00:00Z"));
const percent = (value: number, total: number) => `${((value / total) * 100).toFixed(2)}%`;

/** Axis labels as real-size HTML. The hidden in-flow sizer holds every label so the max-content column is as wide as the widest one and no label can start left of its chart. */
export function ChartAxis({ marks }: { marks: AxisMark[] }) {
  return (
    <div className="ui-chart-axis" aria-hidden="true">
      {marks.map((mark) => (
        <span key={mark.text + mark.top} style={{ top: mark.top }}>
          {mark.text}
        </span>
      ))}
      <i className="ui-chart-axis-size">
        {marks.map((mark) => (
          <b key={mark.text + mark.top}>{mark.text}</b>
        ))}
      </i>
    </div>
  );
}

/** The width of the svg's grid cell, so the viewBox draws 1:1 and the plot spans the well (640 until measured). */
function useMeasuredWidth(ref: RefObject<SVGSVGElement | null>): number {
  const [width, setWidth] = useState(WIDTH);
  useEffect(() => {
    const element = ref.current;
    if (!element || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver((entries) => {
      const measured = Math.round(entries[0]?.contentRect.width ?? 0);
      if (measured > 0) setWidth(measured);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref]);
  return width;
}

/** The selected point: pointer (mouse, pen or touch) by nearest x, arrows one at a time, Home and End, Escape hides. */
function usePointSelection(svg: RefObject<SVGSVGElement | null>, xs: number[], width: number) {
  const [active, setActive] = useState<number | null>(null);
  const count = xs.length;
  useEffect(() => {
    if (active === null) return;
    const escape = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") setActive(null);
    };
    document.addEventListener("keydown", escape);
    return () => document.removeEventListener("keydown", escape);
  }, [active]);
  const current = active !== null && active < count ? active : null;
  function pick(event: PointerEvent<SVGSVGElement>) {
    const box = svg.current?.getBoundingClientRect();
    if (!box || box.width <= 0 || count === 0) return;
    const x = ((event.clientX - box.left) / box.width) * width;
    let best = 0;
    for (let index = 1; index < count; index++) if (Math.abs(xs[index] - x) < Math.abs(xs[best] - x)) best = index;
    setActive(best);
  }
  function key(event: KeyboardEvent<SVGSVGElement>) {
    if (count === 0) return;
    const last = count - 1;
    let next: number | null;
    if (event.key === "Escape") next = null;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = last;
    else if (event.key === "ArrowLeft") next = current === null ? last : Math.max(0, current - 1);
    else if (event.key === "ArrowRight") next = current === null ? last : Math.min(last, current + 1);
    else return;
    event.preventDefault();
    setActive(next);
  }
  const handlers = {
    onPointerMove: pick,
    onPointerDown: pick,
    onPointerLeave: (event: PointerEvent<SVGSVGElement>) => {
      if (event.pointerType !== "touch") setActive(null);
    },
    onBlur: () => setActive(null),
    onKeyDown: key,
  };
  return { active: current, handlers };
}

type Overlay = { tooltip: { x: number; y: number; value: string; date: string } | null; labels: ReactNode };

/** The carved well: axis column, the measured svg, an overlay for HTML labels and the tooltip, and the end dates. */
function Frame({
  kind,
  label,
  describedBy,
  svg,
  width,
  height,
  marks,
  dates,
  handlers,
  overlay,
  children,
}: {
  kind: "line" | "bar";
  label: string;
  describedBy: string;
  svg: RefObject<SVGSVGElement | null>;
  width: number;
  height: number;
  marks: AxisMark[];
  dates: [string, string];
  handlers: ReturnType<typeof usePointSelection>["handlers"];
  overlay: Overlay;
  children: ReactNode;
}) {
  const tip = overlay.tooltip;
  const side = tip ? (tip.x / width < 0.18 ? "start" : tip.x / width > 0.82 ? "end" : "middle") : "middle";
  return (
    <div className={cx("ui-chart", `ui-${kind}-chart`)}>
      <ChartAxis marks={marks} />
      <svg
        ref={svg}
        className="ui-chart-svg"
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={label}
        aria-describedby={describedBy}
        tabIndex={0}
        {...handlers}
      >
        {children}
      </svg>
      <div className="ui-chart-overlay">
        {overlay.labels}
        <div
          className={cx("ui-chart-tooltip", `ui-chart-tooltip--${side}`)}
          aria-live="polite"
          hidden={!tip}
          style={tip ? { left: percent(tip.x, width), top: percent(tip.y, height) } : undefined}
        >
          {tip && (
            <>
              <b className="ui-chart-tooltip-value">{tip.value}</b>
              <span className="ui-chart-tooltip-date">{tip.date}</span>
            </>
          )}
        </div>
      </div>
      <div className="ui-chart-dates" aria-hidden="true">
        <span>{dates[0]}</span>
        <span>{dates[1]}</span>
      </div>
    </div>
  );
}

type Common = {
  points: ChartPoint[];
  label: string;
  describedBy: string;
  /** Formats axis ticks and, with the unit, the tooltip value; never adds the unit itself. */
  format: (value: number) => string;
  unit?: string;
  formatDate?: (date: string) => string;
  height?: number;
};

const valueText = (point: ChartPoint, format: (value: number) => string, unit?: string) => point.text ?? (unit ? `${format(point.value)} ${unit}` : format(point.value));

/**
 * A line chart: the raw points dimmed with the last one highlighted, an optional server trend as
 * series 1 (smoothed, with a light area and its direct label), or the points joined with straight
 * segments (`connect`), and an optional dashed goal line with its label inside the plot.
 */
export function LineChart({
  points,
  trend = null,
  goal = null,
  connect = false,
  label,
  describedBy,
  format,
  unit,
  formatDate = formatShort,
  height = 200,
}: Common & { trend?: ChartPoint[] | null; goal?: ChartGoal | null; connect?: boolean }) {
  const svg = useRef<SVGSVGElement>(null);
  const width = useMeasuredWidth(svg);
  const sorted = [...points].sort((a, b) => time(a.date) - time(b.date));
  const line = trend && trend.length > 1 ? [...trend].sort((a, b) => time(a.date) - time(b.date)) : null;
  const all = [...sorted, ...(line ?? [])];
  const levels = [...all.map((point) => point.value), ...(goal ? [goal.value] : [])];
  const ticks = roundTicks(Math.min(...levels), Math.max(...levels));
  const y = linearScale([ticks[0], ticks[2]], [height - INSET_Y, INSET_Y]);
  const times = all.map((point) => time(point.date));
  const t0 = Math.min(...times);
  const t1 = Math.max(...times);
  const x = linearScale([t0, t1], [INSET_X, width - INSET_X]);
  const xs = sorted.map((point) => x(time(point.date)));
  const { active, handlers } = usePointSelection(svg, xs, width);
  const trendPoints: Point[] | null = line && line.map((point) => [x(time(point.date)), y(point.value)]);
  const path = trendPoints ? smoothPath(trendPoints) : "";
  const end = trendPoints?.[trendPoints.length - 1];
  const chosen = active !== null ? sorted[active] : null;
  const first = all.reduce((a, b) => (time(b.date) < time(a.date) ? b : a)).date;
  const last = all.reduce((a, b) => (time(b.date) > time(a.date) ? b : a)).date;
  return (
    <Frame
      kind="line"
      label={label}
      describedBy={describedBy}
      svg={svg}
      width={width}
      height={height}
      marks={[...ticks].reverse().map((tick) => ({ text: format(tick), top: percent(y(tick), height) }))}
      dates={[formatShort(first), formatShort(last)]}
      handlers={handlers}
      overlay={{
        tooltip: chosen && active !== null ? { x: xs[active], y: y(chosen.value), value: valueText(chosen, format, unit), date: formatDate(chosen.date) } : null,
        labels: (
          <>
            {goal && (
              <span className="ui-chart-goal-label" style={{ top: percent(y(goal.value), height) }}>
                {goal.label}
              </span>
            )}
            {end && (
              <span className="ui-chart-label" style={{ top: percent(end[1], height) }}>
                Tendencia
              </span>
            )}
          </>
        ),
      }}
    >
      {ticks.map((tick) => (
        <line key={tick} className="ui-chart-grid" x1={0} x2={width} y1={y(tick)} y2={y(tick)} />
      ))}
      {goal && <line className="ui-chart-goal" x1={0} x2={width} y1={y(goal.value)} y2={y(goal.value)} />}
      {trendPoints && path && (
        <>
          <path className="ui-chart-area" d={`${path} L${trendPoints[trendPoints.length - 1][0].toFixed(1)} ${height - INSET_Y} L${trendPoints[0][0].toFixed(1)} ${height - INSET_Y} Z`} />
          <path className="ui-chart-trend" data-series="Tendencia" d={path} pathLength={1} />
        </>
      )}
      {!trendPoints && connect && sorted.length > 1 && (
        <polyline className="ui-chart-line" data-series={label} points={sorted.map((point, index) => `${xs[index].toFixed(1)},${y(point.value).toFixed(1)}`).join(" ")} pathLength={1} />
      )}
      {chosen && active !== null && <line className="ui-chart-guide" x1={xs[active]} x2={xs[active]} y1={INSET_Y} y2={height - INSET_Y} />}
      {sorted.map((point, index) => (
        <circle
          key={point.date}
          className={cx("ui-chart-point", trendPoints && "ui-chart-point--raw", index === sorted.length - 1 && "ui-chart-point--last", index === active && "ui-chart-point--active")}
          cx={xs[index]}
          cy={y(point.value)}
          r={index === active ? 5.5 : index === sorted.length - 1 ? 4.5 : 3.5}
        />
      ))}
    </Frame>
  );
}

/** Bars from zero, the current (last) one in full colour and the others lighter. */
export function BarChart({ points, label, describedBy, format, unit, formatDate = formatShort, height = 180 }: Common) {
  const svg = useRef<SVGSVGElement>(null);
  const width = useMeasuredWidth(svg);
  const ticks = roundTicks(0, Math.max(...points.map((point) => point.value), 0), { fromZero: true });
  const y = linearScale([ticks[0], ticks[2]], [height - INSET_Y, INSET_Y]);
  const slot = (width - 2 * INSET_X) / Math.max(points.length, 1);
  const bar = Math.max(slot * 0.68, 2);
  const xs = points.map((_, index) => INSET_X + index * slot + slot / 2);
  const { active, handlers } = usePointSelection(svg, xs, width);
  const chosen = active !== null ? points[active] : null;
  return (
    <Frame
      kind="bar"
      label={label}
      describedBy={describedBy}
      svg={svg}
      width={width}
      height={height}
      marks={[...ticks].reverse().map((tick) => ({ text: format(tick), top: percent(y(tick), height) }))}
      dates={[formatShort(points[0].date), formatShort(points[points.length - 1].date)]}
      handlers={handlers}
      overlay={{
        tooltip: chosen && active !== null ? { x: xs[active], y: y(chosen.value), value: valueText(chosen, format, unit), date: formatDate(chosen.date) } : null,
        labels: null,
      }}
    >
      {ticks.map((tick) => (
        <line key={tick} className="ui-chart-grid" x1={0} x2={width} y1={y(tick)} y2={y(tick)} />
      ))}
      <g data-series={label}>
        {points.map((point, index) => (
          <rect
            key={point.date}
            className={cx("ui-chart-bar", index === points.length - 1 && "ui-chart-bar--current", index === active && "ui-chart-bar--active")}
            x={xs[index] - bar / 2}
            y={y(point.value)}
            width={bar}
            height={y(0) - y(point.value)}
            rx={4}
          />
        ))}
      </g>
    </Frame>
  );
}

/** «Ver datos»: the values of a chart as a table; below 768 px the rows stack as labelled blocks. */
export function DataTable({ caption, head, rows }: { caption: string; head: string[]; rows: string[][] }) {
  return (
    <details className="ui-data-table">
      <summary>Ver datos</summary>
      <table>
        <caption>{caption}</caption>
        <thead>
          <tr>
            {head.map((cell) => (
              <th key={cell} scope="col">
                {cell}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={index}>
              {row.map((cell, column) => (
                <td key={column} data-label={head[column]}>
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  );
}
