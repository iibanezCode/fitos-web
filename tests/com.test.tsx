import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { expect, test, vi, afterEach } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { notifications } from "../app/community/notifications";
import { UnreadCountProvider } from "../app/community/UnreadCount";
import { NotificationsPage } from "../app/community/NotificationsPage";
import { TopBar } from "../app/shell/TopBar";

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

afterEach(() => { vi.unstubAllGlobals(); cleanup(); });
type N = { id: string; type: string; group: string; created_at: string; read: boolean; payload: Record<string, unknown> };
const note = (id: string, type: string, handle: string, read: boolean, created_at: string, extra: Record<string, unknown> = {}): N => ({ id, type, group: "social", created_at, read, payload: { handle, ...extra } });
const reply = (body: unknown, status = 200) => Promise.resolve(new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } }));
function server(state: { unread: number; items: N[]; markStatus?: number }) {
  const fetcher = vi.fn((url: string, init?: RequestInit) => {
    if (url === "/api/notifications/unread-count") return reply({ unread_count: state.unread });
    if (url === "/api/notifications/read") {
      if (state.markStatus) return reply({ error: { code: "unexpected_error" } }, state.markStatus);
      state.unread = 0; state.items = state.items.map(n => ({ ...n, read: true })); return reply({ unread_count: 0 });
    }
    if (url.startsWith("/api/notifications/")) return reply({ items: state.items, next_cursor: null, unread_count: state.unread });
    return reply({ error: { code: "not_found" } }, 404);
  });
  vi.stubGlobal("fetch", fetcher);
  return fetcher;
}
const bell = () => screen.getByRole("link", { name: /^Notificaciones/ });

test("the_bell_shows_one_unread_count", async () => {
  for (const [unread, name, badge] of [[0, "Notificaciones", null], [3, "Notificaciones, 3 sin leer", "3"], [120, "Notificaciones, 120 sin leer", "99+"]] as const) {
    server({ unread, items: [] });
    const view = render(<UnreadCountProvider><TopBar pathname="/app/hoy" focused={false} /></UnreadCountProvider>);
    await waitFor(() => expect(bell().getAttribute("aria-label")).toBe(name));
    expect(bell().getAttribute("href")).toBe("/app/notificaciones");
    expect(bell().textContent).toBe(badge ?? "");
    expect(screen.getAllByRole("link", { name: /Notificaciones/ })).toHaveLength(1);
    expect(document.querySelectorAll(".bell-badge")).toHaveLength(badge ? 1 : 0);
    view.unmount();
  }
});

test("the_notifications_page_groups_by_type", async () => {
  const state = { unread: 2, items: [note("n3", "friend_request_received", "eva_k", false, "2026-12-09T18:20:00Z", { request_id: "r3" }), note("n2", "friend_request_received", "bea_run", false, "2026-12-09T10:05:00Z", { request_id: "r2" }), note("n1", "friend_request_accepted", "carlos", true, "2026-12-02T21:40:00Z")] };
  server(state);
  render(<UnreadCountProvider><TopBar pathname="/app/notificaciones" focused={false} /><NotificationsPage /></UnreadCountProvider>);
  const group = within(await screen.findByRole("region", { name: "Social" }));
  const rows = group.getAllByRole("listitem").map(li => li.textContent ?? "");
  expect(rows).toHaveLength(3);
  expect(rows[0]).toContain("@eva_k te ha enviado una solicitud de amistad."); expect(rows[0]).toContain("Sin leer");
  expect(rows[1]).toContain("@bea_run te ha enviado una solicitud de amistad."); expect(rows[1]).toContain("Sin leer");
  expect(rows[2]).toContain("@carlos ha aceptado tu solicitud de amistad."); expect(rows[2]).toContain("Leída");
  await waitFor(() => expect(bell().getAttribute("aria-label")).toBe("Notificaciones, 2 sin leer"));
  fireEvent.click(screen.getByRole("button", { name: "Marcar todo como leído" }));
  await waitFor(() => expect(bell().getAttribute("aria-label")).toBe("Notificaciones"));
  expect(document.querySelectorAll(".bell-badge")).toHaveLength(0);
  expect(screen.queryAllByText("Sin leer")).toHaveLength(0);
  expect(screen.getByRole("status").textContent).toContain("marcadas como leídas");
  cleanup();
  server({ unread: 0, items: [] });
  render(<UnreadCountProvider><NotificationsPage /></UnreadCountProvider>);
  expect(await screen.findByText("No tienes notificaciones")).toBeTruthy();
});

test("a_request_notifies_the_recipient", async () => {
  expect(readFileSync("contracts.lock", "utf8")).toContain("revision: b7232ea4ce8cbaa01fe524c0de6c1bfadca58f94");
  expect(readFileSync("contracts/community-api.md", "utf8")).toContain("friend_request_received");
  const received = note("n1", "friend_request_received", "ana", false, "2026-12-09T18:20:00Z", { request_id: "r1" });
  const fetcher = server({ unread: 1, items: [received] });
  const page = await notifications.list();
  expect(fetcher).toHaveBeenCalledWith("/api/notifications/", expect.objectContaining({ method: "GET", credentials: "same-origin" }));
  expect(page.unread_count).toBe(1);
  expect(page.items[0]).toMatchObject({ type: "friend_request_received", group: "social", read: false, payload: { request_id: "r1", handle: "ana" } });
  vi.stubGlobal("fetch", vi.fn(() => reply({ items: [{ ...received, read: "no" }], next_cursor: null, unread_count: 1 })));
  await expect(notifications.list()).rejects.toMatchObject({ code: "unexpected_error" });
  server({ unread: 1, items: [received] });
  render(<UnreadCountProvider><NotificationsPage /></UnreadCountProvider>);
  const row = (await screen.findByText("@ana te ha enviado una solicitud de amistad.")).closest("li")!;
  expect(row.textContent).toContain("Sin leer");
});
