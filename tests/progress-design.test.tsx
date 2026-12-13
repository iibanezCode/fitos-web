// Progreso on DESIGN.md v3.0 (DSN-R10, DSN-027 task contribution; the reviewer's pass at 390 and
// 1280 px in light and dark belongs to delivery): carved cards, raised actions with one primary per
// card, one segmented control, shared controls only, two columns from 1024 px, and stylesheets that
// colour text only with the text roles and put nothing on surface-sunken.
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import Page from "../app/app/progreso/page";
import { history } from "../app/history/api";
import { progress } from "../app/progress/api";
import { bodyApi } from "../app/progress/body-api";
import type { Measurement } from "../app/progress/body-types";
import { readCss } from "./style-helper";

vi.mock("../app/account/ProfileProvider", () => ({ useProfile: () => ({ status: "ready", profile: { timezone: "Europe/Madrid", units: "kg" } }), useUnits: () => "kg" }));
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const items: Measurement[] = [
  { id: "a", date: "2026-11-25", weight_kg: 80.1, waist_cm: 87, note: null },
  { id: "b", date: "2026-12-02", weight_kg: 79.6, waist_cm: 86.8, note: "en ayunas" },
  { id: "c", date: "2026-12-09", weight_kg: 79.3, waist_cm: 86.5, note: null },
];

test("progreso_follows_the_v3_recipes", async () => {
  vi.spyOn(bodyApi, "list").mockResolvedValue(items);
  vi.spyOn(bodyApi, "summary").mockResolvedValue({ from: "2026-09-12", to: "2026-12-10", count: 3, latest: { date: "2026-12-09", weight_kg: 79.3, waist_cm: 86.5 }, change_kg: -0.8, trend: null, trend_window_days: null, waist_chart: true, delta_14d_kg: null, goal: { weight_kg: 77, start_kg: 81.9, set_on: "2026-09-14", remaining_kg: 2.3, progress: 0.53, reached: false } });
  render(await Page({ searchParams: Promise.resolve({ segmento: "cuerpo" }) }));
  await screen.findByRole("region", { name: "Peso" });
  // One segmented control on the screen: the shared one, as links.
  expect(document.querySelectorAll(".ui-segmented")).toHaveLength(1);
  expect(screen.getByRole("navigation", { name: "Secciones de Progreso" }).classList.contains("ui-segmented--links")).toBe(true);
  // Carved cards, at most one primary action each; Editar meta is secondary, Fijar meta would be tertiary.
  for (const name of ["Peso", "Cintura", "Historial"]) {
    const card = screen.getByRole("region", { name });
    expect(card.classList.contains("ui-card--carved"), name).toBe(true);
    expect(card.querySelectorAll(".ui-button--primary").length, name).toBeLessThanOrEqual(1);
  }
  const weight = screen.getByRole("region", { name: "Peso" });
  expect(within(weight).getByRole("button", { name: "Añadir peso" }).classList.contains("ui-button--primary")).toBe(true);
  expect(within(weight).getByRole("button", { name: "Editar meta" }).classList.contains("ui-button--secondary")).toBe(true);
  // The figure first: the hero Stat comes before the chart's well.
  const stat = weight.querySelector(".ui-stat--hero")!, well = weight.querySelector(".ui-chart")!;
  expect(stat.compareDocumentPosition(well) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  // The history actions are shared icon buttons; no direct control anywhere else.
  const history_ = screen.getByRole("region", { name: "Historial" });
  expect(history_.querySelectorAll("button")).toHaveLength(6);
  for (const button of history_.querySelectorAll("button")) expect(button.classList.contains("ui-icon-button")).toBe(true);
  for (const button of document.querySelectorAll("button")) expect(button.className, button.textContent ?? "").toMatch(/^ui-/);
  cleanup();

  // Entreno: carved blocks in two columns from 1024 px (week, volume and cardio | records and progression).
  vi.spyOn(progress, "week").mockResolvedValue({ week_start: "2026-12-07", week_end: "2026-12-13", sessions: 4, volume_kg: 30589 });
  vi.spyOn(progress, "target").mockResolvedValue({ sessions_per_week: 3, next: null });
  vi.spyOn(history, "list").mockResolvedValue({ items: [], next_cursor: null });
  vi.spyOn(progress, "records").mockResolvedValue({ exercises: [{ exercise_id: "sq", name: "Sentadilla", weight_kg: 100, reps: 4, date: "2026-12-09" }], best_session: { session_id: "s", routine_name: "Pierna", volume_kg: 11240, date: "2026-12-09" }, longest_streak_weeks: 7 });
  vi.spyOn(progress, "exercises").mockResolvedValue([{ exercise_id: "sq", name: "Sentadilla" }]);
  vi.spyOn(progress, "exercise").mockResolvedValue({ exercise_id: "sq", name: "Sentadilla", points: [{ session_id: "a", date: "2026-11-10", top_weight_kg: 90, top_reps: 5, volume_kg: 1500 }, { session_id: "b", date: "2026-12-09", top_weight_kg: 100, top_reps: 4, volume_kg: 1600 }] });
  vi.spyOn(progress, "volume").mockResolvedValue([27300, 30589].map((volume_kg, index) => ({ week_start: index ? "2026-12-07" : "2026-11-30", sessions: 3, volume_kg })));
  vi.spyOn(progress, "cardio").mockResolvedValue({ weeks: [{ week_start: "2026-12-07", sessions: 1, duration_s: 1800, distance_km: 5 }], sessions: 1, duration_s: 1800, distance_km: 5 });
  render(await Page({ searchParams: Promise.resolve({ segmento: "entreno" }) }));
  await screen.findByRole("img", { name: /Sentadilla/ });
  const [left, right] = [...document.querySelectorAll(".training > .training-column")];
  const names = (column: Element) => [...column.querySelectorAll(":scope > section")].map((section) => section.querySelector("h2, h3")!.textContent);
  expect([names(left), names(right)]).toEqual([["Entreno", "Volumen semanal", "Cardio"], ["Récords", "Progresión por ejercicio"]]);
  for (const section of document.querySelectorAll(".training section")) expect(section.classList.contains("ui-card--carved"), section.querySelector("h2, h3")!.textContent!).toBe(true);
  expect(screen.getByRole("region", { name: "Entreno" }).querySelector('[role="meter"]')!.getAttribute("aria-valuetext")).toBe("4 de 3 sesiones");
  expect([...screen.getByRole("region", { name: "Récords" }).querySelectorAll("ul > li")].every((li) => li.classList.contains("ui-list-row"))).toBe(true);
  expect(within(screen.getByRole("region", { name: "Progresión por ejercicio" })).getByLabelText("Ejercicio").classList.contains("ui-control")).toBe(true);
  for (const name of ["Progresión por ejercicio", "Volumen semanal", "Cardio"]) expect(screen.getByRole("region", { name }).querySelector(".ui-stat"), name).not.toBeNull();

  // The stylesheets: two columns only from 1024 px, text only in the text roles, nothing on
  // surface-sunken, no sideways scroll, no fixed width of 400 px or more.
  const training = readCss("app/progress/training.css");
  expect(training.find(".training", { match: "exact" }).filter((rule) => rule.props["grid-template-columns"]).map((rule) => [rule.media, rule.props["grid-template-columns"]])).toEqual([[[], "minmax(0, 1.25fr) minmax(0, 1fr)"], [["@media (max-width: 1023px)"], "minmax(0, 1fr)"]]);
  for (const path of ["body.css", "training.css", "progress.css"]) {
    const css = readCss(`app/progress/${path}`);
    for (const declaration of css.declarations.filter((item) => item.prop === "color")) expect(declaration.value, `${path} ${declaration.selectors.join()}`).toMatch(/^var\(--(text-(primary|secondary|tertiary)|action-text|attention-text)\)$/);
    expect(css.tokens(), path).not.toContain("--surface-sunken");
    expect(css.declarations.filter((item) => item.prop === "overflow-x" || item.prop === "overflow" || (item.prop === "white-space" && item.value.startsWith("nowrap"))), path).toEqual([]);
    expect(css.lengths((prop) => prop.endsWith("width"), { places: ["declaration"] }).filter((length) => length.unit === "px" && length.number >= 400), path).toEqual([]);
    expect(css.colors(), path).toEqual([]);
  }
});
