import { createElement, type ReactNode } from "react";
import { readCss } from "./style-helper";
import { afterEach, expect, test, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { Hoy } from "../app/hoy/Hoy";
import { progress } from "../app/progress/api";
import { history } from "../app/history/api";
import { bodyApi } from "../app/progress/body-api";
import { EntrenoHero } from "../app/sessions/EntrenoHero";
import { sessions, SessionConflictError } from "../app/sessions/api";
import { Shell } from "../app/shell/Shell";
import { SegmentedControl } from "../app/shell/SegmentedControl";
import { destinations, tabForPath } from "../app/shell/destinations";
import { RoutineList } from "../app/routines/RoutineList";
import { routines } from "../app/routines/api";
import CardioPage from "../app/app/entreno/cardio/page";
import Library from "../app/app/entreno/ejercicios/page";
import { CardioLogger } from "../app/sessions/CardioLogger";
import { RoutineDetail } from "../app/routines/RoutineDetail";
import { AuthError, auth } from "../app/auth/api";
import AppLayout from "../app/app/layout";
import { RoutineEditor } from "../app/routines/RoutineEditor";
import { ArchivedRoutines } from "../app/routines/ArchivedRoutines";
import { exerciseCount } from "../app/shared/plural";

// The router and the profile store are stable objects, as in the app, so the session guard's check does not loop.
const nav = vi.hoisted(() => {
  const push = vi.fn();
  return { path: "/app/entreno", search: "", push, router: { push, replace: vi.fn(), refresh: vi.fn() } };
});
vi.mock("next/navigation", () => ({ usePathname: () => nav.path, useRouter: () => nav.router, useSearchParams: () => new URLSearchParams(nav.search) }));
const profileStore = vi.hoisted(() => ({ status: "ready", profile: { display_name: "Ana", timezone: "Europe/Madrid", units: "kg" }, clear: vi.fn(), load: vi.fn(async () => {}) }));
vi.mock("../app/account/ProfileProvider", () => ({ ProfileProvider: ({ children }: { children: ReactNode }) => children, useProfile: () => profileStore, useUnits: () => "kg" }));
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

const quietFetch = () => vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({ unread_count: 0, items: [] }))));
const header = () => document.querySelector("header.top-bar") as HTMLElement;
function backAt(path: string) {
  const back = vi.spyOn(window.history, "back");
  nav.path = path;
  quietFetch();
  const view = render(createElement(Shell, null, "Contenido"));
  const link = within(header()).queryAllByRole("link").find((a) => a.classList.contains("back-link")) ?? null;
  if (link) { fireEvent.click(link); expect(back).not.toHaveBeenCalled(); expect(link.getAttribute("href")).toMatch(/^\/app\//); }
  const found = link && { name: link.getAttribute("aria-label"), href: link.getAttribute("href"), text: link.textContent };
  view.unmount();
  nav.path = "/app/entreno";
  back.mockRestore();
  return found;
}

test("the_profile_lives_in_the_top_bar_only", () => {
  quietFetch();
  nav.path = "/app/hoy";
  for (const width of [390, 768, 1280]) {
    Object.defineProperty(window, "innerWidth", { value: width, configurable: true });
    const view = render(createElement(Shell, null, "Contenido"));
    const profile = screen.getAllByRole("link", { name: "Perfil y ajustes" });
    expect(profile).toHaveLength(1);
    expect(header().contains(profile[0])).toBe(true);
    expect(profile[0].getAttribute("href")).toBe("/app/ajustes");
    for (const name of ["Asistente", "Comunidad", "Notificaciones", "Perfil y ajustes"]) {
      const link = within(header()).getByRole("link", { name });
      expect(Number(link.querySelector("svg")!.getAttribute("width"))).toBeGreaterThanOrEqual(24);
    }
    for (const selector of ["aside.sidebar", "aside.rail"]) {
      const aside = document.querySelector(selector) as HTMLElement;
      expect(within(aside).queryByRole("link", { name: /Perfil|Ajustes/ })).toBeNull();
      expect(within(aside).getAllByRole("link").map((a) => a.textContent?.trim())).toEqual(["Hoy", "Entreno", "Progreso", "Nutrición"]);
    }
    view.unmount();
  }
  const css = readCss("app/shell/shell.css");
  expect(css.rules(".profile-entry", { match: "mentions" })).not.toContainEqual(expect.objectContaining({ display: "none" }));
  expect(css.rules(".top-bar > span", { match: "mentions" })).not.toContainEqual(expect.objectContaining({ display: "none" }));
});

test("nutrici_n_screens_link_back_to_nutrici_n", () => {
  for (const path of ["/app/nutricion/anadir", "/app/nutricion/comidas", "/app/nutricion/objetivo", "/app/nutricion/recetas", "/app/nutricion/recetas/nueva", "/app/nutricion/recetas/r1", "/app/nutricion/recetas/r1/editar"]) {
    expect(backAt(path), path).toEqual({ name: "Volver a Nutrición", href: "/app/nutricion", text: "‹ Nutrición" });
  }
  expect(backAt("/app/nutricion")).toBeNull();
});

test("entreno_screens_link_back_to_their_list", () => {
  const entreno = { name: "Volver a Entreno", href: "/app/entreno", text: "‹ Entreno" };
  for (const path of ["/app/entreno/cardio", "/app/entreno/ejercicios", "/app/entreno/rutinas/archivadas", "/app/entreno/rutinas/nueva", "/app/entreno/rutinas/r1"]) expect(backAt(path), path).toEqual(entreno);
  expect(backAt("/app/entreno/ejercicios/e1")).toEqual({ name: "Volver a Ejercicios", href: "/app/entreno/ejercicios", text: "‹ Ejercicios" });
  expect(backAt("/app/entreno/rutinas/r1/editar")).toEqual({ name: "Volver a Rutina", href: "/app/entreno/rutinas/r1", text: "‹ Rutina" });
  expect(backAt("/app/entreno/sesiones/s1")).toEqual({ name: "Volver a Sesiones", href: "/app/entreno?segmento=sesiones", text: "‹ Sesiones" });
});

test("ajustes_and_the_top_bar_screens_link_back", () => {
  for (const path of ["/app/ajustes/perfil", "/app/ajustes/preferencias", "/app/ajustes/seguridad", "/app/ajustes/datos"]) expect(backAt(path), path).toEqual({ name: "Volver a Ajustes", href: "/app/ajustes", text: "‹ Ajustes" });
  for (const path of ["/app/asistente", "/app/comunidad", "/app/notificaciones", "/app/ajustes"]) expect(backAt(path), path).toEqual({ name: "Volver a Hoy", href: "/app/hoy", text: "‹ Hoy" });
  for (const path of ["/app/hoy", "/app/entreno", "/app/progreso", "/app/nutricion", "/app/entreno/sesiones/nueva"]) expect(backAt(path), path).toBeNull();
});

test("the_cardio_screen_keeps_one_back_link_while_focused", async () => {
  nav.path = "/app/entreno/cardio";
  quietFetch();
  vi.spyOn(routines, "exercises").mockResolvedValue([{ id: "run", name: "Correr", kind: "cardio", custom: false, archived: false }] as never);
  const headerLinks = () => within(header()).getAllByRole("link", { name: "Volver a Entreno" });
  const bodyLinks = () => screen.getAllByRole("link", { name: "Volver a Entreno" }).filter((a) => !header().contains(a));
  const cardio = { id: "d1", kind: "cardio", version: 2, started_at: "2026-12-11T10:00:00Z", routine_id: null, routine_name: "Cardio 11 dic", free: true, server_now: "2026-12-11T10:00:00Z", exercises: [], entries: [{ exercise_id: "run", name: "Correr", duration_s: 1800, distance_km: null, avg_hr: null, notes: null, target_duration_s: null, target_distance_km: null, running_since: null }] };
  // loading: the draft request has not answered yet
  const draft = vi.spyOn(sessions, "draft").mockReturnValue(new Promise(() => {}) as never);
  const loading = render(createElement(Shell, null, createElement(CardioLogger)));
  expect(headerLinks()).toHaveLength(1);
  expect(bodyLinks()).toHaveLength(0);
  loading.unmount();
  // start: no draft yet
  draft.mockResolvedValue(null as never);
  const start = render(createElement(Shell, null, createElement(CardioLogger)));
  await act(async () => { await Promise.resolve(); });
  expect(headerLinks()).toHaveLength(1);
  expect(bodyLinks()).toHaveLength(0);
  start.unmount();
  // error: the draft request fails
  draft.mockRejectedValue(new Error("offline"));
  const failed = render(createElement(Shell, null, createElement(CardioLogger)));
  await act(async () => { await Promise.resolve(); });
  expect(headerLinks()).toHaveLength(1);
  expect(bodyLinks()).toHaveLength(0);
  failed.unmount();
  // stopwatch and manual: focused, the header keeps only the back link
  draft.mockResolvedValue(cardio as never);
  const editor = render(createElement(Shell, null, createElement(CardioLogger)));
  await screen.findByLabelText("Nombre de la sesión");
  expect(header().className).toContain("focused-top-bar");
  expect(header().className).toContain("has-back");
  expect(headerLinks()).toHaveLength(1);
  expect(bodyLinks()).toHaveLength(0);
  const css = readCss("app/shell/shell.css");
  expect(css.rules(".focused-top-bar.has-back > :not(.back-link), .focused-top-bar.has-back .top-bar-actions", { media: null, match: "exact" })).toContainEqual({ display: "none" });
  fireEvent.click(screen.getByRole("button", { name: "Manual" }));
  expect(headerLinks()).toHaveLength(1);
  expect(bodyLinks()).toHaveLength(0);
  editor.unmount();
  // ended: a conflict whose latest draft no longer exists; the recovery action stays in the body
  vi.useFakeTimers({ toFake: ["Date", "setTimeout", "clearTimeout", "setInterval", "clearInterval"] });
  vi.setSystemTime(new Date("2026-12-11T10:00:00Z"));
  const advance = (ms: number) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });
  vi.spyOn(sessions, "saveCardio").mockRejectedValue(new SessionConflictError("version_conflict", null));
  render(createElement(Shell, null, createElement(CardioLogger)));
  await advance(0);
  fireEvent.change(screen.getByLabelText("Distancia (km)"), { target: { value: "5,2" } });
  await advance(600);
  draft.mockResolvedValue(null as never);
  fireEvent.click(screen.getByRole("button", { name: "Cargar la última versión" }));
  await advance(0);
  expect(screen.getByText("Esta sesión ya no está en curso")).toBeTruthy();
  expect(headerLinks()).toHaveLength(1);
  expect(bodyLinks()).toHaveLength(1);
  vi.useRealTimers();
  nav.path = "/app/entreno";
});

test("cerrar_sesi_n_is_a_styled_secondary_button", async () => {
  quietFetch();
  nav.path = "/app/hoy";
  const logout = vi.spyOn(auth, "logout").mockResolvedValue(undefined as never);
  render(createElement(Shell, null, "Contenido"));
  const button = screen.getByRole("button", { name: "Cerrar sesión" });
  expect(button.className).toBe("logout-button");
  const css = readCss("app/shell/shell.css");
  expect(css.rules(".logout-button")).toContainEqual(expect.objectContaining({ "min-height": "44px", border: "1px solid var(--border-strong)", font: "inherit" }));
  fireEvent.click(button);
  await waitFor(() => expect(logout).toHaveBeenCalledTimes(1));
  nav.path = "/app/entreno";
});

test("the_interactive_controls_reach_44_px", async () => {
  const rules: [ReturnType<typeof readCss>, string[]][] = [
    [readCss("app/shell/shell.css"), [".segmented-control a", ".back-link", ".shell-content [role=alert] a, .body-dialog a, .shell-content section > a"]],
    [readCss("app/progress/training.css"), [".training-card :is(button,a)"]],
    [readCss("app/account/account.css"), [".account a"]],
    [readCss("app/progress/body.css"), [".body-card a"]],
    [readCss("app/routines/routines.css"), [".routines a", ".routines button"]],
    [readCss("app/sessions/sessions.css"), [".draft-banner a, .session-card a, .session-hero-actions a, .sessions a, .session-summary a"]],
    [readCss("app/history/history.css"), [".history a"]],
    [readCss("app/nutrition/nutrition.css"), [".nutrition-day a, .nutrition-date a, .nutrition-recipes a, .nutrition-recipe a, .nutrition-primary", ".nutrition-summary-link, .nutrition-segments a, .nutrition-form a"]],
    [readCss("app/hoy/hoy.css"), [".hoy-timeline li a, .hoy-empty a, .hoy [role=alert] a", ".hoy-tile, .hoy-tile-link"]],
    [readCss("app/assistant/assistant.css"), [".assistant-action-controls a"]],
    [readCss("app/progress/progress.css"), [".progress-segments a", ".week-progress :is(a,button)"]],
  ];
  const textLinks = new Set([".account a", ".shell-content [role=alert] a, .body-dialog a, .shell-content section > a", ".progress-segments a", ".body-card a", ".history a", ".assistant-action-controls a", ".draft-banner a, .session-card a, .session-hero-actions a, .sessions a, .session-summary a", ".nutrition-day a, .nutrition-date a, .nutrition-recipes a, .nutrition-recipe a, .nutrition-primary", ".nutrition-summary-link, .nutrition-segments a, .nutrition-form a"]);
  expect(readCss("app/routines/routines.css").rules(".routines button, .routines a", { match: "exact" })).toContainEqual(expect.objectContaining({ "min-height": "44px" }));
  expect(readCss("app/community/community.css").rules(".community-button")).toContainEqual(expect.objectContaining({ "min-height": "44px" }));
  const account = readCss("app/account/account.css");
  expect(account.rules(".account-menu a")).toContainEqual(expect.objectContaining({ "min-height": "44px" }));
  expect(account.rules(".account .account-attribution-links a", { media: null, match: "exact" })).toContainEqual({ display: "inline-flex", "align-items": "center", "min-height": "44px" });
  for (const [css, selectors] of rules) {
    for (const selector of selectors) {
      const found = css.rules(selector);
      expect(found.some((props) => props["min-height"] === "44px"), `${css.source[0]} ${selector}`).toBe(true);
      if (textLinks.has(selector)) expect(found.some((props) => props["padding-inline"] === "var(--space-md)"), `${css.source[0]} ${selector} padding`).toBe(true);
    }
  }
  expect(readCss("app/history/history.css").lengths(["width", "min-width"]).filter((length) => length.unit === "px")).toEqual([]);
  vi.spyOn(routines, "get").mockResolvedValue({ id: "r", name: "Fuerza", kind: "strength", exercises: [{ exercise_id: "a", name: "Press banca", target_sets: 3, target_reps: 8 }] } as never);
  quietFetch();
  render(createElement(RoutineDetail, { id: "r" }));
  const edit = await screen.findByRole("button", { name: "Editar" });
  expect(edit.closest('[role="group"]')).toBe(screen.getByRole("button", { name: /Empezar/ }).closest('[role="group"]'));
  expect(screen.queryByRole("link", { name: "Editar" })).toBeNull();
});

test("the_date_of_hoy_reads_in_spanish", async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-11T10:00:00Z"));
  try {
    vi.spyOn(progress, "week").mockResolvedValue({ week_start: "2026-12-07", week_end: "2026-12-13", sessions: 0, volume_kg: 0 });
    vi.spyOn(progress, "training").mockRejectedValue(new Error("offline"));
    vi.spyOn(bodyApi, "summary").mockRejectedValue(new Error("offline"));
    vi.spyOn(progress, "today").mockResolvedValue([]);
    vi.spyOn(history, "list").mockResolvedValue({ items: [], next_cursor: null } as never);
    render(createElement(Hoy));
    const line = document.querySelector(".hoy-header p:first-child") as HTMLElement;
    expect(line.textContent).toBe("Viernes, 11 de diciembre de 2026");
    const css = readCss("app/hoy/hoy.css");
    expect(css.declarations.filter((declaration) => declaration.prop === "text-transform" && declaration.value.startsWith("capitalize"))).toEqual([]);
  } finally {
    vi.useRealTimers();
  }
});

test("counts_agree_in_number", async () => {
  expect(exerciseCount(1)).toBe("1 ejercicio");
  expect(exerciseCount(2)).toBe("2 ejercicios");
  const one = [{ id: "r1", name: "Torso A", exercise_count: 1, last_performed_at: null }];
  const two = [{ id: "r2", name: "Pierna", exercise_count: 2, last_performed_at: null }];
  vi.spyOn(sessions, "draft").mockResolvedValue(null);
  const list = vi.spyOn(routines, "list").mockResolvedValue(one);
  const hero = render(createElement(EntrenoHero));
  expect(await screen.findByText(/^1 ejercicio ·/)).toBeTruthy();
  hero.unmount();
  list.mockResolvedValue(two);
  const heroTwo = render(createElement(EntrenoHero));
  expect(await screen.findByText(/^2 ejercicios ·/)).toBeTruthy();
  heroTwo.unmount();
  list.mockResolvedValue([...one, ...two]);
  const lists = render(createElement(RoutineList));
  await screen.findByText("Torso A");
  expect(screen.getByText(/^1 ejercicio ·/)).toBeTruthy();
  expect(screen.getByText(/^2 ejercicios ·/)).toBeTruthy();
  lists.unmount();
  list.mockResolvedValue([...one, ...two]);
  render(createElement(ArchivedRoutines));
  await screen.findByText("Torso A");
  expect(screen.getByText(/^1 ejercicio ·/)).toBeTruthy();
  expect(screen.getByText(/^2 ejercicios ·/)).toBeTruthy();
  expect(screen.queryByText(/1 ejercicios/)).toBeNull();
  cleanup();
  vi.spyOn(routines, "exercises").mockResolvedValue([{ id: "a", slug: "a", name: "Press banca" }, { id: "b", slug: "b", name: "Remo" }] as never);
  vi.spyOn(routines, "create").mockResolvedValue({ id: "n", name: "Nueva", exercises: [] } as never);
  for (const [names, text] of [[["Press banca"], "Rutina guardada · 1 ejercicio"], [["Press banca", "Remo"], "Rutina guardada · 2 ejercicios"]] as const) {
    render(createElement(RoutineEditor));
    fireEvent.change(screen.getByLabelText("Nombre de la rutina"), { target: { value: "Nueva" } });
    for (const name of names) { fireEvent.click(screen.getByRole("button", { name: "Añadir ejercicio" })); fireEvent.click(await screen.findByRole("button", { name })); }
    fireEvent.click(screen.getByRole("button", { name: "Continuar a objetivos" }));
    fireEvent.click(screen.getByRole("button", { name: "Continuar a revisar" }));
    fireEvent.click(screen.getByRole("button", { name: "Guardar rutina" }));
    expect(await screen.findByText(text)).toBeTruthy();
    cleanup();
  }
});

test("moving_between_screens_keeps_the_shell", async () => {
  quietFetch();
  const me = vi.spyOn(auth, "me").mockResolvedValue({ id: "1", email: "ana@example.com", display_name: "Ana", onboarded: true });
  nav.path = "/app/hoy";
  nav.search = "";
  const screenAt = (text: string) => createElement(AppLayout, null, createElement("p", null, text));
  const view = render(screenAt("Pantalla Hoy"));
  expect(await screen.findByText("Pantalla Hoy")).toBeTruthy();
  expect(me).toHaveBeenCalledTimes(1);
  const shell = { top: header(), side: screen.getByRole("navigation", { name: "Navegación lateral" }), bottom: screen.getByRole("navigation", { name: "Navegación inferior" }) };
  // «Comprobando tu sesión…» must never replace the shell once the session is confirmed.
  const checking: string[] = [];
  const observer = new MutationObserver(() => { if (document.body.textContent!.includes("Comprobando tu sesión…")) checking.push(nav.path); });
  observer.observe(document.body, { childList: true, subtree: true, characterData: true });
  const stays = () => {
    expect(screen.queryByText("Comprobando tu sesión…")).toBeNull();
    expect(header()).toBe(shell.top);
    expect(screen.getByRole("navigation", { name: "Navegación lateral" })).toBe(shell.side);
    expect(screen.getByRole("navigation", { name: "Navegación inferior" })).toBe(shell.bottom);
  };

  nav.path = "/app/entreno";
  view.rerender(screenAt("Pantalla Entreno"));
  stays();
  expect(screen.getByText("Pantalla Entreno")).toBeTruthy();
  await waitFor(() => expect(me).toHaveBeenCalledTimes(2));
  stays();

  // The session expires before the next move: the move ends on log in with the screen as next.
  me.mockRejectedValueOnce(new AuthError("unauthenticated", 401));
  nav.path = "/app/progreso";
  nav.search = "segmento=cuerpo";
  view.rerender(screenAt("Pantalla Progreso"));
  stays();
  await waitFor(() => expect(nav.router.replace).toHaveBeenCalledWith("/login?next=%2Fapp%2Fprogreso%3Fsegmento%3Dcuerpo"));
  expect(me).toHaveBeenCalledTimes(3);
  expect(profileStore.clear).toHaveBeenCalled();
  stays();
  observer.disconnect();
  expect(checking).toEqual([]);
  view.unmount();
  nav.path = "/app/entreno";
  nav.search = "";
  nav.router.replace.mockClear();
});
