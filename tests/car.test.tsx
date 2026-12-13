import { readFileSync } from "node:fs";
import { colorLiterals, readCss } from "./style-helper";
import { createRequire } from "node:module";
import { createHash } from "node:crypto";
import { afterEach, expect, test, vi } from "vitest";
import { createElement } from "react";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { routines } from "../app/routines/api";
import { sessions, SessionError, SessionConflictError } from "../app/sessions/api";
import { CardioLogger } from "../app/sessions/CardioLogger";
import { EntrenoHero } from "../app/sessions/EntrenoHero";
import { FocusedFlowContext, Shell } from "../app/shell/Shell";
import { CardioSaved } from "../app/sessions/CardioFinish";
import { CardioManualForm } from "../app/sessions/CardioManualForm";
import { formatPace, historyRoute } from "../app/sessions/cardio-form";
import Entreno from "../app/app/entreno/page";
import { segmentRoute } from "../app/app/entreno/segment";
import { history } from "../app/history/api";
import { progress } from "../app/progress/api";

const { JSDOM } = createRequire(import.meta.url)("jsdom") as {
  JSDOM: new (html: string, options: { runScripts: string }) => { window: Window & typeof globalThis };
};

type Concept = { id: string; screen: string; file: string; viewports: number[]; themes: string[]; states: string[]; copy: string; deviations: string[] };

const surfaces: Record<string, string[]> = {
  "logger-cardio": ["Registrar cardio", "Cronómetro", "Manual", "Cardio 11 dic", "Pausar", "Reanudar", "En pausa", "Siguiente entrada", "Objetivo: 30 min · 5,00 km", "Guardado", "No se ha podido guardar", "Reintentar", "Esta sesión cambió en otro dispositivo", "Cargar la última versión", "Cardio guardado", "5:48 min/km", "Se perderá el borrador y su tiempo", 'role="dialog"', 'role="timer"'],
  "formulario-cardio": ["Duración, horas", "Duración, minutos", "Distancia (km)", "Pulsaciones medias (ppm)", "Notas", "Fecha y hora", 'inputmode="numeric"', "Guardar cardio", "Guardando", "La duración debe ser de entre 1 minuto y 24 horas.", "La distancia debe estar entre 0,01 y 1000 km, con dos decimales como máximo.", "Las pulsaciones medias deben ser un número entero entre 30 y 250.", "Las notas admiten hasta 500 caracteres.", "La sesión no puede terminar en el futuro ni haber empezado hace más de 30 días.", "El nombre debe tener entre 1 y 80 caracteres.", "Cardio guardado", "5:46 min/km"],
  "historial-cardio": ["Historial", "Cardio", "32 min", "5,00 km", "6:24 min/km", "Torso A", "Sin distancia", "Sin registro", "Ritmo medio", "1. Correr", "2. Caminar", "Eliminar sesión", "Desaparecerá del Historial y de las cifras de la semana", 'role="dialog"', "Reintentar"],
  "progreso-cardio": ["Cardio", "Aún no has registrado cardio", "Registrar cardio", "Últimas 12 semanas: 3 sesiones, 1 h 45 min y 8,00 km", "Semana", "Sesiones", "Duración", "Distancia", "Sin registro", "El volumen de fuerza no cambia", "Reintentar"],
  "rutina-cardio": ["Fuerza", "Cardio", "Duración objetivo (min)", "Distancia objetivo (km)", "Indica una duración o una distancia objetivo.", "Elegir ejercicio de cardio", "Natación", "Elíptica", "Rodaje suave", "30 min · 5,00 km", "Rutinas", "Guardar rutina", 'role="dialog"', "Reintentar"],
  "entrada-cardio": ["Registrar cardio", "Entreno libre", "Crear rutina", "Empezar", "Sesión de cardio en curso", "Continuar sesión", "Ya tienes una sesión en curso", "Descartar y empezar", "Cancelar", "Confirmar descarte y empezar", "Reintentar", 'role="dialog"'],
};
const logger = ["empty", "running", "paused", "saved", "error", "conflict"];
const common = ["empty", "loading", "error", "saved"];

test("the_cardio_screens_have_accepted_concepts", () => {
  const root = "docs/design/concepts/07/";
  const manifest: Concept[] = JSON.parse(readFileSync(root + "manifest.json", "utf8"));
  expect(manifest.map((item) => item.id)).toEqual(["concept-01", "concept-02", "concept-03", "concept-04", "concept-05", "concept-06"]);
  expect(manifest.map((item) => item.screen)).toEqual(Object.keys(surfaces));
  const texts = new Map<string, Set<string>>();
  for (const item of manifest) {
    const states = item.screen === "logger-cardio" ? logger : common;
    expect(item.viewports).toEqual([390, 1280]);
    expect(item.themes).toEqual(["light", "dark"]);
    expect(item.states).toEqual(states);
    expect(item.copy).toBe("es");
    expect(item.deviations.every((entry) => entry.includes("DESIGN.md"))).toBe(true);
    // Acceptance is recorded later by the product owner: exactly one marker, pending now or accepted then.
    const pending = item.deviations.filter((entry) => entry.includes("PENDIENTE")).length;
    const accepted = item.deviations.filter((entry) => /aceptado por Igor el \d{4}-\d{2}-\d{2}/.test(entry)).length;
    expect(pending + accepted).toBeGreaterThan(0);
    expect(pending === 0 || accepted === 0).toBe(true);
    const html = readFileSync(root + item.file, "utf8");
    expect(html).toContain('lang="es"');
    expect(html).toContain("../../../../app/design/tokens.css");
    expect(html).toContain("../../../../app/design/scale.css");
    expect(colorLiterals(html, "hex")).toEqual([]);
    expect(colorLiterals(html, "rgb", "hsl")).toEqual([]);
    for (const copy of surfaces[item.screen]) expect(html).toContain(copy);
    const dom = new JSDOM(html, { runScripts: "dangerously" });
    const doc = dom.window.document;
    expect(doc.querySelector('[aria-label="Navegación lateral"]')).not.toBeNull();
    expect(doc.querySelector('[aria-label="Navegación inferior"]')).not.toBeNull();
    expect(doc.querySelector('header [aria-label="Comunidad"]')).toBeNull();
    for (const state of states) {
      const panels = [...doc.querySelectorAll<HTMLElement>(`[data-state="${state}"]`)];
      expect(panels.length).toBe(1);
      const text = panels[0].textContent!.replace(/\s+/g, " ").trim();
      expect(text.length).toBeGreaterThan(80);
      const key = `${item.screen}:${state}`;
      const seen = texts.get(state) ?? new Set<string>();
      expect(seen.has(text), key).toBe(false);
      seen.add(text);
      texts.set(state, seen);
    }
    expect(doc.querySelectorAll("[data-state]").length).toBe(states.length);
    const visible = () => [...doc.querySelectorAll<HTMLElement>("[data-state]")].filter((panel) => !panel.hidden);
    expect(visible()).toHaveLength(1);
    for (const state of states) {
      doc.querySelector<HTMLButtonElement>(`[data-select-state="${state}"]`)!.click();
      expect(visible()).toHaveLength(1);
      expect(visible()[0].dataset.state).toBe(state);
    }
    doc.querySelector<HTMLButtonElement>('[data-theme="dark"]')!.click();
    expect(doc.documentElement.className).toBe("dark");
    for (const dialog of doc.querySelectorAll('[role="dialog"]')) expect(dialog.getAttribute("aria-label")).toBeTruthy();
    dom.window.close();
  }
});

vi.mock("../app/account/ProfileProvider", () => ({ useProfile: () => ({ status: "ready", profile: { display_name: "Ana", timezone: "Europe/Madrid", units: "kg" }, reload: vi.fn(), clear: vi.fn() }), useUnits: () => "kg" }));
const nav = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: nav.push }), usePathname: () => "/app/entreno/cardio", useSearchParams: () => new URLSearchParams() }));
afterEach(() => { nav.push.mockClear(); vi.useRealTimers(); vi.restoreAllMocks(); vi.unstubAllGlobals(); cleanup(); });

const catalog = [{ id: "run", name: "Correr", kind: "cardio" }, { id: "walk", name: "Caminar", kind: "cardio" }] as never;
const saved = { session: { id: "s1", name: "Cardio 11 dic" }, summary: { kind: "cardio" as const, duration_s: 1800, distance_km: 5.2, entries: 1, pace_s_per_km: 346 } };
async function openForm() {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(2026, 11, 11, 10, 30));
  vi.spyOn(routines, "exercises").mockResolvedValue(catalog);
  const draft = [vi.spyOn(sessions, "draft"), vi.spyOn(sessions, "start"), vi.spyOn(sessions, "startFree"), vi.spyOn(sessions, "discard")];
  render(createElement(CardioManualForm));
  await screen.findByRole("option", { name: "Correr" });
  return draft;
}
const type = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });

test("a_member_logs_a_5_km_run_by_hand", async () => {
  const body = { session: { id: "s1", name: "Cardio 11 dic", kind: "cardio" }, summary: { kind: "cardio", duration_s: 1800, distance_km: 5, entries: 1, pace_s_per_km: 360 } };
  const fetcher = vi.fn().mockResolvedValue(new Response(JSON.stringify(body), { status: 201 }));
  vi.stubGlobal("fetch", fetcher);
  const result = await sessions.logCardio({ entries: [{ exercise_id: "run", duration_s: 1800, distance_km: 5, avg_hr: 150 }] });
  expect(fetcher).toHaveBeenCalledTimes(1);
  const [url, options] = fetcher.mock.calls[0];
  expect(url).toBe("/api/sessions/cardio");
  expect(options.method).toBe("POST");
  expect(JSON.parse(options.body)).toEqual({ entries: [{ exercise_id: "run", duration_s: 1800, distance_km: 5, avg_hr: 150 }] });
  expect(result.summary).toEqual({ kind: "cardio", duration_s: 1800, distance_km: 5, entries: 1, pace_s_per_km: 360 });
  expect(result.session.name).toBe("Cardio 11 dic");
  expect(formatPace(result.summary.pace_s_per_km)).toBe("6:00 min/km");
  const lock = readFileSync("contracts.lock", "utf8"), sha = createHash("sha256").update(readFileSync("contracts/session-api.md")).digest("hex");
  expect(lock).toContain("session-api.md:\n    revision: dcfffa07b3365754cdd1ec7ed395f97c7be007fc\n    sha256: " + sha);
  expect(readFileSync("contracts/session-api.md", "utf8")).toContain("POST /sessions/cardio");
});

test("the_manual_form_saves_a_session", async () => {
  const draft = await openForm();
  const log = vi.spyOn(sessions, "logCardio").mockResolvedValue(saved);
  fireEvent.change(screen.getByLabelText("Actividad"), { target: { value: "run" } });
  type("Duración, horas", "0"); type("Duración, minutos", "30"); type("Distancia (km)", "5,2"); type("Pulsaciones medias (ppm)", "150"); type("Notas", "Rodaje suave");
  for (const label of ["Duración, horas", "Duración, minutos", "Distancia (km)", "Pulsaciones medias (ppm)", "Fecha y hora"]) {
    const input = screen.getByLabelText(label);
    expect(input.getAttribute("type")).toBe("text");
    expect(["numeric", "decimal"]).toContain(input.getAttribute("inputmode"));
  }
  expect(screen.getByLabelText("Distancia (km)").getAttribute("inputmode")).toBe("decimal");
  expect(screen.getByLabelText("Fecha y hora")).toHaveProperty("value", "11/12/2026 10:30");
  expect(document.querySelector("input[type=number]")).toBeNull();
  type("Fecha y hora", "11/12/2026 10:00");
  fireEvent.click(screen.getByRole("button", { name: "Guardar cardio" }));
  expect(await screen.findByRole("heading", { name: "Cardio guardado" })).toBeTruthy();
  expect(log).toHaveBeenCalledTimes(1);
  expect(log.mock.calls[0][0].started_at).toBe(new Date(2026, 11, 11, 10, 0).toISOString());
  expect(log.mock.calls[0][0].entries).toEqual([{ exercise_id: "run", duration_s: 1800, distance_km: 5.2, avg_hr: 150, notes: "Rodaje suave" }]);
  expect(log.mock.calls[0][0]).not.toHaveProperty("name");
  for (const text of ["30 min", "5,20 km", "5:46 min/km", "150 ppm"]) expect(screen.getByText(text)).toBeTruthy();
  expect(screen.getByRole("link", { name: "Ver en Historial" }).getAttribute("href")).toBe("/app/entreno?segmento=sesiones");
  for (const spy of draft) expect(spy).not.toHaveBeenCalled();
});

test("the_manual_form_shows_exact_messages_in_spanish", async () => {
  const draft = await openForm();
  (draft[0] as unknown as { mockResolvedValue: (value: unknown) => void }).mockResolvedValue({ id: "d9", version: 1, started_at: "2026-12-11T10:00:00Z", routine_id: "r1", routine_name: "Torso A", exercises: [] });
  const log = vi.spyOn(sessions, "logCardio").mockResolvedValue(saved);
  type("Nombre de la sesión", "n".repeat(81));
  type("Duración, horas", "0"); type("Duración, minutos", "0"); type("Distancia (km)", "1000,5"); type("Pulsaciones medias (ppm)", "251");
  type("Notas", "x".repeat(501)); type("Fecha y hora", "11/12/2027 10:30");
  fireEvent.click(screen.getByRole("button", { name: "Guardar cardio" }));
  const messages = ["El nombre debe tener entre 1 y 80 caracteres.", "La duración debe ser de entre 1 minuto y 24 horas.", "La distancia debe estar entre 0,01 y 1000 km, con dos decimales como máximo.", "Las pulsaciones medias deben ser un número entero entre 30 y 250.", "Las notas admiten hasta 500 caracteres.", "La sesión no puede terminar en el futuro ni haber empezado hace más de 30 días."];
  const fields = ["Nombre de la sesión", "Duración, horas", "Distancia (km)", "Pulsaciones medias (ppm)", "Notas", "Fecha y hora"];
  for (const [i, text] of messages.entries()) {
    const message = (await screen.findAllByText(text))[0];
    expect(message.getAttribute("role")).toBe("alert");
    expect(screen.getByLabelText(fields[i]).getAttribute("aria-describedby")).toBe(message.id);
  }
  expect(screen.getByLabelText("Distancia (km)").getAttribute("aria-invalid")).toBe("true");
  expect(screen.getByLabelText("Nombre de la sesión").hasAttribute("maxlength")).toBe(false);
  expect(screen.getByLabelText("Notas").hasAttribute("maxlength")).toBe(false);
  type("Distancia (km)", "5,123");
  expect(screen.getAllByText(messages[2])).toHaveLength(1);
  type("Distancia (km)", "5,12"); type("Fecha y hora", "10/11/2026 10:30");
  expect(screen.getByText(messages[5])).toBeTruthy();
  expect(log).not.toHaveBeenCalled();
  for (const spy of draft) expect(spy).not.toHaveBeenCalled();
  type("Fecha y hora", "11/12/2026 10:00"); type("Duración, minutos", "30"); type("Pulsaciones medias (ppm)", "150"); type("Notas", "ok"); type("Nombre de la sesión", "");
  log.mockRejectedValueOnce(new SessionError("invalid_entry", 422, { fields: [{ field: "distance_km", code: "range" }] } as never));
  fireEvent.click(screen.getByRole("button", { name: "Guardar cardio" }));
  expect((await screen.findAllByText(messages[2])).length).toBe(1);
  log.mockRejectedValueOnce(new SessionError("network_error"));
  fireEvent.click(screen.getByRole("button", { name: "Guardar cardio" }));
  expect(await screen.findByText("No se ha podido guardar")).toBeTruthy();
  expect(screen.getByText("Hubo un problema de conexión. Tus datos siguen aquí.")).toBeTruthy();
  expect(screen.getByLabelText("Distancia (km)")).toHaveProperty("value", "5,12");
  fireEvent.click(screen.getByRole("button", { name: "Reintentar" }));
  expect(await screen.findByRole("heading", { name: "Cardio guardado" })).toBeTruthy();
  expect(log).toHaveBeenCalledTimes(3);
});

// ---- T11: cardio logger with a live stopwatch ----
type Entry = { exercise_id: string; name: string; duration_s: number | null; distance_km: number | null; avg_hr: number | null; notes: string | null; target_duration_s: number | null; target_distance_km: number | null; running_since: string | null };
const entry = (over: Partial<Entry> = {}): Entry => ({ exercise_id: "run", name: "Correr", duration_s: null, distance_km: null, avg_hr: null, notes: null, target_duration_s: null, target_distance_km: null, running_since: null, ...over });
const draftOf = (over: Record<string, unknown> = {}) => ({ id: "d1", kind: "cardio" as const, version: 1, started_at: "2026-12-11T10:00:00Z", routine_id: null, routine_name: "Cardio 11 dic", free: true, server_now: "2026-12-11T10:00:00Z", exercises: [], entries: [] as Entry[], ...over }) as never;
const cardioCatalog = [{ id: "run", name: "Correr", kind: "cardio", custom: false, archived: false }, { id: "walk", name: "Caminar", kind: "cardio", custom: false, archived: false }] as never;
function clock() {
  vi.useFakeTimers({ toFake: ["Date", "setTimeout", "clearTimeout", "setInterval", "clearInterval"] });
  vi.setSystemTime(new Date("2026-12-11T10:00:00Z"));
}
const advance = (ms: number) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });
async function openLogger(first: unknown) {
  clock();
  vi.spyOn(routines, "exercises").mockResolvedValue(cardioCatalog);
  const get = vi.spyOn(sessions, "draft").mockResolvedValue(first as never);
  const view = render(createElement(CardioLogger));
  await advance(0);
  return { get, view };
}
const lockText = () => readFileSync("contracts.lock", "utf8");
const typeIn = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const card = (name: string) => within(screen.getByRole("group", { name }));

test("a_member_starts_a_free_cardio_draft", async () => {
  const body = { draft: { id: "d1", kind: "cardio", routine_id: null, routine_name: "Cardio 11 dic", free: true, started_at: "2026-12-11T10:00:00Z", version: 1, server_now: "2026-12-11T10:00:01Z", exercises: [], entries: [] } };
  const fetcher = vi.fn().mockResolvedValue(new Response(JSON.stringify(body), { status: 201 }));
  vi.stubGlobal("fetch", fetcher);
  const draft = await sessions.startCardio();
  expect(fetcher).toHaveBeenCalledTimes(1);
  const [url, options] = fetcher.mock.calls[0];
  expect(url).toBe("/api/sessions/draft");
  expect(options.method).toBe("POST");
  expect(JSON.parse(options.body)).toEqual({ kind: "cardio" });
  expect(draft).toMatchObject({ kind: "cardio", routine_id: null, free: true, routine_name: "Cardio 11 dic", version: 1, server_now: "2026-12-11T10:00:01Z", exercises: [], entries: [] });
  const sha = createHash("sha256").update(readFileSync("contracts/session-api.md")).digest("hex");
  expect(lockText()).toContain("session-api.md:\n    revision: dcfffa07b3365754cdd1ec7ed395f97c7be007fc\n    sha256: " + sha);
  expect(readFileSync("contracts/session-api.md", "utf8")).toContain("POST /sessions/draft/timer");
});

test("registrar_cardio_opens_the_logger_without_creating_a_draft", async () => {
  const start = vi.spyOn(sessions, "startCardio").mockResolvedValue(draftOf());
  const startFree = vi.spyOn(sessions, "startFree"), discard = vi.spyOn(sessions, "discard");
  const save = vi.spyOn(sessions, "saveCardio").mockResolvedValue(draftOf({ version: 2, entries: [entry()] }));
  await openLogger(null);
  expect(screen.getByRole("button", { name: "Cronómetro" }).getAttribute("aria-pressed")).toBe("true");
  expect(screen.getByRole("button", { name: "Manual" })).toBeTruthy();
  expect(screen.getByText("Elige tu primera actividad")).toBeTruthy();
  expect(start).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Elegir actividad" }));
  await advance(250);
  expect(routines.exercises).toHaveBeenCalledWith("", "cardio");
  expect(start).not.toHaveBeenCalled();
  await advance(0); fireEvent.click(screen.getByRole("button", { name: "Correr" }));
  await advance(0);
  expect(start).toHaveBeenCalledTimes(1);
  expect(start).toHaveBeenCalledWith();
  expect((screen.getByLabelText("Nombre de la sesión") as HTMLInputElement).value).toBe("Cardio 11 dic");
  expect(screen.getByText("00:00:00")).toBeTruthy();
  expect(screen.getByRole("button", { name: "Iniciar" })).toBeTruthy();
  for (const label of ["Distancia (km)", "Pulsaciones medias (ppm)", "Notas"]) expect(screen.getByLabelText(label)).toBeTruthy();
  expect((screen.getByRole("button", { name: "Terminar sesión" }) as HTMLButtonElement).disabled).toBe(true);
  await advance(600);
  expect(save).toHaveBeenCalledTimes(1);
  expect(save.mock.calls[0][0]).toBe(1);
  expect(save.mock.calls[0][1]).toMatchObject([{ exercise_id: "run" }]);
  expect(startFree).not.toHaveBeenCalled(); expect(discard).not.toHaveBeenCalled();
});

test("the_stopwatch_starts_pauses_and_resumes", async () => {
  const timer = vi.spyOn(sessions, "timer")
    .mockResolvedValueOnce(draftOf({ version: 4, entries: [entry({ running_since: "2026-12-11T10:00:00Z" })] }))
    .mockResolvedValueOnce(draftOf({ version: 5, server_now: "2026-12-11T10:01:05Z", entries: [entry({ duration_s: 65 })] }))
    .mockResolvedValueOnce(draftOf({ version: 6, server_now: "2026-12-11T10:01:10Z", entries: [entry({ duration_s: 65, running_since: "2026-12-11T10:01:10Z" })] }));
  await openLogger(draftOf({ version: 3, entries: [entry()] }));
  fireEvent.click(screen.getByRole("button", { name: "Iniciar" }));
  await advance(0);
  expect(timer).toHaveBeenLastCalledWith(3, "start", 0);
  expect(screen.getByText("En marcha")).toBeTruthy();
  await advance(65000);
  expect(screen.getByText("00:01:05")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Pausar" }));
  await advance(0);
  expect(timer).toHaveBeenLastCalledWith(4, "pause", 0);
  expect(screen.getByText("En pausa")).toBeTruthy();
  expect(screen.getByText("En pausa: 1 min 5 s guardados")).toBeTruthy();
  await advance(30000);
  expect(screen.getByText("00:01:05")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Reanudar" }));
  await advance(0);
  expect(timer).toHaveBeenLastCalledWith(5, "resume", 0);
  expect(timer).toHaveBeenCalledTimes(3);
  expect(screen.getByRole("button", { name: "Pausar" })).toBeTruthy();
  await advance(5000);
  expect(screen.getByText("00:01:10")).toBeTruthy();
  cleanup();
  const again = vi.spyOn(sessions, "timer").mockResolvedValue(draftOf({ version: 8, entries: [entry({ duration_s: 0, running_since: "2026-12-11T10:00:00Z" })] }));
  again.mockClear();
  vi.mocked(sessions.draft).mockResolvedValue(draftOf({ version: 7, entries: [entry({ duration_s: 0 })] }));
  render(createElement(CardioLogger));
  await advance(0);
  fireEvent.click(screen.getByRole("button", { name: "Reanudar" }));
  await advance(0);
  expect(again).toHaveBeenCalledWith(7, "resume", 0);
});

test("a_running_stopwatch_survives_closing_the_tab", async () => {
  const running = draftOf({ version: 3, server_now: "2026-12-11T10:05:00Z", entries: [entry({ running_since: "2026-12-11T10:00:00Z" })] });
  clock();
  vi.spyOn(sessions, "draft").mockResolvedValue(running);
  vi.spyOn(routines, "list").mockResolvedValue([]);
  const hero = render(createElement(EntrenoHero));
  await advance(0);
  expect(screen.getByRole("link", { name: "Continuar sesión" }).getAttribute("href")).toBe("/app/entreno/cardio");
  hero.unmount();
  vi.setSystemTime(new Date("2026-12-11T14:00:00Z"));
  vi.spyOn(routines, "exercises").mockResolvedValue(cardioCatalog);
  render(createElement(CardioLogger));
  await advance(0);
  expect(screen.getByText("00:05:00")).toBeTruthy();
  expect(screen.getByText("En marcha")).toBeTruthy();
  await advance(3000);
  expect(screen.getByText("00:05:03")).toBeTruthy();
});

test("the_cardio_draft_is_saved_as_the_member_types", async () => {
  const save = vi.spyOn(sessions, "saveCardio").mockImplementation(async (version, entries) => draftOf({ version: version + 1, entries: entries.map(e => entry({ ...e })) }));
  await openLogger(draftOf({ version: 2, entries: [entry({ duration_s: 600 })] }));
  expect(screen.getByText("Guardado")).toBeTruthy();
  typeIn("Distancia (km)", "5,2"); typeIn("Pulsaciones medias (ppm)", "150"); typeIn("Notas", "Rodaje suave");
  expect(screen.getByText("Guardando tus cambios…")).toBeTruthy();
  expect(save).not.toHaveBeenCalled();
  await advance(600);
  expect(save).toHaveBeenCalledTimes(1);
  expect(save.mock.calls[0][0]).toBe(2);
  expect(save.mock.calls[0][1]).toMatchObject([{ exercise_id: "run", duration_s: 600, distance_km: 5.2, avg_hr: 150, notes: "Rodaje suave" }]);
  expect(screen.getByText("Guardado")).toBeTruthy();
  cleanup();
  const saved = await save.mock.results[0].value;
  vi.mocked(sessions.draft).mockResolvedValue(saved);
  render(createElement(CardioLogger));
  await advance(0);
  expect((screen.getByLabelText("Distancia (km)") as HTMLInputElement).value).toBe("5,2");
  expect((screen.getByLabelText("Pulsaciones medias (ppm)") as HTMLInputElement).value).toBe("150");
  expect((screen.getByLabelText("Notas") as HTMLTextAreaElement).value).toBe("Rodaje suave");
});

test("a_failed_save_keeps_the_values_and_offers_a_retry", async () => {
  const save = vi.spyOn(sessions, "saveCardio").mockRejectedValueOnce(new SessionError("network_error"))
    .mockImplementation(async (version, entries) => draftOf({ version: version + 1, entries: entries.map(e => entry({ ...e })) }));
  await openLogger(draftOf({ version: 2, entries: [entry({ duration_s: 600 })] }));
  typeIn("Distancia (km)", "5,2");
  await advance(600);
  expect(screen.getByText("No se ha podido guardar")).toBeTruthy();
  expect((screen.getByLabelText("Distancia (km)") as HTMLInputElement).value).toBe("5,2");
  fireEvent.click(screen.getByRole("button", { name: "Reintentar" }));
  await advance(0);
  expect(save).toHaveBeenCalledTimes(2);
  expect(save.mock.calls[1][1]).toMatchObject([{ distance_km: 5.2 }]);
  expect(screen.getByText("Guardado")).toBeTruthy();
  expect((screen.getByLabelText("Distancia (km)") as HTMLInputElement).value).toBe("5,2");
});

test("a_version_conflict_keeps_the_input_and_offers_the_latest", async () => {
  const latest = draftOf({ version: 5, entries: [entry({ duration_s: 1800, distance_km: 3 })] });
  vi.spyOn(sessions, "saveCardio").mockRejectedValue(new SessionConflictError("version_conflict", latest));
  const { get } = await openLogger(draftOf({ version: 2, entries: [entry({ duration_s: 1800 })] }));
  typeIn("Distancia (km)", "5,2");
  await advance(600);
  expect(screen.getByText("Esta sesión cambió en otro dispositivo")).toBeTruthy();
  const unsaved = within(screen.getByRole("region", { name: "Tu entrada sin guardar" }));
  expect(unsaved.getByText(/Distancia: 5,20 km/)).toBeTruthy();
  expect(unsaved.getByText(/Solo lectura/)).toBeTruthy();
  expect((screen.getByRole("button", { name: "Terminar sesión" }) as HTMLButtonElement).disabled).toBe(true);
  expect(screen.getByRole("group", { name: "Correr" }).hasAttribute("disabled")).toBe(true);
  get.mockResolvedValue(latest);
  fireEvent.click(screen.getByRole("button", { name: "Cargar la última versión" }));
  await advance(0);
  expect(get).toHaveBeenCalledTimes(2);
  expect(screen.queryByText("Esta sesión cambió en otro dispositivo")).toBeNull();
  expect((screen.getByLabelText("Distancia (km)") as HTMLInputElement).value).toBe("3");
  expect((screen.getByRole("button", { name: "Terminar sesión" }) as HTMLButtonElement).disabled).toBe(false);
});

test("siguiente_entrada_adds_an_entry", async () => {
  const timer = vi.spyOn(sessions, "timer")
    .mockResolvedValueOnce(draftOf({ version: 4, entries: [entry({ duration_s: 30 })] }))
    .mockResolvedValueOnce(draftOf({ version: 6, entries: [entry({ duration_s: 30 }), entry({ exercise_id: "walk", name: "Caminar", running_since: "2026-12-11T10:00:30Z" })] }));
  const save = vi.spyOn(sessions, "saveCardio").mockResolvedValue(draftOf({ version: 5, entries: [entry({ duration_s: 30 }), entry({ exercise_id: "walk", name: "Caminar" })] }));
  await openLogger(draftOf({ version: 3, server_now: "2026-12-11T10:00:30Z", entries: [entry({ running_since: "2026-12-11T10:00:00Z" })] }));
  fireEvent.click(screen.getByRole("button", { name: "Siguiente entrada" }));
  await advance(250);
  expect(routines.exercises).toHaveBeenLastCalledWith("", "cardio");
  await advance(0); fireEvent.click(screen.getByRole("button", { name: "Caminar" }));
  await advance(0);
  expect(timer.mock.calls).toEqual([[3, "pause", 0], [5, "start", 1]]);
  expect(save).toHaveBeenCalledTimes(1);
  expect(save.mock.calls[0][0]).toBe(4);
  expect(save.mock.calls[0][1]).toMatchObject([{ exercise_id: "run", duration_s: 30 }, { exercise_id: "walk" }]);
  expect(card("Correr").getByText("En pausa")).toBeTruthy();
  expect(card("Correr").getByText("00:00:30")).toBeTruthy();
  expect(card("Caminar").getByText("En marcha")).toBeTruthy();
});

test("terminar_lets_the_member_adjust_the_duration_and_shows_the_summary", async () => {
  const save = vi.spyOn(sessions, "saveCardio").mockResolvedValue(draftOf({ version: 5, entries: [entry({ duration_s: 1740, distance_km: 5, avg_hr: 148 })] }));
  const finish = vi.spyOn(sessions, "finishCardio").mockResolvedValue({ session: { id: "d1", name: "Cardio 11 dic" }, summary: { kind: "cardio", duration_s: 1740, distance_km: 5, entries: 1, pace_s_per_km: 348 } });
  await openLogger(draftOf({ version: 4, entries: [entry({ duration_s: 1800, distance_km: 5, avg_hr: 148 })] }));
  fireEvent.click(screen.getByRole("button", { name: "Terminar sesión" }));
  await advance(0);
  expect(screen.getByText("Revisa antes de guardar")).toBeTruthy();
  expect((screen.getByLabelText("Horas") as HTMLInputElement).value).toBe("0");
  expect((screen.getByLabelText("Minutos") as HTMLInputElement).value).toBe("30");
  expect(screen.getByText("5,00 km")).toBeTruthy();
  expect(screen.getByText("148 ppm")).toBeTruthy();
  typeIn("Minutos", "29");
  fireEvent.click(screen.getByRole("button", { name: "Guardar sesión" }));
  await advance(0);
  expect(save.mock.calls[0][0]).toBe(4);
  expect(save.mock.calls[0][1]).toMatchObject([{ exercise_id: "run", duration_s: 1740 }]);
  expect(finish).toHaveBeenCalledWith(5);
  expect(screen.getByRole("heading", { name: "Cardio guardado" })).toBeTruthy();
  for (const text of ["29 min", "5,00 km", "5:48 min/km", "Sin récords en cardio"]) expect(screen.getByText(text)).toBeTruthy();
  expect(screen.getByRole("link", { name: "Ver en Historial" }).getAttribute("href")).toBe("/app/entreno?segmento=sesiones");
});

test("a_cardio_routine_shows_its_targets_in_the_logger", async () => {
  const save = vi.spyOn(sessions, "saveCardio").mockResolvedValue(draftOf({ version: 5 }));
  const finish = vi.spyOn(sessions, "finishCardio").mockResolvedValue({ session: { id: "d1", routine_name: "Rodaje suave" }, summary: { kind: "cardio", duration_s: 600, distance_km: null, entries: 1, pace_s_per_km: null } });
  await openLogger(draftOf({ version: 4, free: false, routine_id: "r1", routine_name: "Rodaje suave", entries: [
    entry({ duration_s: 600, target_duration_s: 1800, target_distance_km: 5 }),
    entry({ exercise_id: "walk", name: "Caminar", target_duration_s: 600 })] }));
  expect(screen.getByText("Objetivo: 30 min · 5,00 km")).toBeTruthy();
  expect(screen.getByText("Objetivo: 10 min")).toBeTruthy();
  expect(screen.getByText("Rodaje suave")).toBeTruthy();
  expect(screen.queryByLabelText("Nombre de la sesión")).toBeNull();
  const end = screen.getByRole("button", { name: "Terminar sesión" }) as HTMLButtonElement;
  expect(end.disabled).toBe(false);
  fireEvent.click(end);
  await advance(0);
  expect(screen.getByText("Sin tiempo registrado: no se guardará.")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Guardar sesión" }));
  await advance(0);
  expect(save.mock.calls[0][1]).toHaveLength(1);
  expect(save.mock.calls[0][2]).toBeUndefined();
  expect(finish).toHaveBeenCalledWith(5);
});

test("discarding_a_cardio_session_asks_for_confirmation", async () => {
  const discard = vi.spyOn(sessions, "discard").mockResolvedValue(undefined);
  await openLogger(draftOf({ version: 3, server_now: "2026-12-11T10:05:00Z", entries: [entry({ running_since: "2026-12-11T10:00:00Z" })] }));
  fireEvent.click(screen.getByRole("button", { name: "Descartar sesión" }));
  expect(screen.getByText(/Se perderá el borrador y su tiempo: 5 min/)).toBeTruthy();
  expect(discard).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Seguir registrando" }));
  expect(discard).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Descartar sesión" }));
  fireEvent.click(screen.getByRole("button", { name: "Confirmar descarte" }));
  await advance(0);
  expect(discard).toHaveBeenCalledTimes(1);
  expect(nav.push).toHaveBeenCalledWith("/app/entreno");
});

test("the_web_asks_what_to_do_with_an_existing_draft", async () => {
  const other = draftOf({ id: "d9", version: 7, entries: [entry({ duration_s: 600 })] });
  const start = vi.spyOn(sessions, "startCardio").mockRejectedValueOnce(new SessionConflictError("draft_exists", other)).mockResolvedValue(draftOf({ version: 1 }));
  const discard = vi.spyOn(sessions, "discard").mockResolvedValue(undefined);
  vi.spyOn(sessions, "saveCardio").mockResolvedValue(draftOf({ version: 2, entries: [entry()] }));
  await openLogger(null);
  const pick = async () => { fireEvent.click(screen.getByRole("button", { name: "Elegir actividad" })); await advance(250); await advance(0); fireEvent.click(screen.getByRole("button", { name: "Correr" })); await advance(0); };
  await pick();
  expect(screen.getByText("Ya tienes una sesión en curso")).toBeTruthy();
  for (const name of ["Continuar", "Descartar y empezar", "Cancelar"]) expect(screen.getByRole("button", { name })).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
  expect(discard).not.toHaveBeenCalled();
  expect(screen.queryByText("Ya tienes una sesión en curso")).toBeNull();
  start.mockRejectedValueOnce(new SessionConflictError("draft_exists", other));
  await pick();
  fireEvent.click(screen.getByRole("button", { name: "Descartar y empezar" }));
  expect(discard).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Confirmar descarte y empezar" }));
  await advance(0);
  expect(discard).toHaveBeenCalledTimes(1);
  expect(start).toHaveBeenCalledTimes(3);
  expect(screen.getByRole("button", { name: "Iniciar" })).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Manual" }));
  await advance(0);
  expect(screen.getByRole("button", { name: "Guardar cardio" })).toBeTruthy();
  expect(discard).toHaveBeenCalledTimes(1);
  expect(start).toHaveBeenCalledTimes(3);
  cleanup();
  const strength = { id: "s9", version: 3, started_at: "2026-12-11T09:00:00Z", routine_id: null, routine_name: "Entreno 11 dic", free: true, kind: "strength", exercises: [] } as never;
  await openLogger(null);
  start.mockRejectedValueOnce(new SessionConflictError("draft_exists", strength));
  await pick();
  fireEvent.click(screen.getByRole("button", { name: "Continuar" }));
  expect(nav.push).toHaveBeenCalledWith("/app/entreno/sesiones/nueva");
  expect(discard).toHaveBeenCalledTimes(1);
  fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
  start.mockRejectedValueOnce(new SessionConflictError("draft_exists", other));
  await pick();
  fireEvent.click(screen.getByRole("button", { name: "Continuar" }));
  await advance(0);
  expect(screen.getByText("En pausa: 10 min guardados")).toBeTruthy();
  expect(discard).toHaveBeenCalledTimes(1);
  expect(start).toHaveBeenCalledTimes(5);
});

test("the_cardio_screens_work_at_three_widths", async () => {
  const css = readCss("app/sessions/sessions.css");
  const rules = css.find(".cardio-", { match: "mentions" });
  // The cardio layout that stays: the hours and minutes side by side from 768 px, the figures in two columns.
  expect(css.rules(".cardio-pair", { media: "(min-width: 768px)" })).toContainEqual(expect.objectContaining({ "grid-template-columns": "repeat(2, minmax(0, 1fr))" }));
  expect(css.rules(".cardio-stats", { media: null })).toContainEqual(expect.objectContaining({ display: "grid", "grid-template-columns": "repeat(2, minmax(0, 1fr))" }));
  const values = rules.flatMap(rule => rule.declarations.map(declaration => declaration.value)).join("\n");
  expect(colorLiterals(values, "hex")).toEqual([]);
  expect(colorLiterals(values, "rgb")).toEqual([]);
  expect(css.lengths(["width", "min-width", "max-width"], { places: ["declaration"], rules }).filter(length => ["px", "rem", "em"].includes(length.unit))).toEqual([]);
  expect(rules.some(rule => rule.declarations.some(declaration => declaration.value.includes("var(--")))).toBe(true);
  expect(css.atRules).toContain("@media (min-width: 768px)");
  // Every control reaches 44 px through the shared components (--control-height is 44 px).
  const shared = readCss("app/ui/ui.css");
  for (const selector of [".ui-button", ".ui-control"]) expect(shared.rules(selector, { media: null }).some(props => props["min-height"] === "var(--control-height)"), selector).toBe(true);
  expect(readCss("app/design/scale.css").rules(":root")).toContainEqual(expect.objectContaining({ "--control-height": "44px" }));
  const SHARED = ["ui-button", "ui-icon-button", "ui-chip", "ui-segmented-option", "ui-checkbox-input", "ui-control"];
  const unshared = () => [...document.body.querySelectorAll("button, input, select, textarea, a")].filter(element => !SHARED.some(name => element.classList.contains(name))).map(element => element.outerHTML);
  const focused = vi.fn();
  clock();
  vi.spyOn(routines, "exercises").mockResolvedValue(cardioCatalog);
  vi.spyOn(sessions, "draft").mockResolvedValue(null);
  const empty = render(createElement(FocusedFlowContext.Provider, { value: focused }, createElement(CardioLogger)));
  await advance(0);
  expect(focused).not.toHaveBeenCalledWith(true);
  empty.unmount();
  vi.mocked(sessions.draft).mockResolvedValue(draftOf({ version: 2, entries: [entry({ duration_s: 60 })] }));
  render(createElement(FocusedFlowContext.Provider, { value: focused }, createElement(CardioLogger)));
  await advance(0);
  expect(focused).toHaveBeenCalledWith(true);
  expect(screen.getByRole("timer", { name: "Tiempo de Correr" })).toBeTruthy();
  expect(screen.getByLabelText("Distancia (km)")).toBeTruthy();
  expect(unshared()).toEqual([]);
  fireEvent.click(screen.getByRole("button", { name: "Manual" }));
  await advance(0);
  expect(screen.getByRole("button", { name: "Guardar cardio" })).toBeTruthy();
  expect(unshared()).toEqual([]);
});

test("ver_en_historial_opens_the_sesiones_segment", async () => {
  expect(historyRoute).toBe(segmentRoute("sesiones"));
  expect(historyRoute).toBe("/app/entreno?segmento=sesiones");
  const draft = await openForm();
  fireEvent.change(screen.getByLabelText("Actividad"), { target: { value: "run" } });
  type("Duración, horas", "0"); type("Duración, minutos", "30"); type("Distancia (km)", "5,2");
  type("Fecha y hora", "11/12/2026 10:00");
  vi.spyOn(sessions, "logCardio").mockResolvedValue(saved as never);
  fireEvent.click(screen.getByRole("button", { name: "Guardar cardio" }));
  await screen.findByRole("heading", { name: "Cardio guardado" });
  const manual = screen.getByRole("link", { name: "Ver en Historial" }).getAttribute("href");
  for (const spy of draft) spy.mockRestore();
  cleanup();
  render(createElement(CardioSaved, { result: { session: saved.session, summary: saved.summary } as never }));
  const logger = screen.getByRole("link", { name: "Ver en Historial" }).getAttribute("href");
  expect(logger).toBe(segmentRoute("sesiones"));
  cleanup();
  vi.spyOn(routines, "exercises").mockResolvedValue(catalog);
  vi.spyOn(sessions, "draft").mockResolvedValue(null as never);
  vi.spyOn(progress, "week").mockResolvedValue({ week_start: "2026-12-07", week_end: "2026-12-13", sessions: 1, volume_kg: 0 } as never);
  vi.spyOn(history, "list").mockResolvedValue({ items: [{ id: "s1", kind: "cardio", routine_name: "Cardio 11 dic", started_at: "2026-12-11T10:00:00Z", duration_s: 1800, distance_km: 5.2, entries: 1, pace_s_per_km: 346 }], next_cursor: null } as never);
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({ items: [] }))));
  const url = new URL(manual!, "http://localhost");
  render(await Entreno({ searchParams: Promise.resolve({ segmento: url.searchParams.get("segmento") ?? undefined }) }));
  expect(manual).toBe(segmentRoute("sesiones"));
  expect(screen.getByRole("link", { name: "Sesiones" }).getAttribute("aria-current")).toBe("page");
  expect(await screen.findByRole("heading", { name: "Cardio 11 dic" })).toBeTruthy();
});

test("the_save_state_tells_the_truth", async () => {
  const fail = () => new SessionError("network_error");
  const ok = async (version: number, entries: Entry[]) => draftOf({ version: version + 1, entries: entries.map(e => entry({ ...e })) });
  const save = vi.spyOn(sessions, "saveCardio").mockRejectedValueOnce(fail()).mockImplementationOnce(ok as never).mockRejectedValueOnce(fail()).mockImplementation(ok as never);
  vi.spyOn(sessions, "timer").mockResolvedValue(draftOf({ version: 9, server_now: "2026-12-11T10:00:00Z", entries: [entry({ duration_s: 600, distance_km: 5.4, running_since: "2026-12-11T10:00:00Z" })] }));
  await openLogger(draftOf({ version: 2, entries: [entry({ duration_s: 600 })] }));
  expect(screen.getByText("Guardado")).toBeTruthy();
  typeIn("Distancia (km)", "5,2");
  await advance(600);
  expect(screen.getByText("No guardado")).toBeTruthy();
  expect(screen.getByRole("button", { name: "Reintentar" })).toBeTruthy();
  expect(screen.queryByText("Guardado")).toBeNull();
  typeIn("Distancia (km)", "5,3");
  await advance(600);
  expect(screen.getByText("No guardado")).toBeTruthy();
  expect(screen.queryByText("Guardado")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Reintentar" }));
  await advance(0);
  expect(save).toHaveBeenCalledTimes(2);
  expect(screen.getByText("Guardado")).toBeTruthy();
  expect(screen.queryByText("No guardado")).toBeNull();
  // A later failure is cleared by the next successful save, whichever action triggers it.
  typeIn("Distancia (km)", "5,4");
  await advance(600);
  expect(screen.getByText("No guardado")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Reanudar" }));
  await advance(0);
  expect(screen.queryByText("No guardado")).toBeNull();
  expect((screen.getByRole("button", { name: "Terminar sesión" }) as HTMLButtonElement).disabled).toBe(false);
});

test("the_cardio_logger_keeps_clear_of_its_bar_and_notices", async () => {
  const latest = draftOf({ version: 5, entries: [entry({ duration_s: 1800 })] });
  vi.spyOn(sessions, "saveCardio").mockRejectedValue(new SessionConflictError("version_conflict", latest));
  await openLogger(draftOf({ version: 2, entries: [entry({ duration_s: 1800 })] }));
  typeIn("Distancia (km)", "5,2");
  await advance(600);
  const footer = screen.getByRole("button", { name: "Terminar sesión" }).closest("footer")!;
  const hint = screen.getByText("Carga la última versión para poder terminar.");
  expect(footer.contains(hint)).toBe(false);
  const clock = screen.getByRole("timer", { name: "Tiempo de Correr" });
  expect(clock.compareDocumentPosition(screen.getByText("Esta sesión cambió en otro dispositivo").closest("[role=alert]")!) & Node.DOCUMENT_POSITION_PRECEDING).toBeTruthy();
  expect(footer.querySelectorAll("button")).toHaveLength(2);
  expect(screen.getByRole("button", { name: "Terminar sesión" }).className).toContain("ui-button--primary");
  const discard = screen.getByRole("button", { name: "Descartar sesión" });
  expect(discard.className).not.toMatch(/primary|cardio-save/);
  fireEvent.click(discard);
  for (const name of ["Confirmar descarte", "Seguir registrando"]) expect(screen.getByRole("button", { name }).className).not.toMatch(/primary|cardio-save/);
  const css = readCss("app/sessions/sessions.css");
  expect(css.uses(".session-finish button")).toBe(false);
  // The finish bar is the shared ActionBar: Terminar is the primary Button, the bar floats above the safe area in equal columns.
  const shared = readCss("app/ui/ui.css");
  expect(footer.className).toBe("ui-action-bar");
  expect(shared.find(".ui-button--primary", { media: null, match: "exact" }).flatMap(rule => rule.declarations.flatMap(declaration => declaration.value.includes("var(--action-primary)") ? [declaration.prop] : []))).not.toEqual([]);
  expect(shared.rules(".ui-timer-time", { media: null, match: "exact" })).toContainEqual(expect.objectContaining({ "line-height": "1.2", "overflow-wrap": "anywhere" }));
  expect(shared.rules(".ui-action-bar", { media: null, match: "exact" })).toContainEqual(expect.objectContaining({ position: "sticky", bottom: "calc(var(--space-sm) + env(safe-area-inset-bottom))", "z-index": "var(--z-sticky)", "grid-auto-flow": "column", "grid-auto-columns": "minmax(0, 1fr)" }));
  expect(shared.find(".ui-action-bar", { match: "mentions" }).filter(rule => rule.media.length)).toEqual([]);
});

test("the_cardio_logger_picker_offers_to_create_an_exercise", async () => {
  vi.spyOn(routines, "createExercise").mockResolvedValue({ id: "row", name: "Remo en el río", kind: "cardio", custom: true, archived: false } as never);
  vi.spyOn(sessions, "startCardio").mockResolvedValue(draftOf({ version: 1, entries: [] }));
  await openLogger(null);
  fireEvent.click(screen.getByRole("button", { name: "Elegir actividad" }));
  await advance(0);
  fireEvent.click(screen.getByRole("button", { name: "Crear ejercicio de cardio" }));
  await advance(0);
  fireEvent.change(screen.getByLabelText("Nombre"), { target: { value: "Remo en el río" } });
  fireEvent.click(screen.getByRole("button", { name: "Crear y añadir" }));
  await advance(0);
  await advance(0);
  expect(screen.getByRole("group", { name: "Remo en el río" })).toBeTruthy();
});

// ---- nature-overhaul T10: the stopwatch reads as a running timer (CAR-048) ----
test("the_stopwatch_reads_as_a_running_timer", async () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({ unread_count: 0, items: [] }))));
  clock();
  vi.spyOn(routines, "exercises").mockResolvedValue(cardioCatalog);
  const get = vi.spyOn(sessions, "draft").mockResolvedValue(draftOf({ version: 3, server_now: "2026-12-11T10:05:00Z", entries: [entry({ running_since: "2026-12-11T10:00:00Z" }), entry({ exercise_id: "walk", name: "Caminar", duration_s: 600 })] }));
  render(createElement(Shell, null, createElement(CardioLogger)));
  await advance(0);
  // Correr runs: a carved timer frame with «En marcha» and its static dot, the time in Fraunces with tabular figures.
  const time = screen.getByRole("timer", { name: "Tiempo de Correr" });
  const running = time.closest<HTMLElement>(".ui-timer")!;
  expect(running).not.toBeNull();
  expect(running.classList.contains("ui-timer--running")).toBe(true);
  expect(within(running).getByText("En marcha").querySelector(".ui-timer-dot")).not.toBeNull();
  expect(time.textContent).toBe("00:05:00");
  // Caminar is paused: «En pausa» and no dot.
  const paused = screen.getByRole("timer", { name: "Tiempo de Caminar" }).closest<HTMLElement>(".ui-timer")!;
  expect(paused.classList.contains("ui-timer--paused")).toBe(true);
  expect(within(paused).getByText("En pausa")).toBeTruthy();
  expect(paused.querySelector(".ui-timer-dot")).toBeNull();
  const css = readCss("app/ui/ui.css");
  expect(css.rules(".ui-timer-time", { media: null, match: "exact" })).toContainEqual(expect.objectContaining({ "font-family": "var(--font-display)", "font-variant-numeric": "tabular-nums" }));
  expect(css.rules(".ui-timer", { media: null, match: "exact" })).toContainEqual(expect.objectContaining({ background: "var(--surface-card)", "box-shadow": "var(--shadow-carved)" }));
  // The stopwatch is the focused view; Manual leaves it, and back on Cronómetro it is focused again with its time.
  const shell = document.querySelector(".shell")!;
  expect(shell.classList.contains("focused")).toBe(true);
  expect(screen.queryByRole("navigation", { name: "Navegación inferior" })).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Manual" }));
  await advance(0);
  expect(screen.getByRole("button", { name: "Guardar cardio" })).toBeTruthy();
  expect(shell.classList.contains("focused")).toBe(false);
  expect(screen.getByRole("navigation", { name: "Navegación inferior" })).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Cronómetro" }));
  await advance(3000);
  expect(shell.classList.contains("focused")).toBe(true);
  expect(screen.queryByRole("navigation", { name: "Navegación inferior" })).toBeNull();
  expect(screen.getByRole("timer", { name: "Tiempo de Correr" }).textContent).toBe("00:05:03");
  expect(get).toHaveBeenCalledTimes(1);
});
