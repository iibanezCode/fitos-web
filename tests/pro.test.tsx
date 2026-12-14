import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { expect, test } from "vitest";
import { colorLiterals } from "./style-helper";

const { JSDOM } = createRequire(import.meta.url)("jsdom") as {
  JSDOM: new (html: string, options: { runScripts: string }) => { window: Window & typeof globalThis };
};

const root = "docs/design/concepts/13a/";
const states = ["empty", "loading", "error", "saved"];
const screens = ["clientes", "ficha-cliente", "consentimiento", "invitaciones"];
const professional = new Set(["clientes", "ficha-cliente", "invitaciones"]);
const copy: Record<string, string[]> = {
  clientes: ["Aún no tienes clientes", "a través de las invitaciones", "Activos", "Finalizados", "Buscar por nombre", "20 clientes", "Límite de clientes alcanzado", "Abrir ficha"],
  "ficha-cliente": ["Resumen", "Nutrición", "Progreso", "Acceso no concedido", "Acceso retirado", "Volver a Clientes", "Ficha de solo lectura", "no se conserva ninguna copia"],
  consentimiento: ["Invitar a un profesional", "Enviar invitación", "Entreno", "Pendiente", "Aceptada", "Caducada", "Retirada", "Cambiar ámbitos", "Retirar acceso", "no conservará ninguna copia", "Registro de accesos", "Elige al menos un ámbito", "Caduca el"],
  invitaciones: ["No tienes invitaciones", "Aceptar", "Rechazar", "Caduca el", "Has alcanzado el límite de clientes", "La invitación ya no está disponible", "Esta invitación es para otro correo", "Vincular y aceptar"],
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
    expect(item.deviations.some((entry) => entry.includes("propose 13a, aceptado por Igor el 2026-12-14"))).toBe(true);
    expect(item.deviations.some((entry) => /pendiente/i.test(entry))).toBe(false);
    const html = readFileSync(root + item.file, "utf8");
    expect(html).toContain('lang="es"');
    expect(html).toContain("../../../../app/design/tokens.css");
    expect(html).toContain("../../../../app/design/scale.css");
    expect(colorLiterals(html, "hex")).toEqual([]);
    expect(colorLiterals(html, "rgb", "hsl")).toEqual([]);
    for (const text of copy[item.screen]) expect(html, `${item.screen}: ${text}`).toContain(text);
    expect(html).not.toMatch(/ranking|clasificaci[oó]n|puntuaci[oó]n|riesgo|🔥/i);
    const dom = new JSDOM(html, { runScripts: "dangerously" });
    const doc = dom.window.document;
    if (professional.has(item.screen)) {
      const nav = [...doc.querySelectorAll('[aria-label="Navegación profesional lateral"] a')].map((a) => a.textContent);
      expect(nav).toEqual(["Clientes", "Invitaciones", "Perfil"]);
      expect(doc.querySelector('[aria-label="Navegación profesional inferior"]')).not.toBeNull();
      expect(doc.querySelector('[aria-label="Navegación lateral"], [aria-label="Navegación inferior"]')).toBeNull();
      for (const member of ["Hoy", "Asistente", "Comunidad"]) expect([...doc.querySelectorAll("a")].some((a) => a.textContent === member)).toBe(false);
    } else {
      expect(doc.querySelector('[aria-label="Navegación lateral"]')).not.toBeNull();
      expect(doc.querySelector('[aria-label="Navegación inferior"]')).not.toBeNull();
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
    if (item.screen === "ficha-cliente") {
      const tabs = [...doc.querySelectorAll('[aria-label="Secciones de la ficha"] a')].map((a) => a.textContent);
      expect(tabs).toEqual(["Resumen", "Nutrición", "Progreso"]);
      expect(doc.querySelectorAll("input, textarea, select, form")).toHaveLength(0);
    }
    if (item.screen === "consentimiento") {
      expect(doc.querySelectorAll('[data-state="empty"] fieldset input[type="checkbox"]')).toHaveLength(3);
      expect(doc.querySelectorAll('[data-state="empty"] fieldset input:checked')).toHaveLength(0);
      expect(doc.querySelector('[data-state="saved"] [role="dialog"]')).not.toBeNull();
      expect(doc.querySelectorAll('[data-state="error"] input[aria-invalid="true"]').length).toBeGreaterThanOrEqual(1);
    }
    if (item.screen === "invitaciones") expect(doc.querySelector('[data-state="saved"] [role="dialog"]')).not.toBeNull();
    dom.window.close();
  }
});
