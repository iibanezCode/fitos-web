import { readFileSync } from "node:fs";
import { colorLiterals, readCss } from "./style-helper";
import { createRequire } from "node:module";
import React from "react";
import { afterEach, expect, test, vi } from "vitest";
import { act, fireEvent, render, screen, waitFor, within, cleanup } from "@testing-library/react";
import { routines, RoutineError } from "../app/routines/api";
import { ExerciseSheet } from "../app/routines/ExerciseSheet";
import { ExercisePicker } from "../app/routines/ExercisePicker";
import { RoutineEditor } from "../app/routines/RoutineEditor";
import { RoutineList } from "../app/routines/RoutineList";
import { ExerciseLibrary } from "../app/exercises/ExerciseLibrary";
import { ExerciseDetail } from "../app/exercises/ExerciseDetail";
import type { Exercise, ExerciseDetailData, LibraryExercise } from "../app/routines/types";
import { sessions } from "../app/sessions/api";
import { SessionLogger } from "../app/sessions/SessionLogger";
import type { Draft } from "../app/sessions/types";

const nav = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock("next/navigation", () => ({ usePathname: () => "/app/entreno/rutinas/r/editar", useSearchParams: () => new URLSearchParams(), useRouter: () => ({ push: nav.push }) }));
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); cleanup(); });

const { JSDOM } = createRequire(import.meta.url)("jsdom") as {
  JSDOM: new (html: string, options: { runScripts: string }) => { window: Window & typeof globalThis };
};

type Concept = { id: string; screen: string; file: string; viewports: number[]; themes: string[]; states: string[]; copy: string; deviations: string[] };
function checkConcepts(ids: string[], surfaces: Record<string, string[]>) {
  const root = "docs/design/concepts/04-03/";
  const manifest: Concept[] = (JSON.parse(readFileSync(root + "manifest.json", "utf8")) as Concept[]).filter((item) => ids.includes(item.id));
  const states = ["empty", "loading", "error", "saved"];
  expect(manifest.map((item) => item.id)).toEqual(ids);
  expect(manifest.map((item) => item.screen)).toEqual(Object.keys(surfaces));
  const texts = new Map<string, Set<string>>();
  for (const item of manifest) {
    expect(item.viewports).toEqual([390, 1280]);
    expect(item.themes).toEqual(["light", "dark"]);
    expect(item.states).toEqual(states);
    expect(item.copy).toBe("es");
    expect(item.deviations.every((entry) => entry.includes("DESIGN.md"))).toBe(true);
    expect(item.deviations.some((entry) => /aceptado por Igor el 2026-12-11/.test(entry))).toBe(true);
    expect(item.deviations.some((entry) => entry.includes("PENDIENTE"))).toBe(false);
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
}

test("the_exercise_concepts_meet_the_design_gates", () => {
  const surfaces: Record<string, string[]> = {
    "crear-ejercicio": ['role="dialog"', "Crear ejercicio", "Crear y añadir", "Ya tienes «Press banca» en tu biblioteca", "Usar este ejercicio", "Reintentar", "Escribe un nombre.", "hasta 80 caracteres", "Detalle", 'target="_blank"', "Ejercicio creado y añadido a tu rutina"],
    biblioteca: ["Biblioteca de ejercicios", "Todos", "Míos", "Archivados", "Aún no tienes ejercicios propios", "Sin resultados", "Restaurar", "Propio", "Catálogo", "Sin registro"],
    "ficha-ejercicio": ["Rutinas que lo usan", "Series completadas", "Última sesión", "Mejor serie", "Sin registro", "Si cambias el nombre, se verá el nuevo", "se archiva", "Eliminar para siempre", "Restaurar", "no se puede editar hasta restaurarlo", "Ejercicio no encontrado"],
  };
  checkConcepts(["concept-01", "concept-02", "concept-03"], surfaces);
});

test("the_free_session_concepts_meet_the_design_gates", () => {
  checkConcepts(["concept-04", "concept-05", "concept-06"], {
    "entreno-libre": ["Entreno libre", "Crear rutina", "Empezar", "Sesión en curso", "Continuar sesión", "Reintentar", "Ya tienes una sesión en curso", "Descartar y empezar", "Cancelar", "Confirmar descarte y empezar", "Empezando", "Sin registro", 'role="dialog"'],
    "logger-vacio": ["Entreno 11 dic", "Añade tu primer ejercicio", "Añadir ejercicio", "Terminar sesión", "Descartar sesión", "Se perderá el borrador", "Volver a guardar", "Esta sesión cambió en otro dispositivo", "de 1 a 80 caracteres", "Completa al menos una serie", "Repetido", "Pierna en casa", 'role="dialog"'],
    "resumen-libre": ["Guardar como rutina", "Rutina guardada", "Ver rutina", "Reintentar", "No se ha podido guardar la rutina", "de 1 a 255 caracteres", "Guardando", "Sin registro", "Volumen", "Récords batidos", "no ofrecen esta acción"],
  });
});

const remo = { id: "c1", slug: null, name: "Remo Pendlay", kind: "strength", custom: true, archived: false, muscle_group: "back", equipment: "barbell", last_performed_at: null };
const duplicate = () => new RoutineError("duplicate_name", 409, { code: "duplicate_name", existing: { id: "e1", name: "Press banca", custom: false, archived: false } });
async function openSheet(onSelect: (e: { id: string; name: string }) => void, search = "Remo Pendlay") {
  vi.spyOn(routines, "exercises").mockResolvedValue([]);
  render(<ExercisePicker onClose={() => {}} onSelect={onSelect} />);
  fireEvent.change(screen.getByLabelText("Buscar ejercicio"), { target: { value: search } });
  fireEvent.click(await screen.findByRole("button", { name: `Crear «${search}»` }));
  return screen.findByRole("dialog", { name: "Crear ejercicio" });
}

test("the_exercise_client_posts_and_keeps_error_details", async () => {
  const fetcher = vi.fn().mockResolvedValueOnce(new Response(JSON.stringify(remo), { status: 201 })).mockResolvedValueOnce(new Response(JSON.stringify({ error: { code: "duplicate_name", existing: { id: "e1", name: "Press banca", custom: false, archived: false } } }), { status: 409 }));
  vi.stubGlobal("fetch", fetcher);
  expect((await routines.createExercise({ name: "Remo Pendlay", muscle_group: "back" })).id).toBe("c1");
  expect(fetcher.mock.calls[0][0]).toBe("/api/exercises");
  expect(fetcher.mock.calls[0][1].method).toBe("POST");
  expect(JSON.parse(fetcher.mock.calls[0][1].body)).toEqual({ kind: "strength", name: "Remo Pendlay", muscle_group: "back" });
  await expect(routines.createExercise({ name: "Press banca" })).rejects.toMatchObject({ code: "duplicate_name", status: 409, details: { existing: { id: "e1" } } });
});

test("a_member_creates_a_custom_exercise", async () => {
  const fetcher = vi.fn().mockResolvedValue(new Response(JSON.stringify(remo), { status: 201 }));
  vi.stubGlobal("fetch", fetcher);
  const created = vi.fn();
  render(<ExerciseSheet initialName="" onCreated={created} onUseExisting={() => {}} onClose={() => {}} />);
  fireEvent.change(screen.getByLabelText("Nombre"), { target: { value: "Remo Pendlay" } });
  fireEvent.change(screen.getByLabelText("Grupo muscular (opcional)"), { target: { value: "back" } });
  fireEvent.change(screen.getByLabelText("Equipamiento (opcional)"), { target: { value: "barbell" } });
  fireEvent.click(screen.getByRole("button", { name: "Crear y añadir" }));
  await waitFor(() => expect(created).toHaveBeenCalledTimes(1));
  expect(fetcher).toHaveBeenCalledTimes(1);
  expect(JSON.parse(fetcher.mock.calls[0][1].body)).toEqual({ kind: "strength", name: "Remo Pendlay", muscle_group: "back", equipment: "barbell" });
  expect(created.mock.calls[0][0]).toMatchObject({ id: "c1", custom: true, slug: null });
});

test("the_picker_offers_the_catalog_and_the_own_exercises", async () => {
  const fetcher = vi.fn().mockResolvedValue(new Response(JSON.stringify([{ id: "k1", slug: "barbell-row", name: "Remo con barra", custom: false }, { id: "c1", slug: null, name: "Remo Pendlay", custom: true }])));
  vi.stubGlobal("fetch", fetcher);
  render(<ExercisePicker onClose={() => {}} onSelect={() => {}} />);
  fireEvent.change(screen.getByLabelText("Buscar ejercicio"), { target: { value: "remo" } });
  await screen.findByRole("button", { name: "Remo Pendlay" });
  expect(fetcher.mock.calls.at(-1)![0]).toBe("/api/exercises?q=remo");
  const rows = screen.getAllByRole("listitem");
  expect(rows.map((row) => row.textContent)).toEqual(["Remo con barraCatálogo", "Remo PendlayPropio"]);
  expect(screen.queryByText(/Espalda|Barra$/)).toBeNull();
  expect(screen.getByRole("button", { name: "Crear «remo»" })).toBeTruthy();
});

test("the_sheet_explains_duplicates_and_failures", async () => {
  vi.spyOn(routines, "exerciseDetail").mockResolvedValue({ id: "e1", name: "Press banca", kind: "strength", used: false, routines: 0, summary: { sessions: 0, sets: 0, last: null, best: null } });
  const create = vi.spyOn(routines, "createExercise").mockRejectedValueOnce(duplicate()).mockRejectedValueOnce(new RoutineError("network_error")).mockResolvedValueOnce({ id: "n1", slug: null, name: "Press nuevo", custom: true });
  const select = vi.fn();
  const sheet = await openSheet(select, "Press");
  fireEvent.change(within(sheet).getByLabelText("Nombre"), { target: { value: "  " } });
  fireEvent.click(within(sheet).getByRole("button", { name: "Crear y añadir" }));
  expect(within(sheet).getByText("Escribe un nombre")).toBeTruthy();
  expect(create).not.toHaveBeenCalled();
  fireEvent.keyDown(sheet, { key: "Escape" });
  expect(screen.queryByRole("dialog", { name: "Crear ejercicio" })).toBeNull();
  expect(screen.getByLabelText("Buscar ejercicio")).toBeTruthy();
  expect(select).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Crear «Press»" }));
  const again = await screen.findByRole("dialog", { name: "Crear ejercicio" });
  fireEvent.change(within(again).getByLabelText("Nombre"), { target: { value: "Press banca" } });
  fireEvent.click(within(again).getByRole("button", { name: "Crear y añadir" }));
  await within(again).findByText("Ya existe Press banca");
  fireEvent.click(within(again).getByRole("button", { name: "Usar este ejercicio" }));
  expect(select).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ id: "e1", name: "Press banca" }));
  cleanup();
  select.mockClear();
  const failing = await openSheet(select, "Press nuevo");
  fireEvent.change(within(failing).getByLabelText("Grupo muscular (opcional)"), { target: { value: "chest" } });
  fireEvent.click(within(failing).getByRole("button", { name: "Crear y añadir" }));
  await within(failing).findByText("No se ha creado el ejercicio");
  expect((within(failing).getByLabelText("Nombre") as HTMLInputElement).value).toBe("Press nuevo");
  expect((within(failing).getByLabelText("Grupo muscular (opcional)") as HTMLSelectElement).value).toBe("chest");
  fireEvent.click(within(failing).getByRole("button", { name: "Reintentar" }));
  await waitFor(() => expect(select).toHaveBeenCalledWith(expect.objectContaining({ id: "n1" })));
  expect(create).toHaveBeenCalledTimes(3);
});

test("a_member_creates_an_exercise_from_the_picker_without_losing_the_routine", async () => {
  const routine = { id: "r", name: "Fuerza", notes: "", exercises: [{ exercise_id: "a", name: "Press banca", target_sets: 3, target_reps: 10 }, { exercise_id: "b", name: "Sentadilla", target_sets: 3, target_reps: 10 }] };
  vi.spyOn(routines, "get").mockResolvedValue(routine);
  vi.spyOn(routines, "exercises").mockResolvedValue([]);
  const create = vi.spyOn(routines, "createExercise").mockResolvedValue({ id: "c1", slug: null, name: "Remo Pendlay", custom: true });
  render(<RoutineEditor id="r" />);
  fireEvent.change(await screen.findByLabelText("Nombre de la rutina"), { target: { value: "Torso A" } });
  fireEvent.click(screen.getByRole("button", { name: "Añadir ejercicio" }));
  fireEvent.change(screen.getByLabelText("Buscar ejercicio"), { target: { value: "Remo Pendlay" } });
  fireEvent.click(await screen.findByRole("button", { name: "Crear «Remo Pendlay»" }));
  const sheet = await screen.findByRole("dialog", { name: "Crear ejercicio" });
  expect((within(sheet).getByLabelText("Nombre") as HTMLInputElement).value).toBe("Remo Pendlay");
  fireEvent.change(within(sheet).getByLabelText("Grupo muscular (opcional)"), { target: { value: "back" } });
  fireEvent.click(within(sheet).getByRole("button", { name: "Crear y añadir" }));
  await waitFor(() => expect(screen.queryByRole("dialog", { name: "Crear ejercicio" })).toBeNull());
  expect(create).toHaveBeenCalledExactlyOnceWith({ name: "Remo Pendlay", muscle_group: "back" });
  expect(screen.queryByLabelText("Buscar ejercicio")).toBeNull();
  expect((screen.getByLabelText("Nombre de la rutina") as HTMLInputElement).value).toBe("Torso A");
  const text = document.body.textContent || "";
  expect([text.indexOf("Press banca"), text.indexOf("Sentadilla"), text.indexOf("Remo Pendlay")].every((i, n, all) => i >= 0 && (n === 0 || i > all[n - 1]))).toBe(true);
});

test("the_same_sheet_works_in_the_session_logger", async () => {
  const draft: Draft = { version: 2, started_at: "2026-12-01T10:00:00Z", routine_name: "Fuerza", exercises: [{ exercise_id: "a", name: "Press", notes: "", sets: [{ weight_kg: 40, reps: 8, completed: false }] }] };
  vi.spyOn(sessions, "draft").mockResolvedValue(draft);
  vi.spyOn(sessions, "lastTime").mockResolvedValue(null);
  vi.spyOn(routines, "exercises").mockResolvedValue([]);
  vi.spyOn(routines, "createExercise").mockResolvedValue({ id: "c1", slug: null, name: "Remo Pendlay", custom: true });
  const save = vi.spyOn(sessions, "save").mockImplementation(async (version, exercises) => ({ ...draft, version: version + 1, exercises }));
  render(<SessionLogger />);
  fireEvent.change(await screen.findByLabelText("Peso, kg"), { target: { value: "55" } });
  await waitFor(() => expect(save).toHaveBeenCalled());
  fireEvent.click(screen.getByRole("button", { name: "Añadir ejercicio" }));
  fireEvent.change(screen.getByLabelText("Buscar ejercicio"), { target: { value: "Remo Pendlay" } });
  fireEvent.click(await screen.findByRole("button", { name: "Crear «Remo Pendlay»" }));
  const sheet = await screen.findByRole("dialog", { name: "Crear ejercicio" });
  fireEvent.click(within(sheet).getByRole("button", { name: "Crear y añadir" }));
  await waitFor(() => expect(save.mock.calls.at(-1)![1].map((e) => e.exercise_id)).toEqual(["a", "c1"]));
  expect(save.mock.calls.at(-1)![1][0].sets[0]).toEqual({ weight_kg: 55, reps: 8, completed: false });
  expect(screen.getByText("Remo Pendlay")).toBeTruthy();
});

const own = (id: string, name: string, extra: Partial<LibraryExercise> = {}): LibraryExercise => ({ id, slug: null, name, kind: "strength", custom: true, archived: false, muscle_group: null, equipment: null, last_performed_at: null, ...extra });
const catalog = (id: string, name: string): LibraryExercise => ({ id, slug: name.toLowerCase(), name, kind: "strength", custom: false, archived: false, muscle_group: null, equipment: null, last_performed_at: null });
const detailOf = (base: LibraryExercise, over: Partial<ExerciseDetailData> = {}): ExerciseDetailData => ({ ...base, used: false, routines: 0, summary: { sessions: 0, sets: 0, last: null, best: null }, ...over });
const used = (base: LibraryExercise) => detailOf(base, { used: true, routines: 2, summary: { sessions: 2, sets: 4, last: { performed_at: "2026-12-08", sets: [{ weight_kg: 60, reps: 5 }, { weight_kg: 62.5, reps: 5 }] }, best: { weight_kg: 62.5, reps: 5, date: "2026-12-08", session_id: "s9" } } });

test("the_exercise_library_client_calls_the_exercise_routes", async () => {
  const fetcher = vi.fn()
    .mockResolvedValueOnce(new Response(JSON.stringify({ items: [own("c1", "Remo Pendlay")] })))
    .mockResolvedValueOnce(new Response(JSON.stringify({ items: [] })))
    .mockResolvedValueOnce(new Response(JSON.stringify(detailOf(own("c1", "Remo Pendlay")))))
    .mockResolvedValueOnce(new Response(JSON.stringify(own("c1", "Remo nuevo"))))
    .mockResolvedValueOnce(new Response(JSON.stringify({ outcome: "archived", exercise: own("c1", "Remo nuevo", { archived: true }) })))
    .mockResolvedValueOnce(new Response(JSON.stringify(own("c1", "Remo nuevo"))))
    .mockResolvedValueOnce(new Response(JSON.stringify({ error: { code: "duplicate_name", existing: { id: "e1", name: "X" } } }), { status: 409 }));
  vi.stubGlobal("fetch", fetcher);
  expect((await routines.library({ q: "remo", source: "mine" }))[0].id).toBe("c1");
  expect(fetcher.mock.calls[0][0]).toBe("/api/exercises/library?q=remo&source=mine");
  await routines.library({ archived: true });
  expect(fetcher.mock.calls[1][0]).toBe("/api/exercises/library?archived=true");
  await routines.exerciseDetail("c1");
  expect(fetcher.mock.calls[2][0]).toBe("/api/exercises/c1");
  await routines.updateExercise("c1", { name: "Remo nuevo" });
  expect(fetcher.mock.calls[3][1].method).toBe("PUT");
  expect(JSON.parse(fetcher.mock.calls[3][1].body)).toEqual({ kind: "strength", name: "Remo nuevo" });
  expect((await routines.deleteExercise("c1")).outcome).toBe("archived");
  expect(fetcher.mock.calls[4][1].method).toBe("DELETE");
  await routines.restoreExercise("c1");
  expect(fetcher.mock.calls[5][0]).toBe("/api/exercises/c1/restore");
  expect(fetcher.mock.calls[5][1].method).toBe("POST");
  await expect(routines.updateExercise("c1", { name: "X" })).rejects.toMatchObject({ code: "duplicate_name", status: 409, details: { existing: { id: "e1" } } });
});

test("the_library_is_reached_from_rutinas_and_filters_by_owner", async () => {
  vi.spyOn(routines, "list").mockResolvedValue([]);
  const entry = render(<RoutineList />);
  const link = await screen.findByRole("link", { name: "Biblioteca de ejercicios" });
  expect(link.getAttribute("href")).toBe("/app/entreno/ejercicios");
  entry.unmount();
  const lib = vi.spyOn(routines, "library").mockImplementation(async (o = {}) => {
    const all = [catalog("k1", "Remo con barra"), own("c1", "Remo Pendlay", { last_performed_at: "2026-12-08T10:00:00Z" }), own("c2", "Hip thrust a una pierna"), catalog("k2", "Sentadilla")];
    if (o.archived) return [own("c3", "Press landmine", { archived: true })];
    return all.filter((e) => (o.source !== "mine" || e.custom) && (!o.q || e.name.toLowerCase().includes(o.q)));
  });
  render(<ExerciseLibrary />);
  await screen.findByText("Remo con barra");
  expect(screen.getAllByText("Propio")).toHaveLength(2);
  expect(screen.getAllByText("Catálogo")).toHaveLength(2);
  fireEvent.change(screen.getByLabelText("Buscar en la biblioteca"), { target: { value: "remo" } });
  await waitFor(() => expect(lib).toHaveBeenLastCalledWith({ q: "remo", source: "all", archived: false }));
  await waitFor(() => expect(screen.queryByText("Sentadilla")).toBeNull());
  expect(screen.getByText("Remo con barra")).toBeTruthy();
  expect(screen.getByText("Remo Pendlay")).toBeTruthy();
  fireEvent.change(screen.getByLabelText("Buscar en la biblioteca"), { target: { value: "" } });
  fireEvent.click(screen.getByRole("button", { name: "Mis ejercicios" }));
  await waitFor(() => expect(lib).toHaveBeenLastCalledWith({ q: "", source: "mine", archived: false }));
  await waitFor(() => expect(screen.queryByText("Sentadilla")).toBeNull());
  await screen.findByText("Hip thrust a una pierna");
  expect(screen.getAllByRole("listitem").map((row) => row.querySelector("h2")!.textContent)).toEqual(["Remo Pendlay", "Hip thrust a una pierna"]);
  expect(screen.queryByText("Catálogo")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Archivados" }));
  await screen.findByText("Press landmine");
  expect(screen.getAllByRole("listitem")).toHaveLength(1);
  expect(screen.getByRole("button", { name: "Restaurar" })).toBeTruthy();
});

test("the_library_explains_the_empty_cases", async () => {
  vi.spyOn(routines, "library").mockResolvedValue([]);
  render(<ExerciseLibrary />);
  fireEvent.click(screen.getByRole("button", { name: "Mis ejercicios" }));
  expect(await screen.findByText("Aún no tienes ejercicios propios")).toBeTruthy();
  expect(screen.getByRole("button", { name: "Crear ejercicio" })).toBeTruthy();
  fireEvent.change(screen.getByLabelText("Buscar en la biblioteca"), { target: { value: "zzz" } });
  expect(await screen.findByText("Sin resultados")).toBeTruthy();
  expect(screen.getByText(/Ningún ejercicio coincide con «zzz»/)).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Crear «zzz»" }));
  const sheet = await screen.findByRole("dialog", { name: "Crear ejercicio" });
  expect((within(sheet).getByLabelText("Nombre") as HTMLInputElement).value).toBe("zzz");
  expect(within(sheet).getByRole("button", { name: "Crear ejercicio" })).toBeTruthy();
});

test("the_detail_page_shows_the_summary_and_the_last_mark", async () => {
  const get = vi.spyOn(routines, "exerciseDetail").mockResolvedValueOnce(used(own("c1", "Remo Pendlay", { muscle_group: "back", equipment: "barbell" })));
  const first = render(<ExerciseDetail id="c1" />);
  expect(await screen.findByRole("heading", { name: "Remo Pendlay" })).toBeTruthy();
  expect(get).toHaveBeenCalledWith("c1");
  const figures = () => Object.fromEntries([...document.querySelectorAll(".exercise-figures > div")].map((d) => [d.querySelector("dt")!.textContent, d.querySelector("dd")!.textContent]));
  expect(figures()).toEqual({ "Rutinas que lo usan": "2", Sesiones: "2", "Series completadas": "4", "Última vez": "08/12/2026" });
  expect(document.body.textContent).toContain("60 kg × 5 · 62,5 kg × 5");
  expect(document.body.textContent).toContain("62,5 kg × 5 · 08/12/2026");
  expect(screen.getByRole("link", { name: "Ver sesión" }).getAttribute("href")).toBe("/app/entreno/sesiones/s9");
  expect(document.body.textContent).toContain("Espalda · Barra · Fuerza");
  first.unmount();
  get.mockResolvedValueOnce(detailOf(own("c2", "Hip thrust a una pierna")));
  render(<ExerciseDetail id="c2" />);
  await screen.findByRole("heading", { name: "Hip thrust a una pierna" });
  expect(Object.values(figures())).toEqual(["Sin registro", "Sin registro", "Sin registro", "Sin registro"]);
  expect(screen.getAllByText("Sin registro").length).toBeGreaterThanOrEqual(6);
  expect(document.querySelector(".exercise-detail")!.textContent).not.toMatch(/(^|[^\d,.])0([^\d,.]|$)/);
});

test("renaming_warns_that_past_sessions_show_the_new_name", async () => {
  vi.spyOn(routines, "exerciseDetail").mockResolvedValue(used(own("c1", "Remo Pendlay")));
  const update = vi.spyOn(routines, "updateExercise").mockResolvedValue(own("c1", "Remo Pendlay 2"));
  render(<ExerciseDetail id="c1" />);
  fireEvent.click(await screen.findByRole("button", { name: "Editar" }));
  const sheet = await screen.findByRole("dialog", { name: "Editar ejercicio" });
  expect(within(sheet).getByText(/se verá el nuevo en tus rutinas, en el historial y en las sesiones pasadas/)).toBeTruthy();
  expect(update).not.toHaveBeenCalled();
  fireEvent.change(within(sheet).getByLabelText("Nombre"), { target: { value: "Remo Pendlay 2" } });
  fireEvent.click(within(sheet).getByRole("button", { name: "Guardar cambios" }));
  await waitFor(() => expect(screen.queryByRole("dialog", { name: "Editar ejercicio" })).toBeNull());
  expect(update).toHaveBeenCalledExactlyOnceWith("c1", { name: "Remo Pendlay 2" });
  expect(screen.getByRole("heading", { name: "Remo Pendlay 2" })).toBeTruthy();
  expect(document.body.textContent).toContain("62,5 kg × 5");
});

test("deleting_asks_for_confirmation_and_states_the_consequence", async () => {
  nav.push.mockClear();
  const get = vi.spyOn(routines, "exerciseDetail").mockResolvedValueOnce(used(own("c1", "Remo Pendlay")));
  const remove = vi.spyOn(routines, "deleteExercise").mockResolvedValueOnce({ outcome: "archived", exercise: own("c1", "Remo Pendlay", { archived: true }) });
  const first = render(<ExerciseDetail id="c1" />);
  fireEvent.click(await screen.findByRole("button", { name: "Eliminar" }));
  const dialog = await screen.findByRole("alertdialog");
  expect(dialog.textContent).toContain("se archiva");
  expect(dialog.textContent).toContain("seguirá en tus rutinas y sesiones");
  expect(remove).not.toHaveBeenCalled();
  fireEvent.click(within(dialog).getByRole("button", { name: "Cancelar" }));
  expect(screen.queryByRole("alertdialog")).toBeNull();
  expect(remove).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Eliminar" }));
  fireEvent.click(within(await screen.findByRole("alertdialog")).getByRole("button", { name: "Archivar ejercicio" }));
  await screen.findByRole("button", { name: "Restaurar" });
  expect(remove).toHaveBeenCalledTimes(1);
  expect(screen.getAllByText("Archivado").length).toBeGreaterThan(0);
  first.unmount();
  get.mockResolvedValueOnce(detailOf(own("c2", "Hip thrust a una pierna")));
  remove.mockResolvedValueOnce({ outcome: "deleted", exercise: null });
  render(<ExerciseDetail id="c2" />);
  fireEvent.click(await screen.findByRole("button", { name: "Eliminar" }));
  const unused = await screen.findByRole("alertdialog");
  expect(unused.textContent).toContain("se elimina para siempre");
  expect(remove).toHaveBeenCalledTimes(1);
  fireEvent.click(within(unused).getByRole("button", { name: "Eliminar para siempre" }));
  await waitFor(() => expect(remove).toHaveBeenCalledTimes(2));
  await waitFor(() => expect(nav.push).toHaveBeenCalledWith("/app/entreno/ejercicios"));
});

test("the_routine_editor_keeps_an_archived_exercise", async () => {
  const routine = { id: "r", name: "Fuerza", notes: "", exercises: [{ exercise_id: "a", name: "Press banca", custom: false, archived: false, target_sets: 3, target_reps: 10 }, { exercise_id: "z", name: "Press landmine", custom: true, archived: true, target_sets: 3, target_reps: 8 }] };
  vi.spyOn(routines, "get").mockResolvedValue(routine);
  const update = vi.spyOn(routines, "update").mockResolvedValue({ ...routine });
  vi.spyOn(routines, "exercises").mockResolvedValue([{ id: "a", slug: "bench", name: "Press banca", custom: false }, { id: "z", slug: null, name: "Press landmine", custom: true, archived: true }, { id: "k", slug: "k", name: "Press militar", custom: false }]);
  render(<RoutineEditor id="r" />);
  await screen.findByLabelText("Nombre de la rutina");
  expect(screen.getByText("Archivado")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Subir ejercicio Press landmine" }));
  fireEvent.click(screen.getByRole("button", { name: "Continuar a objetivos" }));
  fireEvent.click(await screen.findByRole("button", { name: "Continuar a revisar" }));
  expect(screen.getByText("Archivado")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Guardar rutina" }));
  await waitFor(() => expect(update).toHaveBeenCalledTimes(1));
  expect(update.mock.calls[0][1].exercises.map((e) => e.exercise_id)).toEqual(["z", "a"]);
  fireEvent.click(await screen.findByRole("button", { name: "Seguir editando" }));
  fireEvent.click(await screen.findByRole("button", { name: "Añadir ejercicio" }));
  await screen.findByRole("button", { name: "Press militar" });
  expect(within(screen.getByRole("dialog", { name: "Añadir ejercicio" })).queryByText("Press landmine")).toBeNull();
});

test("the_exercise_screens_declare_the_three_width_layout", async () => {
  const css = readCss("app/exercises/exercises.css", "app/routines/routines.css");
  expect(css.atRules).toContain("@media (min-width: 768px)");
  expect(css.atRules).toContain("@media (min-width: 1280px)");
  // Finding F90fb: the exercise sheet is a shared sheet that ui.css keeps within the screen and the safe area.
  render(<ExerciseSheet initialName="" onClose={() => {}} />);
  const sheet = await screen.findByRole("dialog", { name: "Crear ejercicio" });
  expect(within(sheet).getByLabelText("Nombre").closest(".ui-dialog-surface")).not.toBeNull();
  const small = readCss("app/ui/ui.css").rules(".ui-dialog-surface", { media: "(max-width: 767px)" });
  expect(small.some((props) => props["max-height"]?.includes("100dvh"))).toBe(true);
  expect(small.some((props) => props["padding-bottom"]?.includes("env(safe-area-inset-bottom)"))).toBe(true);
  expect(readCss("app/exercises/exercises.css").colors("hex", "rgb")).toEqual([]);
});

const cardioRemo = { id: "k9", slug: null, name: "Remo en el río", kind: "cardio", custom: true, archived: false, muscle_group: null, equipment: null, last_performed_at: null };
const byKind = async (q = "", kind: "strength" | "cardio" = "strength"): Promise<Exercise[]> => (kind === "cardio"
  ? [{ id: "k5", slug: "rowing", name: "Remo", kind: "cardio", custom: false }, { id: "k9", slug: null, name: "Remo en el río", kind: "cardio", custom: true }]
  : [{ id: "k1", slug: "barbell-row", name: "Remo con barra", kind: "strength", custom: false }, { id: "c1", slug: null, name: "Remo Pendlay", kind: "strength", custom: true }]).filter((e) => e.name.toLowerCase().includes(q.toLowerCase())) as Exercise[];

test("a_member_creates_a_custom_cardio_exercise", async () => {
  const fetcher = vi.fn().mockImplementation(async (url: string, init?: { method?: string }) => {
    if (init?.method === "POST") return new Response(JSON.stringify(cardioRemo), { status: 201 });
    if (url.startsWith("/api/exercises/library")) return new Response(JSON.stringify({ items: [cardioRemo] }));
    return new Response(JSON.stringify(url.includes("kind=cardio") ? [{ id: "k9", slug: null, name: "Remo en el río", kind: "cardio", custom: true }] : [{ id: "k1", slug: "barbell-row", name: "Remo con barra", kind: "strength", custom: false }]));
  });
  vi.stubGlobal("fetch", fetcher);
  const created = await routines.createExercise({ name: "Remo en el río", kind: "cardio" });
  expect(JSON.parse(fetcher.mock.calls[0][1].body)).toEqual({ kind: "cardio", name: "Remo en el río" });
  expect(created).toMatchObject({ id: "k9", slug: null, kind: "cardio", custom: true, archived: false, muscle_group: null, equipment: null });
  expect((await routines.exercises("remo", "cardio")).map((e) => e.name)).toEqual(["Remo en el río"]);
  expect(fetcher.mock.calls.at(-1)![0]).toBe("/api/exercises?q=remo&kind=cardio");
  expect((await routines.exercises("remo")).map((e) => e.name)).toEqual(["Remo con barra"]);
  expect(fetcher.mock.calls.at(-1)![0]).toBe("/api/exercises?q=remo");
  expect((await routines.library({ kind: "cardio" })).map((e) => e.name)).toEqual(["Remo en el río"]);
  expect(fetcher.mock.calls.at(-1)![0]).toBe("/api/exercises/library?kind=cardio");
  await routines.updateExercise("k9", { name: "Remo en el río 2", kind: "cardio" });
  expect(JSON.parse(fetcher.mock.calls.at(-1)![1].body)).toEqual({ kind: "cardio", name: "Remo en el río 2" });
});

test("the_creation_sheet_offers_the_kind", async () => {
  vi.spyOn(routines, "exercises").mockImplementation(async () => []);
  const create = vi.spyOn(routines, "createExercise").mockResolvedValue(cardioRemo as never);
  const strengthSelect = vi.fn();
  const first = render(<ExercisePicker onClose={() => {}} onSelect={strengthSelect} />);
  fireEvent.change(screen.getByLabelText("Buscar ejercicio"), { target: { value: "Remo en el río" } });
  fireEvent.click(await screen.findByRole("button", { name: "Crear «Remo en el río»" }));
  let sheet = await screen.findByRole("dialog", { name: "Crear ejercicio" });
  expect((within(sheet).getByRole("radio", { name: "Fuerza" }) as HTMLInputElement).checked).toBe(true);
  expect(within(sheet).getByRole("radio", { name: "Cardio" })).toBeTruthy();
  expect(within(sheet).getByLabelText("Grupo muscular (opcional)")).toBeTruthy();
  fireEvent.click(within(sheet).getByRole("radio", { name: "Cardio" }));
  expect(within(sheet).queryByLabelText("Grupo muscular (opcional)")).toBeNull();
  expect(within(sheet).queryByLabelText("Equipamiento (opcional)")).toBeNull();
  fireEvent.click(within(sheet).getByRole("button", { name: "Crear y añadir" }));
  await waitFor(() => expect(create).toHaveBeenCalledExactlyOnceWith({ name: "Remo en el río", kind: "cardio" }));
  expect(strengthSelect).not.toHaveBeenCalled();
  expect(await screen.findByText(/Una rutina de fuerza solo admite ejercicios de fuerza\./)).toBeTruthy();
  first.unmount();
  const cardioSelect = vi.fn();
  render(<ExercisePicker kind="cardio" onClose={() => {}} onSelect={cardioSelect} />);
  fireEvent.change(screen.getByLabelText("Buscar ejercicio"), { target: { value: "Remo en el río" } });
  fireEvent.click(await screen.findByRole("button", { name: "Crear «Remo en el río»" }));
  sheet = await screen.findByRole("dialog", { name: "Crear ejercicio" });
  expect(within(sheet).queryByRole("radio")).toBeNull();
  expect(sheet.textContent).toContain("Tipo: Cardio");
  expect(within(sheet).queryByLabelText("Grupo muscular (opcional)")).toBeNull();
  fireEvent.click(within(sheet).getByRole("button", { name: "Crear y añadir" }));
  await waitFor(() => expect(cardioSelect).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ id: "k9", kind: "cardio" })));
  cleanup();
  vi.spyOn(routines, "exerciseDetail").mockResolvedValue(detailOf(own("k1", "Remo")));
  create.mockRejectedValueOnce(new RoutineError("duplicate_name", 409, { code: "duplicate_name", existing: { id: "k1", name: "Remo", custom: false, archived: false } }));
  const other = vi.fn();
  render(<ExercisePicker kind="cardio" onClose={() => {}} onSelect={other} />);
  fireEvent.change(screen.getByLabelText("Buscar ejercicio"), { target: { value: "Remo" } });
  fireEvent.click(await screen.findByRole("button", { name: "Crear «Remo»" }));
  sheet = await screen.findByRole("dialog", { name: "Crear ejercicio" });
  fireEvent.click(within(sheet).getByRole("button", { name: "Crear y añadir" }));
  await within(sheet).findByText(/Ya existe como ejercicio de fuerza/);
  expect(within(sheet).queryByRole("button", { name: "Usar este ejercicio" })).toBeNull();
  expect(other).not.toHaveBeenCalled();
  cleanup();
  const draft: Draft = { version: 2, started_at: "2026-12-01T10:00:00Z", routine_name: "Fuerza", exercises: [{ exercise_id: "a", name: "Press", notes: "", sets: [{ weight_kg: 40, reps: 8, completed: false }] }] };
  vi.spyOn(sessions, "draft").mockResolvedValue(draft);
  vi.spyOn(sessions, "lastTime").mockResolvedValue(null);
  render(<SessionLogger />);
  await screen.findByLabelText("Peso, kg");
  fireEvent.click(screen.getByRole("button", { name: "Añadir ejercicio" }));
  fireEvent.change(screen.getByLabelText("Buscar ejercicio"), { target: { value: "Zzz" } });
  fireEvent.click(await screen.findByRole("button", { name: "Crear «Zzz»" }));
  const logSheet = await screen.findByRole("dialog", { name: "Crear ejercicio" });
  expect(within(logSheet).getByRole("radio", { name: "Fuerza" })).toBeTruthy();
  expect(within(logSheet).getByRole("radio", { name: "Cardio" })).toBeTruthy();
});

test("each_picker_keeps_to_the_kind_of_its_context", async () => {
  const list = vi.spyOn(routines, "exercises").mockImplementation(byKind);
  const rows = () => screen.getAllByRole("listitem").map((row) => row.textContent);
  render(<RoutineEditor />);
  fireEvent.click(screen.getByRole("button", { name: "Añadir ejercicio" }));
  fireEvent.change(screen.getByLabelText("Buscar ejercicio"), { target: { value: "remo" } });
  await screen.findByRole("button", { name: "Remo Pendlay" });
  expect(rows()).toEqual(["Remo con barraCatálogo", "Remo PendlayPropio"]);
  expect(list).toHaveBeenLastCalledWith("remo");
  cleanup();
  render(<RoutineEditor />);
  fireEvent.click(screen.getByRole("radio", { name: "Cardio" }));
  fireEvent.click(screen.getByRole("button", { name: "Añadir ejercicio de cardio" }));
  expect(screen.getByRole("heading", { name: "Elegir ejercicio de cardio" })).toBeTruthy();
  fireEvent.change(screen.getByLabelText("Buscar ejercicio"), { target: { value: "remo" } });
  await screen.findByRole("button", { name: "Remo en el río" });
  expect(rows()).toEqual(["RemoCatálogo", "Remo en el ríoPropio"]);
  expect(list).toHaveBeenLastCalledWith("remo", "cardio");
  cleanup();
  const draft: Draft = { version: 2, started_at: "2026-12-01T10:00:00Z", routine_name: "Fuerza", exercises: [{ exercise_id: "a", name: "Press", notes: "", sets: [{ weight_kg: 40, reps: 8, completed: false }] }] };
  vi.spyOn(sessions, "draft").mockResolvedValue(draft);
  vi.spyOn(sessions, "lastTime").mockResolvedValue(null);
  render(<SessionLogger />);
  await screen.findByLabelText("Peso, kg");
  fireEvent.click(screen.getByRole("button", { name: "Añadir ejercicio" }));
  fireEvent.change(screen.getByLabelText("Buscar ejercicio"), { target: { value: "remo" } });
  await screen.findByRole("button", { name: "Remo Pendlay" });
  expect(rows().filter((text) => /Remo/.test(text!))).toEqual(["Remo con barraCatálogo", "Remo PendlayPropio"]);
  cleanup();
  render(<ExercisePicker kind="cardio" onClose={() => {}} onSelect={() => {}} />);
  fireEvent.change(screen.getByLabelText("Buscar ejercicio"), { target: { value: "remo" } });
  await screen.findByRole("button", { name: "Remo en el río" });
  expect(list).toHaveBeenLastCalledWith("remo", "cardio");
});

test("the_library_filters_by_kind_and_shows_the_cardio_detail", async () => {
  const lib = vi.spyOn(routines, "library").mockImplementation(async (o = {}) => {
    const all = [{ ...catalog("k1", "Remo con barra"), kind: undefined }, own("c1", "Remo Pendlay"), { ...catalog("k2", "Correr"), kind: "cardio" as const }, { ...own("k9", "Remo en el río"), kind: "cardio" as const }];
    return all.filter((e) => !o.kind || o.kind === "all" || (e.kind || "strength") === o.kind);
  });
  const first = render(<ExerciseLibrary />);
  await screen.findByText("Remo con barra");
  const kinds = () => screen.getAllByRole("listitem").map((row) => row.querySelector("p")!.textContent!.split(" · ")[0]);
  expect(kinds()).toEqual(["Fuerza", "Fuerza", "Cardio", "Cardio"]);
  const group = screen.getByRole("group", { name: "Tipo" });
  expect(within(group).getAllByRole("button").map((b) => b.textContent)).toEqual(["Todos", "Fuerza", "Cardio"]);
  fireEvent.click(within(group).getByRole("button", { name: "Cardio" }));
  await waitFor(() => expect(lib).toHaveBeenLastCalledWith({ q: "", source: "all", archived: false, kind: "cardio" }));
  await waitFor(() => expect(screen.queryByText("Remo Pendlay")).toBeNull());
  expect(screen.getAllByRole("listitem").map((row) => row.querySelector("h2")!.textContent)).toEqual(["Correr", "Remo en el río"]);
  expect(kinds()).toEqual(["Cardio", "Cardio"]);
  first.unmount();
  const cardioDetail = (summary: ExerciseDetailData["summary"]) => detailOf({ ...catalog("k2", "Correr"), kind: "cardio" }, { routines: 1, summary });
  const get = vi.spyOn(routines, "exerciseDetail").mockResolvedValueOnce(cardioDetail({ sessions: 2, duration_s: 4200, distance_km: 5, last: { performed_at: "2026-12-08", duration_s: 2400, distance_km: null } }));
  const second = render(<ExerciseDetail id="k2" />);
  await screen.findByRole("heading", { name: "Correr" });
  const figures = () => Object.fromEntries([...document.querySelectorAll(".exercise-figures > div")].map((d) => [d.querySelector("dt")!.textContent, d.querySelector("dd")!.textContent]));
  expect(figures()).toEqual({ "Rutinas que lo usan": "1", Sesiones: "2", "Duración total": "1 h 10 min", "Distancia total": "5,00 km", "Última vez": "08/12/2026" });
  expect(document.body.textContent).toContain("40 min · Sin registro");
  expect(document.body.textContent).toContain("Cardio");
  expect(screen.queryByText("Mejor serie")).toBeNull();
  expect(screen.queryByText("Series completadas")).toBeNull();
  second.unmount();
  get.mockResolvedValueOnce(cardioDetail({ sessions: 0, duration_s: null, distance_km: null, last: null }));
  render(<ExerciseDetail id="k2" />);
  await screen.findByRole("heading", { name: "Correr" });
  expect(Object.values(figures())).toEqual(["1", "Sin registro", "Sin registro", "Sin registro", "Sin registro"]);
  expect(document.body.textContent).toContain("Todavía no has registrado ninguna sesión de cardio con este ejercicio.");
  expect(screen.queryByText("Mejor serie")).toBeNull();
});
