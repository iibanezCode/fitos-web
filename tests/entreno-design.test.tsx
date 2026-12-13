// DSN-028 (DSN-R10), the task contribution of nature-overhaul T10: Entreno follows the v3.0
// recipes. The reviewer's pass at 390 and 1280 px in light and dark belongs to delivery.
import { createElement } from "react";
import { afterEach, expect, test, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { readCss } from "./style-helper";
import { routines } from "../app/routines/api";
import { sessions } from "../app/sessions/api";
import { history } from "../app/history/api";
import { EntrenoHero } from "../app/sessions/EntrenoHero";
import { SessionLogger } from "../app/sessions/SessionLogger";
import { CardioLogger } from "../app/sessions/CardioLogger";
import { RoutineList } from "../app/routines/RoutineList";
import { ArchivedRoutines } from "../app/routines/ArchivedRoutines";
import { RoutineDetail } from "../app/routines/RoutineDetail";
import { RoutineEditor } from "../app/routines/RoutineEditor";
import { ExerciseLibrary } from "../app/exercises/ExerciseLibrary";
import { ExerciseDetail } from "../app/exercises/ExerciseDetail";
import { SessionHistory } from "../app/history/SessionHistory";
import { SessionDetail } from "../app/history/SessionDetail";

const nav = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }));
vi.mock("next/navigation", () => ({ usePathname: () => "/app/entreno", useSearchParams: () => new URLSearchParams(), useRouter: () => ({ push: nav.push, replace: nav.replace, refresh: vi.fn() }) }));
vi.mock("../app/account/ProfileProvider", () => ({ useProfile: () => ({ status: "ready", profile: { display_name: "Ana", timezone: "Europe/Madrid", units: "kg" }, reload: vi.fn(), clear: vi.fn() }), useUnits: () => "kg" }));
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); cleanup(); });

// The shared controls (DSN-R04) and the two plain text links that stay in Entreno.
const SHARED = ["ui-button", "ui-icon-button", "ui-chip", "ui-segmented-option", "ui-checkbox-input", "ui-radio-input", "ui-control"];
const TEXT_LINKS = ".exercise-row h2 a, .exercise-best a";
function unshared(screenName: string): string[] {
  const controls = [...document.body.querySelectorAll<HTMLElement>("button, a, input, select, textarea")];
  expect(controls.length, screenName).toBeGreaterThan(0);
  return controls.filter((control) => !SHARED.some((name) => control.classList.contains(name)) && !control.matches(TEXT_LINKS)).map((control) => `${screenName}: ${control.outerHTML}`);
}
const figures = (selector: string) => [...document.querySelectorAll(`${selector} > *`)].map((cell) => cell.className);

const summary = { id: "r1", name: "Torso A", kind: "strength" as const, exercise_count: 2, last_performed_at: "2026-12-08T10:00:00Z" };
const routine = { id: "r1", name: "Torso A", kind: "strength" as const, notes: "", archived: false, exercises: [{ exercise_id: "bp", name: "Press banca", target_sets: 3, target_reps: 8, notes: "" }, { exercise_id: "row", name: "Remo", target_sets: 3, target_reps: 10, notes: "" }] };
const press = { exercise_id: "bp", name: "Press banca", sets: [{ weight_kg: 60, reps: 8, completed: true }, { weight_kg: null, reps: null, completed: false }] };
const free = { id: "d1", version: 2, started_at: "2026-12-11T10:00:00Z", routine_id: null, routine_name: "Entreno 11 dic", free: true, exercises: [press] };
const cardioEntry = (over: Record<string, unknown> = {}) => ({ exercise_id: "run", name: "Correr", duration_s: 600, distance_km: 2, avg_hr: 140, notes: null, target_duration_s: null, target_distance_km: null, running_since: null, ...over });
const cardioDraft = { id: "d2", kind: "cardio", version: 3, started_at: "2026-12-11T10:00:00Z", routine_id: null, routine_name: "Cardio 11 dic", free: true, server_now: "2026-12-11T10:10:00Z", exercises: [], entries: [cardioEntry(), cardioEntry({ exercise_id: "walk", name: "Caminar", duration_s: null, distance_km: null, avg_hr: null })] };
const library = [
  { id: "c1", slug: null, name: "Remo Pendlay", kind: "strength", custom: true, archived: false, muscle_group: "back", equipment: "barbell", last_performed_at: "2026-12-08T10:00:00Z" },
  { id: "k1", slug: "squat", name: "Sentadilla", kind: "strength", custom: false, archived: false, muscle_group: null, equipment: null, last_performed_at: null },
];
const exerciseDetail = { ...library[0], used: true, routines: 2, summary: { sessions: 2, sets: 4, last: { performed_at: "2026-12-08", sets: [{ weight_kg: 60, reps: 5 }] }, best: { weight_kg: 62.5, reps: 5, date: "2026-12-08", session_id: "s9" } } };
const cardioItem = { id: "c9", started_at: "2026-12-11T09:00:00Z", routine_name: "Cardio 11 dic", free: true, kind: "cardio", duration_s: 1920, sets: null, volume_kg: null, distance_km: 5, pace_s_per_km: 384 };
const strengthItem = { id: "s1", started_at: "2026-12-10T09:00:00Z", routine_name: "Torso A", free: false, kind: "strength", duration_s: 3600, sets: 12, volume_kg: 3600, distance_km: null, pace_s_per_km: null };
const cardioSession = { id: "c9", kind: "cardio", routine_id: null, routine_name: "Cardio 11 dic", free: true, started_at: "2026-12-11T09:00:00Z", finished_at: "2026-12-11T09:35:00Z", duration_s: 2100, sets: null, volume_kg: null, distance_km: 5, pace_s_per_km: 300, exercises: [], entries: [{ exercise_id: "e1", slug: "correr", name: "Correr", custom: false, archived: false, duration_s: 1500, distance_km: 5, avg_hr: 150, notes: null, pace_s_per_km: 300 }] };

test("entreno_follows_the_v3_recipes", async () => {
  const problems: string[] = [];

  // The hero: one primary action; «Registrar cardio» is a secondary ButtonLink.
  vi.spyOn(sessions, "draft").mockResolvedValue(null);
  const list = vi.spyOn(routines, "list").mockResolvedValue([summary]);
  render(createElement(EntrenoHero));
  const hero = (await screen.findByRole("heading", { name: "Tu rutina más reciente: Torso A" })).closest("section")!;
  expect(hero.querySelectorAll(".ui-button--primary")).toHaveLength(1);
  expect(within(hero).getByRole("button", { name: "Empezar rutina Torso A" }).className).toContain("ui-button--primary");
  const cardio = within(hero).getByRole("link", { name: "Registrar cardio" });
  expect([...cardio.classList]).toEqual(expect.arrayContaining(["ui-button", "ui-button-link", "ui-button--secondary"]));
  problems.push(...unshared("hero"));
  cleanup();
  list.mockResolvedValue([]);
  render(createElement(EntrenoHero));
  const empty = (await screen.findByRole("heading", { name: "Empieza a entrenar" })).closest("section")!;
  expect([...empty.querySelectorAll(".ui-button--primary")].map((primary) => primary.textContent)).toEqual(["Crear rutina"]);
  cleanup();

  // Rutinas, Rutinas archivadas, a routine detail and the routine editor.
  list.mockResolvedValue([summary]);
  render(createElement(RoutineList));
  await screen.findByRole("heading", { name: "Torso A" });
  problems.push(...unshared("Rutinas"));
  cleanup();
  list.mockResolvedValue([{ ...summary, archived: true } as never]);
  render(createElement(ArchivedRoutines));
  await screen.findByRole("heading", { name: "Torso A" });
  problems.push(...unshared("Rutinas archivadas"));
  cleanup();
  vi.spyOn(routines, "get").mockResolvedValue(routine as never);
  render(createElement(RoutineDetail, { id: "r1" }));
  await screen.findByRole("heading", { level: 1, name: "Torso A" });
  problems.push(...unshared("routine detail"));
  cleanup();
  render(createElement(RoutineEditor));
  expect(screen.getByRole("radio", { name: "Fuerza" })).toBeTruthy();
  problems.push(...unshared("new routine"));
  cleanup();
  render(createElement(RoutineEditor, { id: "r1" }));
  await screen.findByRole("button", { name: "Subir ejercicio Remo" });
  problems.push(...unshared("routine editor"));
  fireEvent.click(screen.getByRole("button", { name: "Continuar a objetivos" }));
  expect(screen.getByLabelText("Series de Press banca")).toBeTruthy();
  problems.push(...unshared("routine editor targets"));
  cleanup();

  // The exercise library and an exercise detail; its figures are Figures.
  vi.spyOn(routines, "library").mockResolvedValue(library as never);
  render(createElement(ExerciseLibrary));
  await screen.findByRole("link", { name: "Remo Pendlay" });
  problems.push(...unshared("library"));
  cleanup();
  vi.spyOn(routines, "exerciseDetail").mockResolvedValue(exerciseDetail as never);
  render(createElement(ExerciseDetail, { id: "c1" }));
  await screen.findByRole("heading", { level: 1, name: "Remo Pendlay" });
  expect(screen.getByRole("link", { name: "Ver sesión" }).matches(TEXT_LINKS)).toBe(true);
  expect(figures("dl.exercise-figures")).toEqual(Array(4).fill("ui-figure"));
  problems.push(...unshared("exercise detail"));
  cleanup();

  // The strength logger: Terminar (primary) and Descartar (danger) in the ActionBar; then its finish summary.
  vi.mocked(sessions.draft).mockResolvedValue(free as never);
  vi.spyOn(sessions, "lastTime").mockResolvedValue(null);
  vi.spyOn(sessions, "finish").mockResolvedValue({ session: { id: "s1" }, summary: { duration_s: 1800, sets: 1, volume_kg: 480, new_records: [{ exercise_id: "bp", name: "Press banca", weight_kg: 60, reps: 8 }] } } as never);
  render(createElement(SessionLogger));
  await screen.findByRole("heading", { name: "Registrar sesión" });
  const finish = screen.getByRole("button", { name: "Terminar sesión" });
  const bar = finish.closest("footer")!;
  expect(bar.className).toBe("ui-action-bar");
  expect(finish.className).toContain("ui-button--primary");
  expect(within(bar).getByRole("button", { name: "Descartar sesión" }).className).toContain("ui-button--danger");
  expect(within(screen.getByRole("group", { name: "Serie 1 de Press banca" })).getByRole("checkbox").className).toBe("ui-checkbox-input");
  problems.push(...unshared("strength logger"));
  fireEvent.click(finish);
  await screen.findByRole("heading", { level: 1, name: "Sesión guardada" });
  expect(screen.getByLabelText("Resumen de la sesión").querySelectorAll(".ui-stat")).toHaveLength(3);
  problems.push(...unshared("finish summary"));
  cleanup();
  const shared = readCss("app/ui/ui.css");
  expect(shared.rules(".ui-action-bar", { media: null, match: "exact" })).toContainEqual(expect.objectContaining({
    position: "sticky",
    bottom: "calc(var(--space-sm) + env(safe-area-inset-bottom))",
    "z-index": "var(--z-sticky)",
    background: "var(--surface-raised)",
    "box-shadow": "var(--shadow-raised)",
  }));

  // The cardio editor, the manual form and its «Cardio guardado»; the cardio figures are Figures.
  vi.mocked(sessions.draft).mockResolvedValue(cardioDraft as never);
  vi.spyOn(routines, "exercises").mockResolvedValue([{ id: "run", name: "Correr", kind: "cardio" }] as never);
  vi.spyOn(sessions, "logCardio").mockResolvedValue({ session: { id: "s2", name: "Cardio 11 dic" }, summary: { kind: "cardio", duration_s: 1800, distance_km: 5.2, entries: 1, pace_s_per_km: 346 } } as never);
  render(createElement(CardioLogger));
  await screen.findByRole("timer", { name: "Tiempo de Correr" });
  expect(screen.getByRole("button", { name: "Terminar sesión" }).closest("footer")!.className).toBe("ui-action-bar");
  problems.push(...unshared("cardio editor"));
  fireEvent.click(screen.getByRole("button", { name: "Manual" }));
  await screen.findByRole("option", { name: "Correr" });
  problems.push(...unshared("manual form"));
  const form = within(screen.getByRole("button", { name: "Guardar cardio" }).closest("form")!);
  fireEvent.change(form.getByLabelText("Duración, minutos"), { target: { value: "30" } });
  fireEvent.change(form.getByLabelText("Distancia (km)"), { target: { value: "5,2" } });
  fireEvent.click(screen.getByRole("button", { name: "Guardar cardio" }));
  await screen.findByRole("heading", { name: "Cardio guardado" });
  expect(figures("dl.cardio-stats")).toEqual(Array(3).fill("ui-figure"));
  problems.push(...unshared("Cardio guardado"));
  cleanup();

  // The history and a session detail; the stats are Figures.
  vi.spyOn(history, "list").mockResolvedValue({ items: [cardioItem, strengthItem], next_cursor: "n2" } as never);
  render(createElement(SessionHistory));
  await screen.findByRole("heading", { name: "Torso A" });
  problems.push(...unshared("history"));
  cleanup();
  vi.spyOn(history, "get").mockResolvedValue(cardioSession as never);
  render(createElement(SessionDetail, { id: "c9" }));
  await screen.findByRole("heading", { level: 1, name: "Cardio 11 dic" });
  expect(figures("dl.history-stats")).toEqual(Array(3).fill("ui-figure"));
  problems.push(...unshared("session detail"));
  expect(problems).toEqual([]);

  // The four area stylesheets.
  const sheets = [readCss("app/sessions/sessions.css"), readCss("app/routines/routines.css"), readCss("app/exercises/exercises.css"), readCss("app/history/history.css")];
  for (const sheet of sheets) {
    const where = sheet.source[0];
    const declarations = sheet.declarations;
    // Text is coloured only with text roles.
    expect(declarations.filter((d) => d.prop === "color" && !/^var\(--(text-[a-z]+|action-text|attention-text)\)$/.test(d.value)).map((d) => `${d.selectors} ${d.value}`), where).toEqual([]);
    // Nothing sits on surface-sunken but the empty skeleton.
    expect(declarations.filter((d) => d.value.includes("--surface-sunken")).flatMap((d) => d.selectors), where).toEqual(where.includes("sessions") ? [".cardio-skeleton"] : []);
    // No sideways scroll.
    expect(declarations.filter((d) => d.prop === "overflow-x" || (["overflow", "overflow-y"].includes(d.prop) && /auto|scroll/.test(d.value))).map((d) => `${d.selectors} ${d.prop}`), where).toEqual([]);
    expect(declarations.filter((d) => d.prop === "white-space" && d.value === "nowrap").flatMap((d) => d.selectors), where).toEqual(where.includes("sessions") ? [".session-set > span"] : []);
    // No literal z-index, no shared component selector, no fixed width of 100 px or more.
    expect(declarations.filter((d) => d.prop === "z-index" && !d.value.startsWith("var(")).map((d) => `${d.selectors}`), where).toEqual([]);
    expect(sheet.list.flatMap((rule) => rule.selectors).filter((selector) => /\.ui-/.test(selector)), where).toEqual([]);
    const wide = sheet.lengths(["width", "min-width"], { places: ["declaration"] }).filter((length) => (length.unit === "px" && length.number >= 100) || (["rem", "em"].includes(length.unit) && length.number * 16 >= 100));
    expect(wide.map((length) => `${length.selectors} ${length.prop}`), where).toEqual([]);
  }
});
