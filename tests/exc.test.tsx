import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import React from "react";
import { afterEach, expect, test, vi } from "vitest";
import { act, fireEvent, render, screen, waitFor, within, cleanup } from "@testing-library/react";
import { routines, RoutineError } from "../app/routines/api";
import { ExerciseSheet } from "../app/routines/ExerciseSheet";
import { ExercisePicker } from "../app/routines/ExercisePicker";
import { RoutineEditor } from "../app/routines/RoutineEditor";
import { sessions } from "../app/sessions/api";
import { SessionLogger } from "../app/sessions/SessionLogger";
import type { Draft } from "../app/sessions/types";

vi.mock("next/navigation", () => ({ usePathname: () => "/app/entreno/rutinas/r/editar", useSearchParams: () => new URLSearchParams(), useRouter: () => ({ push: vi.fn() }) }));
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); cleanup(); });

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
