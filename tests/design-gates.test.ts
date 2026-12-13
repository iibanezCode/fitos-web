import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

const { JSDOM } = createRequire(import.meta.url)("jsdom") as {
  JSDOM: new (html: string, options: { runScripts: string }) => { window: Window & typeof globalThis };
};
import { expect, test } from "vitest";
import { colorLiterals, parseCss, readCss, readSource } from "./style-helper";

function checkConcepts(root: string, screens: string[], states = ["empty", "loading", "error", "saved"]) {
  const manifest: { id: string; screen: string; file: string; viewports: number[]; themes: string[]; states: string[]; copy: string; deviations: string[] }[] = JSON.parse(readFileSync(root + "manifest.json", "utf8"));
  expect(manifest.map((item) => item.id)).toEqual(Array.from({ length: screens.length }, (_, i) => `concept-${String(i + 1).padStart(2, "0")}`));
  expect(manifest.map((item) => item.screen)).toEqual(screens);
  const texts = new Map<string, Set<string>>();
  for (const item of manifest) {
    expect(item.viewports).toEqual([390, 1280]);
    expect(item.themes).toEqual(["light", "dark"]);
    expect(item.states).toEqual(states);
    expect(item.copy).toBe("es");
    expect(Array.isArray(item.deviations)).toBe(true);
    expect(item.deviations.every((entry) => entry.includes("DESIGN.md"))).toBe(true);
    const html = readFileSync(root + item.file, "utf8");
    expect(html).toContain('lang="es"');
    expect(html).toContain("../../../../app/design/tokens.css");
    expect(html).toContain("../../../../app/design/scale.css");
    expect(colorLiterals(html, "hex")).toEqual([]);
    const dom = new JSDOM(html, { runScripts: "dangerously" });
    const doc = dom.window.document;
    expect(doc.querySelector('[aria-label="Navegación lateral"]')).not.toBeNull();
    expect(doc.querySelector('[aria-label="Navegación inferior"]')).not.toBeNull();
    for (const state of states) {
      const panels = [...doc.querySelectorAll<HTMLElement>(`[data-state="${state}"]`)];
      expect(panels.length).toBe(item.screen === "auth" ? 3 : 1);
      const text = panels.map((panel) => panel.textContent!.replace(/\s+/g, " ").trim()).join(" | ");
      expect(text.length).toBeGreaterThan(80);
      const existing = texts.get(state) ?? new Set<string>();
      expect(existing.has(text)).toBe(false);
      existing.add(text);
      texts.set(state, existing);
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
    if (item.screen === "auth") {
      for (const view of ["entrar", "registro", "correo"]) {
        doc.querySelector<HTMLButtonElement>(`[data-select-view="${view}"]`)!.click();
        expect(visible()).toHaveLength(1);
        expect(visible()[0].dataset.view).toBe(view);
        for (const state of states) {
          doc.querySelector<HTMLButtonElement>(`[data-select-state="${state}"]`)!.click();
          expect(visible()[0].dataset.view).toBe(view);
          expect(visible()[0].dataset.state).toBe(state);
        }
      }
    }
    if (item.screen === "logger") {
      const styles = parseCss([...doc.querySelectorAll("style")].map((style) => style.textContent).join("\n"));
      expect(styles.rules(".logger .bottom", { match: "exact" })).toContainEqual({ display: "none" });
      const conflict = doc.querySelector<HTMLElement>('[data-state="error"]')!;
      expect(conflict.textContent).toContain("Tus cambios sin guardar");
      expect(conflict.querySelectorAll("ul li").length).toBeGreaterThan(0);
      expect([...conflict.querySelectorAll("button:not(:disabled)")].map((b) => b.textContent!.trim())).toEqual(["Cargar la última versión"]);
      const finish = [...conflict.querySelectorAll<HTMLButtonElement>("button")].find((button) => button.textContent!.trim() === "Terminar sesión");
      expect(finish?.disabled).toBe(true);
    }
    dom.window.close();
  }
}
test("every_concept_meets_the_design_gates", () => checkConcepts("docs/design/concepts/01/", ["auth","onboarding","hoy","entreno","editor","logger","detalle","progreso","ajustes"]));
test("the_nutrition_concepts_meet_the_design_gates", () => checkConcepts("docs/design/concepts/10a/", ["dia","anadir-alimento"]));
test("the_target_screens_have_an_accepted_concept", () => checkConcepts("docs/design/concepts/10bc/", ["objetivo", "recetas"]));
test("the_cuerpo_concept_meets_the_design_gates", () => {
  checkConcepts("docs/design/concepts/08ab/", ["cuerpo", "entreno"]);
  const html = readFileSync("docs/design/concepts/08ab/concept-01.html", "utf8");
  for (const copy of ["Registra tu primer peso", "Añadir peso", "Sin tendencia todavía", "Eliminar registro", 'role="dialog"', 'inputmode="decimal"', "Ver datos"]) expect(html).toContain(copy);
  const entreno = readFileSync("docs/design/concepts/08ab/concept-02.html", "utf8");
  for (const copy of ["Aún no hay progreso", "Récords", "Progresión por ejercicio", "Volumen semanal", "Racha más larga", "Editar objetivo", "El cambio se aplica desde el próximo lunes", "Cambio en 14 días", "Sin tendencia todavía", "Sin mediciones", "Récords batidos", "Aún no hay datos suficientes para dibujar la gráfica", "Ver datos", 'role="dialog"', 'role="img"']) expect(entreno).toContain(copy);
});
test("the_accepted_concepts_are_recorded_as_accepted", () => {
  const manifest: { id: string; deviations: string[] }[] = JSON.parse(readFileSync("docs/design/concepts/08ab/manifest.json", "utf8"));
  expect(manifest).toHaveLength(2);
  for (const item of manifest) {
    expect(item.deviations.some((entry) => entry.includes("propose 08ab, aceptado por Igor el 2026-12-10"))).toBe(true);
    expect(item.deviations.some((entry) => /pendiente/i.test(entry))).toBe(false);
  }
});
test("the_routine_lifecycle_screens_have_an_accepted_concept", () => checkConcepts("docs/design/concepts/05/", ["rutinas-ciclo-de-vida"]));
test("the_recipe_screens_have_an_accepted_concept", () => {
  checkConcepts("docs/design/concepts/10bc/", ["objetivo", "recetas"]);
  const html = readFileSync("docs/design/concepts/10bc/concept-02.html", "utf8");
  expect(html).toContain("Aún no hay recetas");
  expect(html).toContain("Crear receta");
  expect(html).toContain("Guardar receta");
  expect(html).toContain("Registrar Gachas");
});

test("the_assistant_concept_meets_the_design_gates", () => {
  const root = "docs/design/concepts/12bc/";
  checkConcepts(root, ["asistente"], ["empty", "loading", "degraded", "off", "action_card"]);
  const dom = new JSDOM(readFileSync(root + "concept-01.html", "utf8"), { runScripts: "dangerously" });
  const doc = dom.window.document;
  expect(doc.querySelector('header [aria-label="Asistente"]')).not.toBeNull();
  expect(doc.querySelector('[data-state="off"] input:disabled, [data-state="off"] textarea:disabled')).not.toBeNull();
  for (const action of ["log_meal", "create_routine"]) {
    const card = doc.querySelector(`[data-state="action_card"] [data-action="${action}"]`);
    expect(card).not.toBeNull();
    expect([...card!.querySelectorAll("button")].map((button) => button.textContent!.trim())).toEqual(expect.arrayContaining(["Revisar", "Descartar"]));
  }
  dom.window.close();
});

test("the_color_scheme_follows_the_system_preference", () => {
  const root = readSource("app/layout.tsx").elementsNamed("html")[0].attributes.className;
  expect(root.kind).toBe("template");
  expect(root.references).toContain("fraunces.variable");
  expect(root.references).toContain("figtree.variable");
  expect(root.words).not.toContain("light");
  expect(root.words).not.toContain("dark");
  const tokens = readCss("app/design/tokens.css");
  expect(tokens.find(":root:not(.light)", { media: "@media (prefers-color-scheme: dark)" })).toHaveLength(1);
  expect(tokens.find(".dark", { media: null, match: "exact" }).length).toBeGreaterThan(0);
  expect(tokens.find(".light", { media: null, match: "exact" }).length).toBeGreaterThan(0);
});

test("the_01_concepts_use_the_new_font_variables", () => {
  const root = "docs/design/concepts/01/";
  const manifest: { file: string }[] = JSON.parse(readFileSync(root + "manifest.json", "utf8"));
  expect(manifest).toHaveLength(9);
  for (const item of manifest) {
    const dom = new JSDOM(readFileSync(root + item.file, "utf8"), { runScripts: "outside-only" });
    const doc = dom.window.document;
    const links = [...doc.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]')].map((link) => link.getAttribute("href")!);
    const styles = parseCss([...doc.querySelectorAll("style")].map((style) => style.textContent).join("\n"));
    const imports = styles.atRules.filter((atRule) => atRule.startsWith("@import"));
    const declared = styles.declarations.map((declaration) => declaration.prop);
    const fontLinks = links.filter((href) => href.startsWith("https://fonts.googleapis.com/"));
    expect(fontLinks, item.file).toHaveLength(1);
    const families = new URL(fontLinks[0]).searchParams.getAll("family").map((family) => family.split(":")[0]);
    expect(families.sort(), item.file).toEqual(["Figtree", "Fraunces"]);
    for (const text of [...links, ...imports, ...styles.declarations.map((declaration) => `${declaration.prop}: ${declaration.value}`)]) {
      expect(/geist|newsreader/i.test(text), `${item.file}: ${text}`).toBe(false);
    }
    expect(styles.rules(":root")).toContainEqual({ "--font-fraunces": '"Fraunces"', "--font-figtree": '"Figtree"' });
    for (const name of ["--font-geist", "--font-newsreader", "--font-display", "--font-body"]) expect(declared, `${item.file} ${name}`).not.toContain(name);
    expect(styles.tokens(), item.file).toEqual(expect.arrayContaining(["--font-display", "--font-body"]));
    dom.window.close();
  }
  const scale = readCss("app/design/scale.css").rules(":root", { media: null, match: "exact" })[0];
  expect(scale["--font-display"]).toMatch(/^var\(--font-fraunces\)/);
  expect(scale["--font-body"]).toMatch(/^var\(--font-figtree\)/);
  checkConcepts(root, ["auth","onboarding","hoy","entreno","editor","logger","detalle","progreso","ajustes"]);
});
