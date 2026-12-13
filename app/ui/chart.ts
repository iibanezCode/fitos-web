// Own-SVG chart helpers (DESIGN.md «Charts»: no chart library). Not components, so they stay out of
// the index and the catalog; Sparkline uses them, and the chart family of Progreso can too.

export type Point = readonly [x: number, y: number];

/**
 * A linear scale from a domain to a range. A flat domain (one value, or all equal) maps to the
 * middle of the range so a single level is drawn centred instead of on an edge.
 */
export function linearScale([d0, d1]: readonly [number, number], [r0, r1]: readonly [number, number]): (value: number) => number {
  if (d1 === d0) return () => (r0 + r1) / 2;
  return (value) => r0 + ((value - d0) / (d1 - d0)) * (r1 - r0);
}

const round = (value: number) => Number(value.toFixed(1));

/**
 * A smooth path through the points in order: a monotone cubic Hermite curve (Fritsch–Carlson), so
 * the line never overshoots between two points and a flat stretch stays flat. Two points give a
 * straight segment; fewer give an empty path.
 */
export function smoothPath(points: readonly Point[]): string {
  const n = points.length;
  if (n < 2) return "";
  const dx: number[] = [];
  const slope: number[] = [];
  for (let i = 0; i < n - 1; i++) {
    dx[i] = points[i + 1][0] - points[i][0];
    slope[i] = (points[i + 1][1] - points[i][1]) / (dx[i] || 1);
  }
  const tangent: number[] = [slope[0]];
  for (let i = 1; i < n - 1; i++) tangent[i] = slope[i - 1] * slope[i] <= 0 ? 0 : (slope[i - 1] + slope[i]) / 2;
  tangent[n - 1] = slope[n - 2];
  for (let i = 0; i < n - 1; i++) {
    if (slope[i] === 0) {
      tangent[i] = 0;
      tangent[i + 1] = 0;
      continue;
    }
    const a = tangent[i] / slope[i];
    const b = tangent[i + 1] / slope[i];
    const sum = a * a + b * b;
    if (sum > 9) {
      const k = 3 / Math.sqrt(sum);
      tangent[i] = k * a * slope[i];
      tangent[i + 1] = k * b * slope[i];
    }
  }
  let path = `M${round(points[0][0])} ${round(points[0][1])}`;
  for (let i = 0; i < n - 1; i++) {
    const h = dx[i] / 3;
    const [x0, y0] = points[i];
    const [x1, y1] = points[i + 1];
    path += ` C${round(x0 + h)} ${round(y0 + tangent[i] * h)} ${round(x1 - h)} ${round(y1 - tangent[i + 1] * h)} ${round(x1)} ${round(y1)}`;
  }
  return path;
}

const tidy = (value: number) => Number(value.toPrecision(12));

/**
 * Three round ticks (DESIGN.md «Charts», DSN-017) that cover [lo, hi]: t0, t0 + s and t0 + 2s with
 * s the smallest step of 1, 2 or 5 × 10ⁿ for which t0 = ⌊lo / s⌋ · s (0 from zero) reaches hi. A
 * flat range is widened around its value so it is drawn in the middle.
 */
export function roundTicks(lo: number, hi: number, { fromZero = false }: { fromZero?: boolean } = {}): [number, number, number] {
  let low = fromZero ? Math.min(0, lo) : lo;
  let high = hi;
  if (!(high - low > 0)) {
    const pad = Math.max(Math.abs(high) * 0.02, 1);
    low = fromZero ? Math.min(0, low) : low - pad;
    high += pad;
  }
  let exponent = Math.floor(Math.log10((high - low) / 2)) - 1;
  for (;;) {
    for (const mantissa of [1, 2, 5]) {
      const step = tidy(mantissa * 10 ** exponent);
      const start = fromZero ? 0 : tidy(Math.floor(tidy(low / step)) * step);
      if (tidy(start + 2 * step) >= high) return [start, tidy(start + step), tidy(start + 2 * step)];
    }
    exponent++;
  }
}
