// The chart family of app/ui (DSN-R07, DESIGN.md «Charts», «Tables and lists»): the plot fills its
// carved well at every width with round ticks and real-size HTML labels, motion only without
// reduced motion, and «Ver datos» tables that stack on mobile. App files are read only through the
// style helper.
import { readdirSync } from "node:fs";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import Page from "../app/app/progreso/page";
import { history } from "../app/history/api";
import { ProgressCard } from "../app/hoy/ProgressCard";
import { progress } from "../app/progress/api";
import { bodyApi } from "../app/progress/body-api";
import type { BodySummary, Measurement } from "../app/progress/body-types";
import { Body } from "../app/progress/Body";
import { WeeklyVolume } from "../app/progress/WeeklyVolume";
import { BarChart, DataTable, LineChart } from "../app/ui";
import { roundTicks } from "../app/ui/chart";
import { readCss, readSource } from "./style-helper";

vi.mock("../app/account/ProfileProvider", () => ({ useProfile: () => ({ status: "ready", profile: { timezone: "Europe/Madrid", units: "kg" } }), useUnits: () => "kg" }));

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const one = (value: number) => value.toFixed(1).replace(".", ",");
const whole = (value: number) => value.toLocaleString("es-ES", { maximumFractionDigits: 0 });
const weights = [78.4, 79.6, 79.1, 78.8, 78.6].map((value, index) => ({ date: new Date(Date.UTC(2026, 10, 2 + 7 * index)).toISOString().slice(0, 10), value }));
const weeks = [3000, 0, 5200, 6100].map((value, index) => ({ date: new Date(Date.UTC(2026, 10, 2 + 7 * index)).toISOString().slice(0, 10), value }));

/** A ResizeObserver that reports the widths the test chooses. */
function observeWidths() {
  const observers: ((entries: { contentRect: { width: number } }[]) => void)[] = [];
  vi.stubGlobal(
    "ResizeObserver",
    class {
      constructor(callback: (entries: { contentRect: { width: number } }[]) => void) {
        observers.push(callback);
      }
      observe() {}
      disconnect() {}
    },
  );
  return (width: number) => act(() => observers.forEach((report) => report([{ contentRect: { width } }])));
}

test("the_plot_fills_its_frame_at_every_width", () => {
  const resize = observeWidths();
  for (const width of [358, 704, 560]) {
    const { container } = render(
      <>
        <LineChart points={weights} label="Peso" describedBy="x" format={one} unit="kg" />
        <BarChart points={weeks} label="Volumen" describedBy="y" format={whole} unit="kg" />
      </>,
    );
    resize(width);
    const [line, bars] = [...container.querySelectorAll<HTMLElement>(".ui-chart")];
    for (const chart of [line, bars]) {
      const svg = chart.querySelector("svg")!;
      // The viewBox follows the measured width: the drawing is 1:1 and spans the well.
      expect(svg.getAttribute("viewBox")!.split(" ").map(Number).slice(0, 3), `${width}`).toEqual([0, 0, width]);
      expect(chart.querySelector("svg text")).toBeNull();
      expect([...chart.querySelectorAll(".ui-chart-dates span")]).toHaveLength(2);
    }
    // The first and last points sit at the plot's ends under the first and last dates.
    const xs = [...line.querySelectorAll("circle")].map((circle) => Number(circle.getAttribute("cx")));
    expect(Math.min(...xs)).toBeLessThanOrEqual(10);
    expect(Math.max(...xs)).toBeGreaterThanOrEqual(width - 10);
    expect([...line.querySelectorAll(".ui-chart-dates span")].map((span) => span.textContent)).toEqual(["2 nov", "30 nov"]);
    const rects = [...bars.querySelectorAll("rect")];
    expect(Number(rects[0].getAttribute("x"))).toBeLessThan(width * 0.1);
    expect(Number(rects.at(-1)!.getAttribute("x")) + Number(rects.at(-1)!.getAttribute("width"))).toBeGreaterThan(width * 0.9);
    // Three round ticks covering the values, as HTML labels in the axis column (no unit).
    expect([...line.querySelectorAll(".ui-chart-axis > span")].map((span) => span.textContent)).toEqual(["80,0", "79,0", "78,0"]);
    expect([...bars.querySelectorAll(".ui-chart-axis > span")].map((span) => span.textContent)).toEqual(["10.000", "5000", "0"]);
    cleanup();
  }
  const css = readCss("app/ui/ui.css");
  // A carved well whose svg is fluid; the labels keep the caption size at every width.
  expect(css.rules(".ui-chart", { media: null, match: "exact" })[0]).toMatchObject({ background: "var(--surface-card)", "box-shadow": "var(--shadow-carved-sm)", "grid-template-columns": "max-content minmax(0, 1fr)" });
  expect(css.rules(".ui-chart-svg", { media: null, match: "exact" })[0]).toMatchObject({ width: "100%", height: "auto" });
  for (const selector of [".ui-chart-axis", ".ui-chart-dates"]) expect(css.rules(selector, { media: null, match: "exact" })[0]["font-size"], selector).toBe("var(--text-caption)");
  expect(readCss("app/design/scale.css").rules(":root")).toContainEqual(expect.objectContaining({ "--text-caption": "0.75rem" }));
  expect(css.find(".ui-chart", { match: "mentions" }).flatMap((rule) => rule.declarations).filter((declaration) => declaration.prop === "overflow-x")).toEqual([]);
});

test("chart_ticks_are_round_numbers", () => {
  expect(roundTicks(78.4, 79.6)).toEqual([78, 79, 80]);
  expect(roundTicks(77, 81.9)).toEqual([75, 80, 85]);
  expect(roundTicks(15294.5, 15300)).toEqual([15290, 15295, 15300]);
  expect(roundTicks(0, 30589, { fromZero: true })).toEqual([0, 20000, 40000]);
  expect(roundTicks(0, 100, { fromZero: true })).toEqual([0, 50, 100]);
  // A flat series is drawn in the middle; a goal outside the values is covered.
  expect(roundTicks(80, 80)).toEqual([78, 80, 82]);
  expect(roundTicks(76, 79.3)).toEqual([76, 78, 80]);
  for (const [lo, hi] of [[0.3, 0.9], [61.2, 61.4], [1200, 98000], [3, 3.01], [44.1, 1102.3]]) {
    const [t0, t1, t2] = roundTicks(lo, hi);
    const step = Number((t1 - t0).toPrecision(6));
    const mantissa = Number((step / 10 ** Math.floor(Math.log10(step))).toPrecision(6));
    expect([1, 2, 5], `${lo}-${hi}`).toContain(mantissa);
    expect(t0).toBeLessThanOrEqual(lo);
    expect(t2).toBeGreaterThanOrEqual(hi);
    expect(Number((t2 - t1).toPrecision(6))).toBe(Number(step.toPrecision(6)));
  }
});

test("chart_motion_runs_only_without_reduced_motion", () => {
  const css = readCss("app/ui/ui.css");
  const motion = (prop: string) => prop.startsWith("animation") || prop.startsWith("transition");
  const chart = css.declarations.filter((declaration) => declaration.selectors.some((selector) => selector.includes(".ui-chart")) && motion(declaration.prop));
  expect(chart.length).toBeGreaterThan(0);
  for (const declaration of chart) expect(declaration.media, declaration.selectors.join()).toContain("@media (prefers-reduced-motion: no-preference)");
  const draw = css.rules(".ui-chart-trend", { media: "(prefers-reduced-motion: no-preference)" })[0];
  expect(draw.animation).toContain("var(--duration-draw)");
  expect(draw["stroke-dashoffset"]).toBe("1");
  expect(css.rules(".ui-chart-bar", { media: "(prefers-reduced-motion: no-preference)" })[0].animation).toContain("var(--duration-grow)");
  // Without the preference the line is drawn whole: no dash offset outside the media query.
  expect(css.find(".ui-chart-trend", { media: null }).flatMap((rule) => rule.declarations).map((declaration) => declaration.prop)).not.toContain("stroke-dashoffset");
});

test("the_data_table_labels_its_cells_and_stacks_on_mobile", () => {
  const { container } = render(<DataTable caption="Datos de la gráfica de peso" head={["Fecha", "Peso"]} rows={[["12 dic", "79,3 kg"], ["7 dic", "Sin registro"]]} />);
  const details = container.querySelector("details.ui-data-table")!;
  expect(details.querySelector("summary")!.textContent).toBe("Ver datos");
  expect(details.querySelector("caption")!.textContent).toBe("Datos de la gráfica de peso");
  expect([...details.querySelectorAll("th")].map((th) => th.getAttribute("scope"))).toEqual(["col", "col"]);
  expect([...details.querySelectorAll("td")].map((td) => td.getAttribute("data-label"))).toEqual(["Fecha", "Peso", "Fecha", "Peso"]);
  const css = readCss("app/ui/ui.css");
  // «Ver datos» is a 44 px target; below 768 px the rows stack as labelled blocks, never scrolling sideways.
  expect(css.rules(".ui-data-table summary", { media: null, match: "exact" })[0]["min-height"]).toBe("var(--control-height)");
  expect(readCss("app/design/scale.css").rules(":root")).toContainEqual(expect.objectContaining({ "--control-height": "44px" }));
  expect(css.rules(".ui-data-table thead", { media: "(max-width: 767px)", match: "exact" })).toContainEqual({ display: "none" });
  expect(css.rules(".ui-data-table :is(table,tbody,tr,td)", { media: "(max-width: 767px)", match: "exact" })).toContainEqual({ display: "block" });
  expect(css.rules(".ui-data-table td::before", { media: "(max-width: 767px)", match: "exact" })[0].content).toContain("attr(data-label)");
  expect(css.find(".ui-data-table", { match: "mentions" }).flatMap((rule) => rule.declarations).filter((declaration) => declaration.prop === "overflow-x" || declaration.value.startsWith("nowrap"))).toEqual([]);
});

// ---------------------------------------------------------------- the charts of the screens

const day = (offset: number) => new Date(Date.UTC(2026, 8, 21 + offset)).toISOString().slice(0, 10);
const TWELVE = [81.9, 81.6, 81.2, 81.0, 80.6, 80.4, 80.1, 79.9, 79.6, 79.5, 79.4, 79.3];
const measurements: Measurement[] = TWELVE.map((weight_kg, index) => ({ id: `m${index}`, date: day(7 * index), weight_kg, waist_cm: index % 3 === 0 ? 88 - index * 0.2 : null, note: null }));
const bodySummary = (over: Partial<BodySummary> = {}): BodySummary => ({
  from: "2026-09-12",
  to: "2026-12-10",
  count: 12,
  latest: { date: day(77), weight_kg: 79.3, waist_cm: null },
  change_kg: -2.2,
  trend: [8, 9, 10, 11].map((index) => ({ date: day(7 * index), weight_kg: TWELVE[index] + 0.1 })),
  trend_window_days: 14,
  waist_chart: true,
  delta_14d_kg: null,
  goal: { weight_kg: 77, start_kg: 81.9, set_on: day(0), remaining_kg: 2.3, progress: 0.53, reached: false },
  ...over,
});
const volumes = [21000, 22400, 0, 23900, 24100, 25300, 24800, 26200, 27100, 26600, 27400, 30589].map((volume_kg, index) => ({ week_start: day(7 * index), sessions: volume_kg ? 3 : 0, volume_kg }));
/** The svg's box as a browser would report it at 640 px. */
const box = (svg: Element) => vi.spyOn(svg, "getBoundingClientRect").mockReturnValue({ left: 0, top: 0, width: 640, height: 200, right: 640, bottom: 200, x: 0, y: 0, toJSON: () => ({}) } as DOMRect);

test("a_point_shows_its_value_on_hover_touch_and_keys", async () => {
  vi.spyOn(bodyApi, "list").mockResolvedValue([...measurements].reverse());
  vi.spyOn(bodyApi, "summary").mockResolvedValue(bodySummary());
  render(<Body />);
  const chart = await screen.findByRole("img", { name: "Gráfica de peso en kg" });
  box(chart);
  const tooltip = chart.closest(".ui-chart")!.querySelector<HTMLElement>(".ui-chart-tooltip")!;
  const circles = () => [...chart.querySelectorAll("circle")];
  const shown = () => (tooltip.hidden ? null : [tooltip.querySelector(".ui-chart-tooltip-value")!.textContent, tooltip.querySelector(".ui-chart-tooltip-date")!.textContent]);
  const active = () => circles().findIndex((circle) => circle.classList.contains("ui-chart-point--active"));
  expect(circles()).toHaveLength(12);
  expect(shown()).toBeNull();
  // The pointer over the fifth point: a raised label with the value and its unit and the date.
  fireEvent.pointerMove(chart, { clientX: Number(circles()[4].getAttribute("cx")) + 3, pointerType: "mouse" });
  expect(shown()).toEqual(["80,6 kg", "19 oct"]);
  expect(active()).toBe(4);
  expect(readCss("app/ui/ui.css").rules(".ui-chart-tooltip", { media: null, match: "exact" })[0]).toMatchObject({ background: "var(--surface-raised)", "box-shadow": "var(--shadow-raised-sm)" });
  expect(tooltip.getAttribute("aria-live")).toBe("polite");
  // A touch on another point moves it there and it stays when the finger lifts.
  fireEvent.pointerDown(chart, { clientX: Number(circles()[9].getAttribute("cx")) - 2, pointerType: "touch" });
  fireEvent.pointerLeave(chart, { pointerType: "touch" });
  expect(shown()).toEqual(["79,5 kg", "23 nov"]);
  fireEvent.pointerLeave(chart, { pointerType: "mouse" });
  expect(shown()).toBeNull();
  // With the chart focused the arrows move one point at a time and stay inside the series.
  chart.focus();
  expect(document.activeElement).toBe(chart);
  fireEvent.keyDown(chart, { key: "ArrowLeft" });
  expect([active(), shown()]).toEqual([11, ["79,3 kg", "7 dic"]]);
  fireEvent.keyDown(chart, { key: "ArrowLeft" });
  fireEvent.keyDown(chart, { key: "ArrowLeft" });
  expect([active(), shown()]).toEqual([9, ["79,5 kg", "23 nov"]]);
  fireEvent.keyDown(chart, { key: "ArrowRight" });
  expect(active()).toBe(10);
  fireEvent.keyDown(chart, { key: "Home" });
  fireEvent.keyDown(chart, { key: "ArrowLeft" });
  expect([active(), shown()]).toEqual([0, ["81,9 kg", "21 sept"]]);
  fireEvent.keyDown(chart, { key: "End" });
  fireEvent.keyDown(chart, { key: "ArrowRight" });
  expect(active()).toBe(11);
  // Escape hides it.
  fireEvent.keyDown(chart, { key: "Escape" });
  expect(shown()).toBeNull();
  expect(active()).toBe(-1);
  cleanup();

  // The weekly volume: the same on the bars, with the week.
  vi.spyOn(progress, "volume").mockResolvedValue(volumes);
  render(<WeeklyVolume />);
  const bars = await screen.findByRole("img", { name: "Gráfica del volumen semanal en kg" });
  box(bars);
  const rects = [...bars.querySelectorAll("rect")];
  const barTip = bars.closest(".ui-chart")!.querySelector<HTMLElement>(".ui-chart-tooltip")!;
  const barShown = () => (barTip.hidden ? null : barTip.textContent);
  const hot = () => rects.findIndex((rect) => rect.classList.contains("ui-chart-bar--active"));
  fireEvent.pointerMove(bars, { clientX: Number(rects[3].getAttribute("x")) + 1, pointerType: "mouse" });
  expect([hot(), barShown()]).toEqual([3, "23.900 kgSemana del 12 oct"]);
  fireEvent.pointerDown(bars, { clientX: Number(rects[2].getAttribute("x")) + 1, pointerType: "touch" });
  expect([hot(), barShown()]).toEqual([2, "0 kgSemana del 5 oct"]);
  bars.focus();
  fireEvent.keyDown(bars, { key: "ArrowRight" });
  expect([hot(), barShown()]).toEqual([3, "23.900 kgSemana del 12 oct"]);
  fireEvent.keyDown(bars, { key: "End" });
  fireEvent.keyDown(bars, { key: "ArrowRight" });
  expect([hot(), barShown()]).toEqual([11, "30.589 kgSemana del 7 dic"]);
  fireEvent.keyDown(bars, { key: "Escape" });
  expect(barShown()).toBeNull();
});

test("every_chart_has_a_summary_and_a_table", async () => {
  // Progreso › Cuerpo: the weight (trend and goal) and the waist.
  vi.spyOn(bodyApi, "list").mockResolvedValue([...measurements].reverse());
  vi.spyOn(bodyApi, "summary").mockResolvedValue(bodySummary());
  const cuerpo = render(await Page({ searchParams: Promise.resolve({ segmento: "cuerpo" }) }));
  await screen.findByRole("img", { name: "Gráfica de peso en kg" });
  const charts = new Map<string, HTMLElement>();
  const collect = () => {
    for (const svg of document.querySelectorAll<HTMLElement>('svg[role="img"]')) {
      const card = svg.closest("section")!;
      const summary = document.getElementById(svg.getAttribute("aria-describedby") ?? "");
      const name = svg.getAttribute("aria-label")!;
      expect(name.length, name).toBeGreaterThan(10);
      // An image with a text summary and «Ver datos» with a table of its values.
      expect(svg.closest(".ui-chart"), name).not.toBeNull();
      expect(summary?.textContent?.length ?? 0, name).toBeGreaterThan(20);
      const details = card.querySelector("details.ui-data-table")!;
      expect(details.querySelector("summary")!.textContent, name).toBe("Ver datos");
      expect(details.querySelectorAll("tbody tr").length, name).toBeGreaterThan(0);
      // At most four series; colours only from the stylesheet (no colour attributes on the marks).
      const series = svg.querySelectorAll("[data-series]");
      expect(series.length, name).toBeGreaterThan(0);
      expect(series.length, name).toBeLessThanOrEqual(4);
      for (const mark of svg.querySelectorAll("*")) for (const attribute of ["fill", "stroke", "style", "color", "stop-color"]) expect(mark.getAttribute(attribute), `${name} ${attribute}`).toBeNull();
      charts.set(name, svg);
    }
  };
  collect();
  // The trend next to the raw points and the goal line carry direct labels.
  const weight = charts.get("Gráfica de peso en kg")!.closest(".ui-chart")!;
  expect(weight.querySelector(".ui-chart-label")!.textContent).toBe("Tendencia");
  expect(weight.querySelector(".ui-chart-goal-label")!.textContent).toBe("Meta 77,0 kg");
  expect(charts.get("Gráfica de peso en kg")!.querySelector('[data-series="Tendencia"]')).not.toBeNull();
  cuerpo.unmount();

  // Progreso › Entreno: progression, weekly volume and cardio.
  vi.spyOn(progress, "week").mockResolvedValue({ week_start: "2026-12-07", week_end: "2026-12-13", sessions: 2, volume_kg: 5200 });
  vi.spyOn(progress, "target").mockResolvedValue({ sessions_per_week: 3, next: null });
  vi.spyOn(history, "list").mockResolvedValue({ items: [], next_cursor: null });
  vi.spyOn(progress, "records").mockResolvedValue({ exercises: [], best_session: null, longest_streak_weeks: 0 });
  vi.spyOn(progress, "exercises").mockResolvedValue([{ exercise_id: "sq", name: "Sentadilla" }]);
  vi.spyOn(progress, "exercise").mockResolvedValue({ exercise_id: "sq", name: "Sentadilla", points: [["2026-11-10", 90], ["2026-11-24", 95], ["2026-12-01", 100]].map(([date, top_weight_kg], index) => ({ session_id: `s${index}`, date: String(date), top_weight_kg: Number(top_weight_kg), top_reps: 5, volume_kg: 1500 })) });
  vi.spyOn(progress, "volume").mockResolvedValue(volumes);
  vi.spyOn(progress, "cardio").mockResolvedValue({ weeks: volumes.map((week, index) => ({ week_start: week.week_start, sessions: index > 9 ? 1 : 0, duration_s: index > 9 ? 1800 : null, distance_km: null })), sessions: 2, duration_s: 3600, distance_km: null });
  render(await Page({ searchParams: Promise.resolve({ segmento: "entreno" }) }));
  await screen.findByRole("img", { name: /Sentadilla/ });
  await screen.findByRole("img", { name: /volumen semanal/ });
  await screen.findByRole("img", { name: /cardio/ });
  collect();
  expect([...charts.keys()].sort()).toEqual([
    "Duración de cardio por semana, últimas 12 semanas",
    "Gráfica de cintura en cm",
    "Gráfica de peso en kg",
    "Gráfica del peso máximo por sesión de Sentadilla en kg",
    "Gráfica del volumen semanal en kg",
  ]);
  cleanup();

  // The ui.css chart rules colour marks and text only with tokens.
  const css = readCss("app/ui/ui.css");
  const colouring = ["fill", "stroke", "color", "background", "background-color", "box-shadow"];
  const chartDeclarations = css.declarations.filter((declaration) => declaration.selectors.some((selector) => /\.ui-(chart|data-table)/.test(selector)) && colouring.includes(declaration.prop));
  expect(chartDeclarations.length).toBeGreaterThan(10);
  for (const declaration of chartDeclarations) expect(declaration.value, `${declaration.selectors.join()} ${declaration.prop}`).toMatch(/^(none|var\(--[\w-]+\))$/);

  // Hoy: the sparkline is decorative (finding fitos-web-T07-F287edaf2b4494917be1bcb545d9ee3e5 item 2):
  // hidden from assistive technology, its figures in the card's text, the card a link to Progreso.
  render(<ProgressCard loading={false} body={bodySummary({ delta_14d_kg: -0.6, latest: { date: day(77), weight_kg: 78.4, waist_cm: null } })} error={null} expired={false} units="kg" onRetry={() => {}} />);
  const sparkline = document.querySelector("svg.ui-sparkline")!;
  expect(sparkline.getAttribute("aria-hidden")).toBe("true");
  expect(sparkline.getAttribute("role")).toBeNull();
  const hoyCard = sparkline.closest("a")!;
  expect(hoyCard.getAttribute("href")).toBe("/app/progreso");
  for (const text of ["78,4 kg", "Cambio en 14 días: −0,6 kg", "Meta 77,0 kg", "Faltan 2,3 kg"]) expect(hoyCard.textContent).toContain(text);
  expect(within(hoyCard).queryByRole("img")).toBeNull();

  // Every chart of the app is one of these: a scan finds no other chart (none in the assistant).
  const mounting = (readdirSync("app", { recursive: true }) as string[])
    .map((path) => path.split("\\").join("/"))
    .filter((path) => path.endsWith(".tsx") && !path.startsWith("ui/") && !path.startsWith("catalog/"))
    .filter((path) => readSource(`app/${path}`).identifiers.some((name) => ["LineChart", "BarChart", "Sparkline"].includes(name)))
    .sort();
  expect(mounting).toEqual(["hoy/ProgressCard.tsx", "progress/Body.tsx", "progress/CardioProgress.tsx", "progress/ExerciseProgression.tsx", "progress/WeeklyVolume.tsx", "progress/WeightCard.tsx"]);
  expect(mounting.filter((path) => path.startsWith("assistant/"))).toEqual([]);
});
