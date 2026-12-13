import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

const { JSDOM } = createRequire(import.meta.url)("jsdom") as {
  JSDOM: new (html: string, options: { runScripts: string }) => { window: Window & typeof globalThis };
};
import { expect, test } from "vitest";
import { colorLiterals, parseCss, readCss, readSource } from "./style-helper";

/** The gates over a concept folder; `states` is one list for every concept or, per screen, each concept's own. */
function checkConcepts(root: string, screens: string[], statesFor: string[] | Record<string, string[]> = ["empty", "loading", "error", "saved"]) {
  const manifest: { id: string; screen: string; file: string; viewports: number[]; themes: string[]; states: string[]; copy: string; deviations: string[] }[] = JSON.parse(readFileSync(root + "manifest.json", "utf8"));
  expect(manifest.map((item) => item.id)).toEqual(Array.from({ length: screens.length }, (_, i) => `concept-${String(i + 1).padStart(2, "0")}`));
  expect(manifest.map((item) => item.screen)).toEqual(screens);
  const texts = new Map<string, Set<string>>();
  for (const item of manifest) {
    const states = Array.isArray(statesFor) ? statesFor : statesFor[item.screen];
    expect(states, item.screen).toBeDefined();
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
  // D23: no automatic mode. The dark block that followed the system is gone; the cookie theme
  // the root layout's script sets on <html> (data-theme) selects the dark values instead.
  expect(tokens.atRules.filter((atRule) => atRule.includes("prefers-color-scheme"))).toEqual([]);
  expect(tokens.find(':root[data-theme="dark"]:not(.light)', { media: null, match: "exact" })).toHaveLength(1);
  expect(tokens.find(".dark", { media: null, match: "exact" }).length).toBeGreaterThan(0);
  expect(tokens.find(".light", { media: null, match: "exact" }).length).toBeGreaterThan(0);
});

test("the_overhaul_concepts_meet_the_design_gates", () => {
  const root = "docs/design/concepts/nature-overhaul/";
  const manifest: { id: string; screen: string; file: string; states: string[]; deviations: string[] }[] = JSON.parse(readFileSync(root + "manifest.json", "utf8"));
  // Each concept is built from a mockup the product owner accepted on 2026-12-12 and records it.
  const accepted = /^DESIGN\.md generatedConcepts registra este concepto \(propose nature-overhaul, aceptado por Igor el 2026-12-12\)\.$/;
  for (const item of manifest) {
    expect(item.deviations[0], item.id).toMatch(accepted);
    expect(item.deviations.filter((entry) => /pendiente/i.test(entry)), item.id).toEqual([]);
  }
  // Each concept against its own states: those of its mockup (errores: mockup 06; hoy: mockup 01 v2
  // with the empty, loading and error states, one measurement and the streak detail).
  const STATES: Record<string, string[]> = {
    errores: ["not-found", "app-not-found", "error", "global-error", "loading", "proxy"],
    hoy: ["demo", "empty", "loading", "error", "sin-objetivo", "sin-comidas", "sin-meta", "meta-alcanzada", "sin-mediciones", "semana-vacia", "sin-tendencia", "racha"],
    progreso: ["cuerpo", "entreno", "fijar-meta", "editar-meta", "meta-guardada", "meta-alcanzada", "sin-meta", "sin-mediciones", "anadir-peso", "loading", "error"],
    asistente: ["conversacion", "conversaciones", "empty", "loading", "error", "respondiendo", "degradado", "descartar", "saved", "off"],
  };
  expect(manifest.map((item) => item.screen)).toEqual(Object.keys(STATES));
  for (const item of manifest) expect(item.states, item.id).toEqual(STATES[item.screen]);
  checkConcepts(root, manifest.map((item) => item.screen), STATES);
  // The error, not-found, loading and proxy pages of mockup 06.
  const errores = manifest.find((item) => item.screen === "errores")!;
  expect(errores.states).toEqual(["not-found", "app-not-found", "error", "global-error", "loading", "proxy"]);
  const dom = new JSDOM(readFileSync(root + errores.file, "utf8"), { runScripts: "dangerously" });
  const doc = dom.window.document;
  const panel = (state: string) => doc.querySelector<HTMLElement>(`[data-state="${state}"]`)!;
  const text = (state: string) => panel(state).textContent!.replace(/\s+/g, " ");
  const copy: Record<string, string[]> = {
    "not-found": ["404", "No encontramos esta página", "Puede que el enlace esté mal escrito o que la página ya no exista.", "Ir a Hoy"],
    "app-not-found": ["404", "Esta página no existe", "Vuelve a Hoy o usa la navegación de abajo.", "Ir a Hoy"],
    error: ["No se ha podido cargar esta pantalla", "Comprueba tu conexión y vuelve a intentarlo. Tus datos guardados no se han perdido.", "Reintentar", "Ir a Hoy"],
    "global-error": ["Algo ha fallado", "FitOS no ha podido mostrar esta página. Recarga para volver a intentarlo.", "Recargar"],
    loading: ["Cargando…"],
    proxy: ["FitOS no responde ahora mismo", "Puede que se esté actualizando. Espera un momento y vuelve a intentarlo.", "Volver a intentarlo"],
  };
  for (const [state, lines] of Object.entries(copy)) for (const line of lines) expect(text(state), state).toContain(line);
  // The shell stays around the screen error, the in-app 404 and the loading skeleton; the others stand alone.
  for (const state of errores.states) {
    expect(panel(state).dataset.shell, state).toBe(["app-not-found", "error", "loading"].includes(state) ? "yes" : "no");
  }
  expect(panel("not-found").querySelector('svg[aria-label="FitOS"]')!.getAttribute("viewBox")).toBe("0 0 184 64");
  expect(panel("global-error").querySelector('svg[aria-label="FitOS"]')!.getAttribute("viewBox")).toBe("0 0 64 64");
  expect(panel("error").querySelector('[role="alert"]')).not.toBeNull();
  expect(panel("loading").querySelector('[role="status"]')!.textContent).toBe("Cargando…");
  expect(panel("loading").querySelectorAll('[aria-hidden="true"] .sk').length).toBeGreaterThan(0);
  dom.window.close();

  // Hoy (mockup 01 v2): the frozen copy, one h1 «Hoy» with the greeting under it, no next-session card.
  const hoy = manifest.find((item) => item.screen === "hoy")!;
  expect(hoy.deviations.some((entry) => /único h1 es «Hoy».*saludo.*subtítulo.*Igor.*2026-12-13/.test(entry))).toBe(true);
  const hoyDom = new JSDOM(readFileSync(root + hoy.file, "utf8"), { runScripts: "dangerously" });
  const hoyDoc = hoyDom.window.document;
  const hoyPanel = (state: string) => hoyDoc.querySelector<HTMLElement>(`[data-state="${state}"]`)!;
  const hoyText = (state: string) => hoyPanel(state).textContent!.replace(/\s+/g, " ");
  const meterText = (state: string, label: string) => hoyPanel(state).querySelector(`[role="meter"][aria-label="${label}"]`)?.getAttribute("aria-valuetext");
  for (const state of hoy.states) {
    const titles = [...hoyPanel(state).querySelectorAll("h1")];
    expect(titles.map((title) => title.textContent), state).toEqual(["Hoy"]);
    expect(titles[0].nextElementSibling!.textContent, state).toMatch(/^Buen(os días|as tardes|as noches), \S+$/);
    // The screen itself (the panel's review note aside) proposes no next session.
    expect(hoyPanel(state).querySelector(".hoy")!.textContent, state).not.toMatch(/siguiente sesión|próxima sesión|duración estimada/i);
  }
  const hoyCopy: Record<string, string[]> = {
    demo: ["4 sesiones esta semana", "30.589 kg", "5 semanas", "700 kcal restantes", "de 2.180 kcal", "Cambio en 14 días: −0,6 kg", "Meta 77,0 kg", "Faltan 2,3 kg", "Cintura 86,5 cm", "Sesiones de hoy", "Ver sesión"],
    empty: ["0 sesiones esta semana", "Aún no has registrado comidas hoy", "Añadir comida", "Fijar un objetivo", "Sin mediciones", "Sesiones de hoy", "Empieza a entrenar", "Crear tu primera rutina"],
    loading: ["Cargando…", "Cargando resumen…"],
    error: ["Reintentar", "No disponible", "4 sesiones esta semana"],
    "sin-objetivo": ["1.480 kcal hoy", "Proteína 96 g · Carbohidratos 148 g · Grasas 34 g", "Fijar un objetivo"],
    "sin-comidas": ["Aún no has registrado comidas hoy", "Añadir comida"],
    "meta-alcanzada": ["Meta 77,0 kg", "Meta alcanzada"],
    "sin-mediciones": ["Sin mediciones"],
    "sin-tendencia": ["Sin tendencia todavía"],
    racha: ["Racha actual", "Mejor racha", "no hay semana de gracia"],
  };
  for (const [state, lines] of Object.entries(hoyCopy)) for (const line of lines) expect(hoyText(state), state).toContain(line);
  expect(meterText("demo", "Sesiones esta semana")).toBe("4 de 3 sesiones");
  expect(meterText("semana-vacia", "Sesiones esta semana")).toBe("0 de 3 sesiones");
  expect(meterText("demo", "Energía")).toBe("1.480 de 2.180 kcal");
  expect(meterText("sin-comidas", "Energía")).toBe("0 de 2.180 kcal");
  expect(["Proteína", "Carbohidratos", "Grasas"].map((label) => meterText("demo", label))).toEqual(["96 / 140 g", "148 / 240 g", "34 / 70 g"]);
  expect(meterText("demo", "Meta 77,0 kg")).toBe("Faltan 2,3 kg");
  expect(meterText("meta-alcanzada", "Meta 77,0 kg")).toBe("Meta alcanzada");
  expect(hoyPanel("sin-objetivo").querySelector('section[aria-label="Nutrición"] [role="meter"]')).toBeNull();
  expect(hoyPanel("sin-meta").querySelector(".sparkline .goal")).toBeNull();
  expect(hoyPanel("sin-tendencia").querySelector(".sparkline")).toBeNull();
  expect(hoyPanel("demo").querySelector("svg.sparkline")!.getAttribute("aria-hidden")).toBe("true");
  expect(hoyPanel("error").querySelectorAll('[role="alert"]')).toHaveLength(2);
  expect(hoyPanel("loading").querySelector('[role="status"]')!.textContent).toBe("Cargando resumen…");
  const sheet = hoyPanel("racha").querySelector('[role="dialog"]')!;
  expect(hoyDoc.getElementById(sheet.getAttribute("aria-labelledby")!)!.textContent).toBe("Racha semanal");
  hoyDom.window.close();

  // Progreso (mockup 04 v2): Cuerpo with the weight goal, Entreno, the goal sheet, the measurement sheet.
  const progreso = manifest.find((item) => item.screen === "progreso")!;
  for (const pattern of [/«Buttons».*«Quitar meta».*sin ConfirmDialog.*Igor.*2026-12-13/, /«Entreno», sin botones ni «Días activos».*anillo/, /tramo real.*Igor del 2026-12-13/, /«Racha más larga»/, /«Editar el registro del …»/]) {
    expect(progreso.deviations.some((entry) => pattern.test(entry)), String(pattern)).toBe(true);
  }
  const pDom = new JSDOM(readFileSync(root + progreso.file, "utf8"), { runScripts: "dangerously" });
  const pDoc = pDom.window.document;
  const pPanel = (state: string) => pDoc.querySelector<HTMLElement>(`[data-state="${state}"]`)!;
  const pText = (state: string) => pPanel(state).textContent!.replace(/\s+/g, " ");
  for (const state of progreso.states) {
    expect([...pPanel(state).querySelectorAll("h1")].map((title) => title.textContent), state).toEqual(["Progreso"]);
    expect(pPanel(state).querySelectorAll('nav[aria-label="Secciones de Progreso"]'), state).toHaveLength(1);
    expect(pPanel(state).querySelector('nav[aria-label="Secciones de Progreso"] [aria-current="page"]')!.textContent, state).toBe(state === "entreno" ? "Entreno" : "Cuerpo");
  }
  const pCopy: Record<string, string[]> = {
    cuerpo: ["Peso", "Último peso", "Meta 77,0 kg", "Faltan 2,3 kg", "Partida 81,9 kg · 14 sept", "Tendencia", "Ver datos", "Cintura", "Historial", "Añadir peso", "Editar meta", "Meta 77,0 kg: faltan 2,3 kg."],
    entreno: ["Entreno", "Volumen semanal", "Esta semana frente a la anterior · fuerza", "Cardio", "Récords", "Progresión por ejercicio", "Racha más larga", "7 semanas", "+15 kg en 11 semanas", "Ver datos"],
    "fijar-meta": ["Meta de peso", "Último peso: 79,3 kg. Se guarda como partida para medir lo que falta.", "Guardar meta", "Cancelar", "Sin meta de peso"],
    "editar-meta": ["Meta de peso", "Partida: 81,9 kg (14 sept). Se mantiene al cambiar la meta; al quitarla y fijar otra, la partida es tu último peso.", "Guardar meta", "Quitar meta", "Cancelar"],
    "meta-guardada": ["Meta 75,0 kg", "Faltan 4,3 kg", "Partida 81,9 kg · 14 sept", "Editar meta"],
    "meta-alcanzada": ["Meta 77,0 kg", "Meta alcanzada", "Meta 77,0 kg alcanzada."],
    "sin-meta": ["Sin meta de peso", "Fijar meta"],
    "sin-mediciones": ["Registra tu primer peso", "Añadir peso"],
    "anadir-peso": ["Añadir peso", "Peso (kg)", "Cintura (cm), opcional", "Fecha", "Nota, opcional", "Guardar"],
    loading: ["Cargando tu progreso corporal…"],
    error: ["Reintentar"],
  };
  for (const [state, lines] of Object.entries(pCopy)) for (const line of lines) expect(pText(state), state).toContain(line);
  expect(pText("sin-mediciones")).not.toContain("Fijar meta");
  expect(pText("fijar-meta")).not.toContain("Quitar meta");
  expect(pText("meta-alcanzada")).not.toContain("Faltan");
  // The dashed goal line inside the plot, labelled; every chart an image in a carved well with a summary and «Ver datos».
  const weight = pPanel("cuerpo").querySelector<SVGSVGElement>('svg[aria-label="Gráfica de peso en kg"]')!;
  const height = Number(weight.getAttribute("viewBox")!.split(" ")[3]);
  const goalY = Number(weight.querySelector("line.goal")!.getAttribute("y1"));
  expect(goalY > 0 && goalY < height).toBe(true);
  expect(weight.closest(".well")!.querySelector(".goal-label")!.textContent).toBe("Meta 77,0 kg");
  for (const state of ["cuerpo", "entreno"]) {
    const charts = [...pPanel(state).querySelectorAll('svg[role="img"]')].filter((svg) => svg.closest(".well"));
    expect(charts.length, state).toBe(state === "cuerpo" ? 2 : 3);
    for (const chart of charts) {
      expect(pDoc.getElementById(chart.getAttribute("aria-describedby")!)!.textContent!.length, chart.getAttribute("aria-label")!).toBeGreaterThan(20);
      expect(chart.closest("section")!.querySelector("details summary")!.textContent).toBe("Ver datos");
      expect(chart.querySelector("text")).toBeNull();
    }
  }
  expect(pText("cuerpo")).toMatch(/79,3 kg\s*12 dic/);
  for (const state of ["fijar-meta", "editar-meta", "anadir-peso"]) {
    const dialog = pPanel(state).querySelector('[role="dialog"]')!;
    expect(dialog.querySelector('input[inputmode="decimal"]'), state).not.toBeNull();
  }
  expect(pPanel("entreno").querySelector('[role="meter"][aria-label="Sesiones esta semana"]')!.getAttribute("aria-valuetext")).toBe("4 de 3 sesiones");
  pDom.window.close();

  // Asistente (mockup 05): the chat, its list, empty, pending and degraded replies, plus the app's other states.
  const asistente = manifest.find((item) => item.screen === "asistente")!;
  for (const pattern of [/«Eliminar».*descripción accesible.*Igor.*2026-12-13/, /«Nueva conversación» es un solo botón redondo/, /valor y su unidad como un solo texto/, /no hay separadores de día/, /la pregunta sigue en el compositor.*Igor.*2026-12-13/, /lista de conversaciones es su propia vista.*Igor.*2026-12-13/]) {
    expect(asistente.deviations.some((entry) => pattern.test(entry)), String(pattern)).toBe(true);
  }
  const aDom = new JSDOM(readFileSync(root + asistente.file, "utf8"), { runScripts: "dangerously" });
  const aDoc = aDom.window.document;
  const aPanel = (state: string) => aDoc.querySelector<HTMLElement>(`[data-state="${state}"]`)!;
  const aText = (state: string) => aPanel(state).textContent!.replace(/\s+/g, " ");
  const labelOf = (field: Element) => aDoc.querySelector(`label[for="${field.id}"]`)?.textContent;
  for (const state of asistente.states) {
    expect([...aPanel(state).querySelectorAll("h1")].map((title) => title.textContent), state).toEqual(["Asistente"]);
    if (["loading", "error"].includes(state)) continue;
    // Every chat panel ends in the composer: «Tu mensaje» with its counter and the round «Enviar».
    const field = aPanel(state).querySelector("textarea")!;
    expect(labelOf(field), state).toBe("Tu mensaje");
    expect(field.getAttribute("rows"), state).toBe("1");
    expect(aDoc.getElementById(field.getAttribute("aria-describedby")!)!.textContent, state).toMatch(/^\d+\/2000$/);
    expect(aPanel(state).querySelector('.composer button[aria-label="Enviar"]'), state).not.toBeNull();
  }
  const aCopy: Record<string, string[]> = {
    conversacion: ["Calculado por el servidor", "30.589 kg", "del 07/12/2026 al 12/12/2026", "Entreno", "Propuesta", "Registrar comida", "Sin identificar: aceite de oliva", "Revisar", "Descartar", "0/2000"],
    conversaciones: ["Conversaciones", "Mi semana de entreno"],
    empty: ["¿En qué puedo ayudarte?", "Pregunta por tus entrenos o tu nutrición."],
    loading: ["Cargando Asistente…"],
    error: ["No se ha podido completar la operación. Inténtalo de nuevo.", "Reintentar"],
    respondiendo: ["Estoy preparando una respuesta…", "7/2000"],
    degradado: ["El asistente no está disponible ahora mismo.", "Reintentar"],
    descartar: ["¿Descartar esta propuesta?", "Cancelar"],
    saved: ["Guardada", "Descartada"],
    off: ["Asistente desactivado", "El asistente está desactivado en este entorno. Cuando esté activado podrás iniciar una conversación desde aquí."],
  };
  for (const [state, lines] of Object.entries(aCopy)) for (const line of lines) expect(aText(state), state).toContain(line);
  // The proposal floats with one primary action; the log is a focusable live region.
  const proposal = aPanel("conversacion").querySelector('section[aria-label="Acción propuesta"]')!;
  expect([...proposal.querySelectorAll("a, button")].map((control) => control.textContent!.trim())).toEqual(["Revisar", "Descartar"]);
  expect(proposal.querySelectorAll(".primary")).toHaveLength(1);
  const log = aPanel("conversacion").querySelector('[role="log"]')!;
  expect([log.getAttribute("aria-live"), log.getAttribute("tabindex")]).toEqual(["polite", "0"]);
  // The mobile list: «Volver», one raised selected row, and every delete button named «Eliminar» with the title as description.
  const list = aPanel("conversaciones").querySelector('aside[aria-label="Conversaciones"]')!;
  expect(list.closest("[data-view]")!.getAttribute("data-view")).toBe("list");
  expect(list.querySelector('button[aria-label="Volver"]')).not.toBeNull();
  expect(list.querySelectorAll(".sel [aria-current]")).toHaveLength(1);
  const removes = [...list.querySelectorAll('button[aria-label="Eliminar"]')];
  expect(removes).toHaveLength(5);
  for (const remove of removes) expect(aDoc.getElementById(remove.getAttribute("aria-describedby")!)!.textContent!.length).toBeGreaterThan(0);
  // States: the dots with their hidden text inside the log, the degraded alert, the dialog, resolved cards, the off composer.
  const pending = aPanel("respondiendo").querySelector('[role="log"] [role="status"]')!;
  expect(pending.textContent).toBe("Estoy preparando una respuesta…");
  expect(pending.querySelectorAll('[aria-hidden="true"] > span')).toHaveLength(3);
  expect(aPanel("degradado").querySelector('[role="alert"]')!.textContent).toContain("Reintentar");
  expect(aPanel("error").querySelector('[role="alert"]')).not.toBeNull();
  expect(aPanel("loading").querySelector('[role="status"]')!.textContent).toBe("Cargando Asistente…");
  const dialog = aPanel("descartar").querySelector('[role="dialog"]')!;
  expect(aDoc.getElementById(dialog.getAttribute("aria-labelledby")!)!.textContent).toBe("¿Descartar esta propuesta?");
  expect([...dialog.querySelectorAll("button")].map((button) => button.textContent)).toEqual(["Cancelar", "Descartar"]);
  const resolved = [...aPanel("saved").querySelectorAll('section[aria-label="Acción propuesta"]')];
  expect(resolved.map((card) => card.querySelector('[role="status"]')!.textContent)).toEqual(["Guardada", "Descartada"]);
  expect(resolved.flatMap((card) => [...card.querySelectorAll("a, button")])).toEqual([]);
  expect(aPanel("off").querySelector("textarea:disabled")).not.toBeNull();
  expect(aPanel("off").querySelector('button[aria-label="Enviar"]:disabled')).not.toBeNull();
  expect(aPanel("empty").querySelector('[role="log"] article')).toBeNull();
  aDom.window.close();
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
