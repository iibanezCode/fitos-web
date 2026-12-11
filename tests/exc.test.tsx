import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { expect, test } from "vitest";

const { JSDOM } = createRequire(import.meta.url)("jsdom") as {
  JSDOM: new (html: string, options: { runScripts: string }) => { window: Window & typeof globalThis };
};

test("the_exercise_concepts_meet_the_design_gates", () => {
  const root = "docs/design/concepts/04-03/";
  const manifest: { id: string; screen: string; file: string; viewports: number[]; themes: string[]; states: string[]; copy: string; deviations: string[] }[] = JSON.parse(readFileSync(root + "manifest.json", "utf8"));
  const states = ["empty", "loading", "error", "saved"];
  const surfaces: Record<string, string[]> = {
    "crear-ejercicio": ['role="dialog"', "Crear ejercicio", "Crear y añadir", "Ya tienes «Press banca» en tu biblioteca", "Usar este ejercicio", "Reintentar", "Escribe un nombre.", "hasta 80 caracteres", "Detalle", 'target="_blank"', "Ejercicio creado y añadido a tu rutina"],
    biblioteca: ["Biblioteca de ejercicios", "Todos", "Míos", "Archivados", "Aún no tienes ejercicios propios", "Sin resultados", "Restaurar", "Propio", "Catálogo", "Sin registro"],
    "ficha-ejercicio": ["Rutinas que lo usan", "Series completadas", "Última sesión", "Mejor serie", "Sin registro", "Si cambias el nombre, se verá el nuevo", "se archiva", "Eliminar para siempre", "Restaurar", "no se puede editar hasta restaurarlo", "Ejercicio no encontrado"],
  };
  expect(manifest.map((item) => item.id)).toEqual(["concept-01", "concept-02", "concept-03"]);
  expect(manifest.map((item) => item.screen)).toEqual(["crear-ejercicio", "biblioteca", "ficha-ejercicio"]);
  const texts = new Map<string, Set<string>>();
  for (const item of manifest) {
    expect(item.viewports).toEqual([390, 1280]);
    expect(item.themes).toEqual(["light", "dark"]);
    expect(item.states).toEqual(states);
    expect(item.copy).toBe("es");
    expect(item.deviations.every((entry) => entry.includes("DESIGN.md"))).toBe(true);
    expect(item.deviations.some((entry) => entry.includes("PENDIENTE de aceptación del product owner"))).toBe(true);
    expect(item.deviations.some((entry) => /(^|\W)aceptado por/i.test(entry))).toBe(false);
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
      const seen = texts.get(state) ?? new Set<string>();
      expect(seen.has(text)).toBe(false);
      seen.add(text);
      texts.set(state, seen);
    }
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
