import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { createHash } from "node:crypto";
import { afterEach, expect, test, vi } from "vitest";
import { createElement } from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { routines } from "../app/routines/api";
import { sessions, SessionError } from "../app/sessions/api";
import { CardioManualForm } from "../app/sessions/CardioManualForm";
import { formatPace } from "../app/sessions/cardio-form";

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
    expect(html).not.toMatch(/#[0-9a-f]{3,8}\b/i);
    expect(html).not.toMatch(/\brgba?\(|\bhsla?\(/i);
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

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }), usePathname: () => "/app/entreno/cardio", useSearchParams: () => new URLSearchParams() }));
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); vi.unstubAllGlobals(); cleanup(); });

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
