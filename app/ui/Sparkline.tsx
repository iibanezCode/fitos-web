import { linearScale, smoothPath, type Point } from "./chart";
import "./ui.css";

const WIDTH = 300;
const HEIGHT = 48;
const PAD = 4;

/**
 * The trend only, for Hoy and compact rows (DESIGN.md «Charts»): a smoothed line through the values
 * in order, the goal as a dashed line when there is one and the last value as a dot. It is
 * decorative (hidden from assistive technology, no pointer or keys): its figures are always given
 * in text beside it. Fewer than two values draw nothing.
 */
export function Sparkline({ values, goal = null }: { values: readonly number[]; goal?: number | null }) {
  if (values.length < 2) return null;
  const levels = goal === null ? values : [...values, goal];
  const y = linearScale([Math.min(...levels), Math.max(...levels)], [HEIGHT - PAD, PAD]);
  const x = linearScale([0, values.length - 1], [PAD, WIDTH - PAD]);
  const points: Point[] = values.map((value, index) => [x(index), y(value)]);
  const [endX, endY] = points[points.length - 1];
  return (
    <svg className="ui-sparkline" viewBox={`0 0 ${WIDTH} ${HEIGHT}`} aria-hidden="true" focusable="false">
      {goal !== null && <line className="ui-sparkline-goal" x1={PAD} x2={WIDTH - PAD} y1={y(goal)} y2={y(goal)} />}
      <path className="ui-sparkline-line" d={smoothPath(points)} pathLength={1} />
      <circle className="ui-sparkline-end" cx={endX} cy={endY} r={3} />
    </svg>
  );
}
