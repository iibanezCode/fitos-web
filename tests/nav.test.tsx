import { createElement } from "react";
import { afterEach, expect, test, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { Hoy } from "../app/hoy/Hoy";
import { progress } from "../app/progress/api";
import { history } from "../app/history/api";
import { bodyApi } from "../app/progress/body-api";
import { EntrenoHero } from "../app/sessions/EntrenoHero";
import { sessions } from "../app/sessions/api";
import { Shell } from "../app/shell/Shell";
import { SegmentedControl } from "../app/shell/SegmentedControl";
import { destinations, tabForPath } from "../app/shell/destinations";
import { RoutineList } from "../app/routines/RoutineList";
import { routines } from "../app/routines/api";
import CardioPage from "../app/app/entreno/cardio/page";
import Library from "../app/app/entreno/ejercicios/page";

const nav = vi.hoisted(() => ({ path: "/app/entreno", push: vi.fn() }));
vi.mock("next/navigation", () => ({ usePathname: () => nav.path, useRouter: () => ({ push: nav.push }), useSearchParams: () => new URLSearchParams() }));
vi.mock("../app/account/ProfileProvider", () => ({ useProfile: () => ({ status: "ready", profile: { display_name: "Ana", timezone: "Europe/Madrid", units: "kg" }, clear: vi.fn() }), useUnits: () => "kg" }));
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); cleanup(); nav.push.mockClear(); });

test("rutinas_links_to_the_library_and_it_is_not_a_destination", async () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({ unread_count: 0, items: [] }))));
  vi.spyOn(routines, "list").mockResolvedValue([{ id: "r1", name: "Torso A", exercise_count: 3, last_performed_at: null }]);
  const rutinas = render(createElement(RoutineList));
  const link = await screen.findByRole("link", { name: "Biblioteca de ejercicios" });
  const href = link.getAttribute("href")!;
  expect(href).toBe("/app/entreno/ejercicios");
  rutinas.unmount();
  expect(tabForPath(href)?.id).toBe("entreno");
  expect(destinations.map((tab) => tab.label)).toEqual(["Hoy", "Entreno", "Progreso", "Nutrición"]);
  const segments = render(createElement(SegmentedControl, { segment: "rutinas" }));
  expect(within(segments.container).getAllByRole("link").map((a) => a.textContent)).toEqual(["Rutinas", "Sesiones"]);
  segments.unmount();
  nav.path = href;
  vi.spyOn(routines, "library").mockResolvedValue([]);
  render(createElement(Shell, null, createElement(Library)));
  expect(await screen.findByRole("heading", { name: "Biblioteca de ejercicios", level: 1 })).toBeTruthy();
  const bottom = within(screen.getByRole("navigation", { name: "Navegación inferior" }));
  expect(bottom.getAllByRole("link").map((a) => a.textContent)).toEqual(["Hoy", "Entreno", "Progreso", "Nutrición"]);
  expect(bottom.getByRole("link", { name: "Entreno" }).getAttribute("aria-current")).toBe("page");
  expect(screen.queryByRole("navigation", { name: "Secciones de Entreno" })).toBeNull();
  nav.path = "/app/entreno";
});

const freeDraft = { id: "d1", version: 1, started_at: "2026-12-11T10:00:00Z", routine_id: null, routine_name: "Entreno 11 dic", free: true, exercises: [] };
const routineList = [{ id: "r1", name: "Torso A", exercise_count: 5, last_performed_at: "2026-12-09T10:00:00Z" }, { id: "r2", name: "Pierna", exercise_count: 4, last_performed_at: null }];

test("the_hero_starts_a_free_session", async () => {
  vi.spyOn(sessions, "draft").mockResolvedValue(null);
  vi.spyOn(routines, "list").mockResolvedValue(routineList);
  const start = vi.spyOn(sessions, "startFree").mockResolvedValue(freeDraft);
  vi.spyOn(sessions, "start");
  render(createElement(EntrenoHero));
  expect(await screen.findByRole("heading", { name: "Tu rutina más reciente: Torso A" })).toBeTruthy();
  const primary = screen.getByRole("button", { name: "Empezar rutina Torso A" });
  const secondary = screen.getByRole("button", { name: "Entreno libre" });
  expect(primary.compareDocumentPosition(secondary) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  const cardio = screen.getByRole("link", { name: "Registrar cardio" });
  expect(secondary.compareDocumentPosition(cardio) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  fireEvent.click(secondary);
  await waitFor(() => expect(nav.push).toHaveBeenCalledWith("/app/entreno/sesiones/nueva"));
  expect(start).toHaveBeenCalledWith();
  expect(sessions.start).not.toHaveBeenCalled();
});

test("with_a_draft_the_hero_offers_only_to_continue", async () => {
  const list = vi.spyOn(routines, "list").mockResolvedValue(routineList);
  const get = vi.spyOn(sessions, "draft").mockResolvedValue(freeDraft);
  const first = render(createElement(EntrenoHero));
  expect(await screen.findByRole("heading", { name: "Sesión en curso" })).toBeTruthy();
  expect(screen.getByRole("link", { name: "Continuar sesión" }).getAttribute("href")).toBe("/app/entreno/sesiones/nueva");
  expect(screen.queryByRole("button", { name: "Entreno libre" })).toBeNull();
  first.unmount();
  get.mockResolvedValue({ version: 3, started_at: "2026-12-11T10:00:00Z", routine_id: "r1", routine_name: "Torso A", exercises: [] });
  render(createElement(EntrenoHero));
  expect(await screen.findByRole("link", { name: "Continuar sesión" })).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Entreno libre" })).toBeNull();
  expect(screen.queryByRole("button", { name: /Empezar rutina/ })).toBeNull();
  expect(list).not.toHaveBeenCalled();
});

test("the_empty_state_offers_a_free_session", async () => {
  vi.spyOn(sessions, "draft").mockResolvedValue(null);
  vi.spyOn(routines, "list").mockResolvedValue([]);
  const start = vi.spyOn(sessions, "startFree").mockResolvedValue(freeDraft);
  render(createElement(EntrenoHero));
  expect(await screen.findByRole("heading", { name: "Empieza a entrenar" })).toBeTruthy();
  expect(screen.getByRole("link", { name: "Crear rutina" }).getAttribute("href")).toBe("/app/entreno/rutinas/nueva");
  expect(screen.getByRole("link", { name: "Registrar cardio" }).getAttribute("href")).toBe("/app/entreno/cardio");
  fireEvent.click(screen.getByRole("button", { name: "Entreno libre" }));
  await waitFor(() => expect(start).toHaveBeenCalledTimes(1));
  await waitFor(() => expect(nav.push).toHaveBeenCalledWith("/app/entreno/sesiones/nueva"));
});

const cardioDraft = { id: "d2", version: 2, started_at: "2026-12-11T10:00:00Z", routine_id: null, routine_name: "Cardio 11 dic", free: true, kind: "cardio" as const, exercises: [] };

test("the_hero_opens_the_cardio_logger", async () => {
  vi.spyOn(sessions, "draft").mockResolvedValue(null);
  vi.spyOn(routines, "list").mockResolvedValue(routineList);
  const start = vi.spyOn(sessions, "start"), free = vi.spyOn(sessions, "startFree"), discard = vi.spyOn(sessions, "discard");
  const hero = render(createElement(EntrenoHero));
  const link = await screen.findByRole("link", { name: "Registrar cardio" });
  expect(link.getAttribute("href")).toBe("/app/entreno/cardio");
  fireEvent.click(link);
  expect(start).not.toHaveBeenCalled(); expect(free).not.toHaveBeenCalled(); expect(discard).not.toHaveBeenCalled();
  hero.unmount();
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({ unread_count: 0, items: [] }))));
  vi.spyOn(routines, "exercises").mockResolvedValue([]);
  nav.path = "/app/entreno/cardio";
  render(createElement(Shell, null, createElement(CardioPage)));
  expect(await screen.findByRole("heading", { name: "Registrar cardio", level: 1 })).toBeTruthy();
  expect(screen.getByRole("group", { name: "Modo de registro" })).toBeTruthy();
  expect(screen.getByRole("navigation", { name: "Navegación inferior" })).toBeTruthy();
  expect(start).not.toHaveBeenCalled(); expect(free).not.toHaveBeenCalled();
  cleanup();
  nav.path = "/app/entreno";
  const get = vi.spyOn(sessions, "draft").mockResolvedValue(cardioDraft);
  render(createElement(EntrenoHero));
  expect(await screen.findByRole("heading", { name: "Sesión de cardio en curso" })).toBeTruthy();
  expect(screen.getByRole("link", { name: "Continuar sesión" }).getAttribute("href")).toBe("/app/entreno/cardio");
  expect(screen.queryByRole("link", { name: "Registrar cardio" })).toBeNull();
  expect(screen.queryByRole("button", { name: "Entreno libre" })).toBeNull();
  cleanup();
  get.mockResolvedValueOnce(null).mockResolvedValue(cardioDraft);
  render(createElement(EntrenoHero));
  fireEvent.click(await screen.findByRole("button", { name: "Entreno libre" }));
  expect(await screen.findByText("Sesión de cardio en curso")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Continuar" }));
  expect(nav.push).toHaveBeenCalledWith("/app/entreno/cardio");
});

test("the_empty_state_offers_cardio", async () => {
  vi.spyOn(sessions, "draft").mockResolvedValue(null);
  vi.spyOn(routines, "list").mockResolvedValue([]);
  const start = vi.spyOn(sessions, "startFree");
  render(createElement(EntrenoHero));
  expect(await screen.findByRole("heading", { name: "Empieza a entrenar" })).toBeTruthy();
  expect(screen.getByRole("link", { name: "Crear rutina" })).toBeTruthy();
  expect(screen.getByRole("button", { name: "Entreno libre" })).toBeTruthy();
  const cardio = screen.getByRole("link", { name: "Registrar cardio" });
  expect(cardio.getAttribute("href")).toBe("/app/entreno/cardio");
  fireEvent.click(cardio);
  expect(start).not.toHaveBeenCalled();
});

test("with_a_cardio_draft_the_hero_offers_only_to_continue", async () => {
  const list = vi.spyOn(routines, "list").mockResolvedValue(routineList);
  vi.spyOn(sessions, "draft").mockResolvedValue({ ...cardioDraft, kind: "cardio", entries: [], server_now: "2026-12-11T10:00:00Z" });
  render(createElement(EntrenoHero));
  expect(await screen.findByRole("heading", { name: "Sesión de cardio en curso" })).toBeTruthy();
  expect(screen.getByRole("link", { name: "Continuar sesión" }).getAttribute("href")).toBe("/app/entreno/cardio");
  expect(screen.queryByRole("button", { name: "Entreno libre" })).toBeNull();
  expect(screen.queryByRole("link", { name: "Registrar cardio" })).toBeNull();
  expect(screen.queryByRole("button", { name: /Empezar rutina/ })).toBeNull();
  expect(list).not.toHaveBeenCalled();
});

test("hoy_lists_a_cardio_session", async () => {
  vi.spyOn(progress, "week").mockResolvedValue({ week_start: "2026-12-07", week_end: "2026-12-13", sessions: 2, volume_kg: 1000 });
  vi.spyOn(progress, "training").mockRejectedValue(new Error("offline"));
  vi.spyOn(bodyApi, "summary").mockRejectedValue(new Error("offline"));
  vi.spyOn(progress, "today").mockResolvedValue([
    { id: "s1", started_at: "2026-12-11T07:00:00Z", routine_name: "Torso A", kind: "strength", duration_s: 3600, distance_km: null },
    { id: "c1", started_at: "2026-12-11T09:00:00Z", routine_name: "Cardio 11 dic", kind: "cardio", duration_s: 1920, distance_km: 5 },
  ]);
  const list = vi.spyOn(history, "list");
  render(createElement(Hoy));
  const day = await screen.findByRole("region", { name: "Sesiones de hoy" });
  const rows = await within(day).findAllByRole("listitem");
  expect(rows).toHaveLength(2);
  expect(within(rows[1]).getByText("Cardio 11 dic")).toBeTruthy();
  expect(within(rows[1]).getByText("Cardio")).toBeTruthy();
  expect(within(rows[1]).getByText("32 min")).toBeTruthy();
  expect(within(rows[1]).getByText("5,00 km")).toBeTruthy();
  expect(within(rows[0]).getByText("Torso A")).toBeTruthy();
  expect(screen.queryByText("Empieza a entrenar")).toBeNull();
  expect(screen.queryByRole("link", { name: "Crear tu primera rutina" })).toBeNull();
  expect(list).not.toHaveBeenCalled();
});
