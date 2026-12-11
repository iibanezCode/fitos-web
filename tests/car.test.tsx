import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { expect, test } from "vitest";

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
