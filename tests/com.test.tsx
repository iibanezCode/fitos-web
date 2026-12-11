import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { expect, test } from "vitest";

const { JSDOM } = createRequire(import.meta.url)("jsdom") as {
  JSDOM: new (html: string, options: { runScripts: string }) => { window: Window & typeof globalThis };
};

const root = "docs/design/concepts/14/";
const states = ["empty", "loading", "error", "saved"];
const screens = ["comunidad", "amigos", "notificaciones", "perfil-publico"];
const copy: Record<string, string[]> = {
  comunidad: ["Elige tu nombre de usuario", "Privacidad", "Vista previa", "Como amigo", "Como visitante", "Nadie verá nada de tu perfil", "La opción Público no está disponible todavía", "entre 3 y 30 caracteres", "letras minúsculas, números, guion bajo y guion", "Ese nombre está reservado", "una vez cada 30 días"],
  amigos: ["Amigos", "Solicitudes recibidas", "Solicitudes enviadas", "Miembros bloqueados", "Enviar solicitud", "Bloquear a @carlos", "Reportar a @carlos", "Motivo del reporte", "en los dos sentidos", "Gracias por avisarnos"],
  notificaciones: ["Social", "Marcar todas como leídas", "te ha enviado una solicitud de amistad", "ha aceptado tu solicitud de amistad", "No tienes notificaciones"],
  "perfil-publico": ["Perfil no disponible", "Racha de entrenamiento", "Completadas esta semana", "Solo se muestra lo que Ana ha decidido compartir"],
};

test("the_concept_files_are_complete", () => {
  const manifest: { id: string; screen: string; file: string; viewports: number[]; themes: string[]; states: string[]; copy: string; deviations: string[] }[] = JSON.parse(readFileSync(root + "manifest.json", "utf8"));
  expect(manifest.map((item) => item.id)).toEqual(screens.map((_, i) => `concept-${String(i + 1).padStart(2, "0")}`));
  expect(manifest.map((item) => item.screen)).toEqual(screens);
  const seen = new Map<string, Set<string>>();
  for (const item of manifest) {
    expect(item.viewports).toEqual([390, 1280]);
    expect(item.themes).toEqual(["light", "dark"]);
    expect(item.states).toEqual(states);
    expect(item.copy).toBe("es");
    expect(item.deviations.every((entry) => entry.includes("DESIGN.md"))).toBe(true);
    expect(item.deviations.some((entry) => /PENDIENTE de aceptación del product owner/.test(entry))).toBe(true);
    expect(item.deviations.some((entry) => /aceptado por/i.test(entry))).toBe(false);
    const html = readFileSync(root + item.file, "utf8");
    expect(html).toContain('lang="es"');
    expect(html).toContain("../../../../app/design/tokens.css");
    expect(html).toContain("../../../../app/design/scale.css");
    expect(html).not.toMatch(/#[0-9a-f]{3,8}\b/i);
    expect(html).not.toMatch(/(?:rgb|hsl)a?\(/i);
    for (const text of copy[item.screen]) expect(html).toContain(text);
    expect(html).not.toMatch(/ranking|clasificaci[oó]n|racha perdida|no pierdas|🔥/i);
    const dom = new JSDOM(html, { runScripts: "dangerously" });
    const doc = dom.window.document;
    const shell = item.screen !== "perfil-publico";
    expect(doc.querySelector('[aria-label="Navegación lateral"]') !== null).toBe(shell);
    expect(doc.querySelector('[aria-label="Navegación inferior"]') !== null).toBe(shell);
    if (shell) {
      expect(doc.querySelector('header [aria-label="Comunidad"]')).not.toBeNull();
      expect(doc.querySelector('header [aria-label="Asistente"]')).not.toBeNull();
      expect(doc.querySelector('header [aria-label^="Notificaciones"]')).not.toBeNull();
    } else {
      expect(doc.querySelector('meta[name="robots"][content="noindex, nofollow"]')).not.toBeNull();
    }
    for (const state of states) {
      const panels = doc.querySelectorAll<HTMLElement>(`[data-state="${state}"]`);
      expect(panels.length).toBe(1);
      const text = panels[0].textContent!.replace(/\s+/g, " ").trim();
      expect(text.length).toBeGreaterThan(80);
      const set = seen.get(state) ?? new Set<string>();
      expect(set.has(text)).toBe(false);
      set.add(text);
      seen.set(state, set);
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
    if (item.screen === "amigos") {
      expect(doc.querySelectorAll('[data-state="saved"] [role="dialog"]').length).toBe(2);
      expect(doc.querySelectorAll("[data-state] [aria-label^='Más acciones']").length).toBeGreaterThan(0);
    }
    if (item.screen === "comunidad") {
      expect(doc.querySelectorAll('[data-state="error"] input[aria-invalid="true"]').length).toBeGreaterThanOrEqual(5);
      expect(doc.querySelector('[data-state="saved"] option[disabled]')).not.toBeNull();
    }
    dom.window.close();
  }
});
