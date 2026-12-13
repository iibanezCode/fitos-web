import { readFileSync } from "node:fs";
import { colorLiterals, readCss } from "./style-helper";
import { createRequire } from "node:module";
import { expect, test, vi, afterEach } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { notifications } from "../app/community/notifications";
import { UnreadCountProvider } from "../app/community/UnreadCount";
import { NotificationsPage } from "../app/community/NotificationsPage";
import { TopBar } from "../app/shell/TopBar";
import { Comunidad } from "../app/community/Comunidad";
import { Blocked } from "../app/community/Blocked";
import { Requests } from "../app/community/Requests";
import { community } from "../app/community/api";
import { PublicProfile } from "../app/community/PublicProfile";
import PublicProfilePage, { metadata as publicMetadata } from "../app/u/[handle]/page";
import nextConfig from "../next.config";
import { existsSync, readdirSync } from "node:fs";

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
    expect(item.deviations.some((entry) => /aceptado por Igor el 2026-12-11/.test(entry))).toBe(true);
    expect(item.deviations.some((entry) => /PENDIENTE/.test(entry))).toBe(false);
    const html = readFileSync(root + item.file, "utf8");
    expect(html).toContain('lang="es"');
    expect(html).toContain("../../../../app/design/tokens.css");
    expect(html).toContain("../../../../app/design/scale.css");
    expect(colorLiterals(html, "hex")).toEqual([]);
    expect(colorLiterals(html, "rgb", "hsl")).toEqual([]);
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
  expect(readFileSync("contracts.lock", "utf8")).toContain("revision: 608fd4bfc594214484440f3a3d10935a9ca8d157");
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

type Vis = "private" | "friends" | "public";
type World = {
  profile: Record<string, unknown>; friends: { handle: string; since: string; profile: Record<string, unknown> }[];
  incoming: { id: string; from: { handle: string }; created_at: string }[]; outgoing: { id: string; to: { handle: string }; created_at: string }[];
  blocks: { handle: string; created_at: string }[]; signedIn: boolean; profiles: Record<string, [number, Record<string, unknown>]>;
  fail: Record<string, [number, Record<string, unknown>]>; calls: { method: string; url: string; body: unknown }[]; preview: (as: string) => unknown; profileFail?: boolean; gone?: Set<string>;
};
const ownProfile = (over: Record<string, unknown> = {}) => ({ handle: "ana", display_name: "Ana", initials: "A", bio: null, visibility: { display_name: "private", bio: "private", streak: "private", weekly_sessions: "private" }, handle_changed_at: null, handle_available_from: null, public_profile_enabled: false, ...over });
const world = (over: Partial<World> = {}): World => {
  const w: World = { profile: ownProfile(), friends: [], incoming: [], outgoing: [], blocks: [], signedIn: true, profiles: {}, fail: {}, calls: [], preview: () => ({ as: "friend", visible: false, profile: null }), ...over };
  vi.stubGlobal("fetch", vi.fn((url: string, init?: RequestInit) => {
    const method = init?.method ?? "GET";
    const body = init?.body ? JSON.parse(String(init.body)) : undefined;
    w.calls.push({ method, url, body });
    if (url === "/api/auth/me") return w.signedIn ? reply({ id: "m1", email: "ana@fitos.local", display_name: "Ana", onboarded: true }) : reply({ error: { code: "unauthenticated" } }, 401);
    const key = `${method} ${url.replace("/api/community", "")}`;
    const failure = w.fail[key];
    if (failure) return reply({ error: failure[1] }, failure[0]);
    if (w.profileFail && key === "GET /profile") return reply({ error: { code: "unexpected_error" } }, 500);
    const none = () => Promise.resolve(new Response(null, { status: 204 }));
    if (key === "GET /profile") return reply(w.profile);
    if (key === "PUT /profile") { const b = body as { bio?: string; visibility?: Record<string, Vis> }; w.profile = { ...w.profile, ...(b.bio !== undefined ? { bio: b.bio.trim() || null } : {}), visibility: { ...(w.profile.visibility as object), ...(b.visibility ?? {}) } }; return reply(w.profile); }
    if (key === "PUT /handle") { w.profile = { ...w.profile, handle: (body as { handle: string }).handle }; return reply(w.profile); }
    if (key.startsWith("GET /profile/preview?as=")) return reply(w.preview(key.slice(-"friend".length).replace("public", "public")));
    if (key === "GET /blocks") return reply({ items: w.blocks });
    const block = key.match(/^(PUT|DELETE) \/blocks\/(.+)$/);
    if (block) { w.blocks = block[1] === "PUT" ? [{ handle: block[2], created_at: "2026-12-11T10:00:00Z" }, ...w.blocks] : w.blocks.filter(b => b.handle !== block[2]); if (block[1] === "PUT") w.friends = w.friends.filter(f => f.handle !== block[2]); return none(); }
    if (key === "POST /reports") return reply({ id: "rep1" }, 201);
    const lookup = key.match(/^GET \/profiles\/(.+)$/);
    if (lookup) { const r = w.profiles[lookup[1]]; return r ? reply(r[1], r[0]) : reply({ error: { code: "not_found" } }, 404); }
    if (key === "GET /friends") return reply({ items: w.friends });
    if (key === "GET /friend-requests") return reply({ incoming: w.incoming, outgoing: w.outgoing });
    if (key === "POST /friend-requests") { const r = { id: "r-new", status: "pending", to: { handle: (body as { handle: string }).handle }, created_at: "2026-12-11T10:00:00Z" }; w.outgoing = [r, ...w.outgoing]; return reply(r, 201); }
    const accept = key.match(/^POST \/friend-requests\/(.+)\/accept$/);
    if (accept) { const r = w.incoming.find(i => i.id === accept[1]); if (!r || w.gone?.has(accept[1])) return reply({ error: { code: "not_found" } }, 404); w.incoming = w.incoming.filter(i => i !== r); w.friends = [...w.friends, { handle: r.from.handle, since: "2026-12-11T10:00:00Z", profile: {} }].sort((a, b) => a.handle.localeCompare(b.handle)); return reply({ handle: r.from.handle, since: "2026-12-11T10:00:00Z" }); }
    const decline = key.match(/^POST \/friend-requests\/(.+)\/decline$/);
    if (decline) { w.incoming = w.incoming.filter(i => i.id !== decline[1]); return none(); }
    const cancel = key.match(/^DELETE \/friend-requests\/(.+)$/);
    if (cancel) { w.outgoing = w.outgoing.filter(i => i.id !== cancel[1]); return none(); }
    const remove = key.match(/^DELETE \/friends\/(.+)$/);
    if (remove) { w.friends = w.friends.filter(f => f.handle !== remove[1]); return none(); }
    return reply({ error: { code: "not_found" } }, 404);
  }));
  return w;
};
const bea = { handle: "bea", since: "2026-11-01T10:00:00Z", profile: { display_name: "Bea Ruiz", initials: "BR", streak_weeks: 6, sessions_this_week: 3 } };
const writes = (w: World, method: string, url: string) => w.calls.filter(c => c.method === method && c.url === "/api/community" + url);
const mount = () => render(<Comunidad />);

test("the_profile_and_its_visibility_are_saved", async () => {
  expect(readFileSync("contracts/community-api.md", "utf8")).toContain("PUT /community/profile");
  const w = world({ profile: ownProfile() });
  const saved = await community.saveProfile({ bio: "Entreno por las mañanas", visibility: { display_name: "friends", streak: "friends" } });
  expect(w.calls[0]).toMatchObject({ method: "PUT", url: "/api/community/profile", body: { bio: "Entreno por las mañanas", visibility: { display_name: "friends", streak: "friends" } } });
  expect(saved).toMatchObject({ bio: "Entreno por las mañanas", visibility: { display_name: "friends", bio: "private", streak: "friends", weekly_sessions: "private" } });
  expect(await community.profile()).toMatchObject({ bio: "Entreno por las mañanas", visibility: { display_name: "friends", streak: "friends" } });
  vi.stubGlobal("fetch", vi.fn(() => reply({ ...ownProfile(), visibility: { display_name: "everyone" } })));
  await expect(community.profile()).rejects.toMatchObject({ code: "unexpected_error" });
});

test("comunidad_shows_loading_empty_error_and_saved_states", async () => {
  world({ profileFail: true });
  mount();
  expect(screen.getByRole("status", { name: "Cargando tu perfil" })).toBeTruthy();
  expect(await screen.findByText("No se ha podido cargar tu perfil")).toBeTruthy();
  const w = world();
  fireEvent.click(screen.getByRole("button", { name: "Reintentar" }));
  const summary = await screen.findByText((_, el) => el?.className === "community-summary" && el.textContent === "@ana Privado");
  expect(summary).toBeTruthy();
  expect(await screen.findByText("Aún no tienes amigos")).toBeTruthy();
  expect(screen.getByRole("textbox", { name: "Nombre de usuario de tu amigo" })).toBeTruthy();
  expect(document.body.textContent).not.toMatch(/ranking|clasificaci/i);
  fireEvent.change(screen.getByLabelText("Visibilidad de Racha de entrenamiento"), { target: { value: "friends" } });
  expect((await screen.findAllByText("Cambios guardados.")).length).toBe(1);
  expect(w.profile.visibility).toMatchObject({ streak: "friends" });
  cleanup();
  world({ profile: ownProfile({ handle: null }) });
  mount();
  expect(await screen.findByText("Elige tu nombre de usuario")).toBeTruthy();
});

test("the_handle_form_explains_each_failure", async () => {
  const w = world({ profile: ownProfile({ handle: null }) });
  mount();
  const input = await screen.findByRole("textbox", { name: "Nombre de usuario" });
  expect(document.body.textContent).toContain("una vez cada 30 días");
  const cases: [number, Record<string, unknown>, string][] = [
    [422, { code: "invalid_handle", reason: "length" }, "entre 3 y 30 caracteres"],
    [422, { code: "invalid_handle", reason: "format" }, "letras minúsculas, números, guion bajo y guion"],
    [422, { code: "invalid_handle", reason: "reserved" }, "Ese nombre está reservado"],
    [409, { code: "handle_taken" }, "ya está en uso"],
    [429, { code: "handle_change_too_soon", available_from: "2026-02-04T12:00:00Z" }, "Podrás cambiarlo el 4 de febrero de 2026"],
    [429, { code: "rate_limited", retry_after_s: 30 }, "demasiados intentos"],
  ];
  for (const [status, error, text] of cases) {
    w.fail = { "PUT /handle": [status, error] };
    fireEvent.change(input, { target: { value: "Ana_Fit" } });
    fireEvent.click(screen.getByRole("button", { name: "Guardar nombre de usuario" }));
    const alert = await waitFor(() => { const a = screen.getByText((_, el) => el?.getAttribute("role") === "alert" && el.textContent!.includes(text)); return a; });
    expect(alert).toBeTruthy();
    expect((input as HTMLInputElement).value).toBe("Ana_Fit");
    expect(input.getAttribute("aria-invalid")).toBe("true");
  }
  expect(screen.getByText((_, el) => el?.getAttribute("role") === "alert" && el.textContent!.includes("30 segundos"))).toBeTruthy();
  w.fail = {};
  fireEvent.click(screen.getByRole("button", { name: "Guardar nombre de usuario" }));
  await waitFor(() => expect(writes(w, "PUT", "/handle").at(-1)?.body).toEqual({ handle: "ana_fit" }));
  expect(await screen.findByText("@ana_fit", { selector: "p.community-muted" })).toBeTruthy();
});

test("visibility_controls_save_and_explain_the_gate", async () => {
  const w = world();
  mount();
  fireEvent.change(await screen.findByLabelText("Visibilidad de Biografía"), { target: { value: "friends" } });
  await waitFor(() => expect(writes(w, "PUT", "/profile")[0].body).toEqual({ visibility: { bio: "friends" } }));
  const fieldset = screen.getByLabelText("Visibilidad de Biografía").closest("fieldset")!;
  await waitFor(() => expect(within(fieldset).getByText("Guardado")).toBeTruthy());
  const select = screen.getByLabelText("Visibilidad de Nombre visible") as HTMLSelectElement;
  const option = within(select).getByRole("option", { name: /Público/ }) as HTMLOptionElement;
  expect(option.disabled).toBe(true);
  expect(option.textContent).toContain("no disponible");
  expect(document.body.textContent).toContain("La opción Público no está disponible todavía");
  expect(document.body.textContent).not.toMatch(/pronto|próximamente|a partir del/i);
  w.fail = { "PUT /profile": [422, { code: "public_profile_disabled" }] };
  fireEvent.change(select, { target: { value: "friends" } });
  expect(await screen.findByText(/perfiles públicos no están disponibles/)).toBeTruthy();
});

test("the_preview_shows_what_others_see", async () => {
  const w = world({ profile: ownProfile({ visibility: { display_name: "friends", bio: "private", streak: "private", weekly_sessions: "private" } }) });
  w.preview = (as) => as === "friend" ? { as, visible: true, profile: { display_name: "Ana", initials: "A" } } : { as, visible: false, profile: null };
  mount();
  const view = await screen.findByRole("heading", { name: "Vista previa" });
  const card = within(view.closest("section")!);
  expect(await card.findByText("Ana")).toBeTruthy();
  expect(card.getByText("A")).toBeTruthy();
  expect(card.queryByText(/Entreno/)).toBeNull();
  expect(card.getByText("Esto es exactamente lo que ve un amigo.")).toBeTruthy();
  fireEvent.click(card.getByRole("button", { name: "Como visitante" }));
  expect(await card.findByText("Nadie ve nada todavía.")).toBeTruthy();
  expect(card.getByText("Esto es exactamente lo que ve un visitante.")).toBeTruthy();
  expect(card.getByRole("button", { name: "Cambiar la visibilidad" })).toBeTruthy();
  expect(w.calls.some(c => c.url === "/api/community/profile/preview?as=public")).toBe(true);
});

test("adding_a_friend_explains_each_answer", async () => {
  const w = world();
  mount();
  const input = await screen.findByRole("textbox", { name: "Nombre de usuario de tu amigo" });
  const send = () => fireEvent.click(screen.getByRole("button", { name: "Enviar solicitud" }));
  const cases: [number, Record<string, unknown>, string][] = [
    [404, { code: "not_found" }, "No hemos podido enviar la solicitud"],
    [409, { code: "request_exists", id: "r1" }, "Ya has enviado una solicitud"],
    [409, { code: "already_friends" }, "Ya sois amigos"],
    [409, { code: "handle_required" }, "Necesitas un nombre de usuario propio"],
    [422, { code: "self_request" }, "No puedes enviarte una solicitud a ti mismo"],
    [429, { code: "rate_limited", scope: "daily", retry_after_s: 100 }, "demasiadas solicitudes"],
  ];
  for (const [status, error, text] of cases) {
    w.fail = { "POST /friend-requests": [status, error] };
    fireEvent.change(input, { target: { value: "Bea" } });
    send();
    await waitFor(() => expect(screen.getByText((_, el) => el?.getAttribute("role") === "alert" && el.textContent!.includes(text))).toBeTruthy());
    expect((input as HTMLInputElement).value).toBe("Bea");
    if (error.code === "handle_required") expect(screen.getByRole("button", { name: "Elegir mi nombre de usuario" })).toBeTruthy();
  }
  w.fail = {};
  send();
  expect(await screen.findByText("Solicitud enviada a @bea")).toBeTruthy();
  expect(writes(w, "POST", "/friend-requests").at(-1)?.body).toEqual({ handle: "bea" });
  expect(document.querySelectorAll('input[type="search"], [role="combobox"], [role="listbox"]')).toHaveLength(0);
});

test("requests_show_their_direction", async () => {
  world({ incoming: [{ id: "r1", from: { handle: "bea" }, created_at: "2026-12-09T10:00:00Z" }], outgoing: [{ id: "r2", to: { handle: "cris" }, created_at: "2026-12-10T10:00:00Z" }] });
  mount();
  const received = within((await screen.findByRole("heading", { name: "Solicitudes recibidas" })).closest("section")!);
  const sentList = within(screen.getByRole("heading", { name: "Solicitudes enviadas" }).closest("section")!);
  expect(received.getByText("@bea")).toBeTruthy();
  expect(received.getByRole("button", { name: /Aceptar/ })).toBeTruthy();
  expect(received.getByRole("button", { name: /Rechazar/ })).toBeTruthy();
  expect(received.queryByRole("button", { name: /Cancelar/ })).toBeNull();
  expect(sentList.getByText("@cris")).toBeTruthy();
  expect(sentList.getByRole("button", { name: "Cancelar solicitud a @cris" })).toBeTruthy();
  expect(sentList.queryByRole("button", { name: /Aceptar/ })).toBeNull();
  fireEvent.click(received.getByRole("button", { name: "Aceptar solicitud de @bea" }));
  const friends = within(screen.getByRole("heading", { name: "Amigos" }).closest("section")!);
  expect(await friends.findByText("No comparte datos")).toBeTruthy();
  await waitFor(() => expect(received.queryByText("@bea")).toBeNull());
});

test("removing_a_friend_asks_for_confirmation", async () => {
  const w = world({ friends: [bea] });
  mount();
  fireEvent.click(await screen.findByRole("button", { name: "Más acciones de @bea" }));
  fireEvent.click(screen.getByRole("button", { name: "Quitar amigo @bea" }));
  const sheet = within(screen.getByRole("dialog", { name: "Quitar a @bea" }));
  expect(sheet.getByText(/Dejaréis de ser amigos los dos/)).toBeTruthy();
  expect(sheet.getByText(/@bea no recibirá ningún aviso/)).toBeTruthy();
  expect(writes(w, "DELETE", "/friends/bea")).toHaveLength(0);
  fireEvent.click(sheet.getByRole("button", { name: "Cancelar" }));
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(writes(w, "DELETE", "/friends/bea")).toHaveLength(0);
  fireEvent.click(screen.getByRole("button", { name: "Quitar amigo @bea" }));
  fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Quitar amigo" }));
  expect(await screen.findByText("Aún no tienes amigos")).toBeTruthy();
  expect(writes(w, "DELETE", "/friends/bea")).toHaveLength(1);
});

test("a_friend_request_is_sent_by_handle", async () => {
  const w = world();
  const r = await community.sendRequest("bea");
  expect(w.calls[0]).toMatchObject({ method: "POST", url: "/api/community/friend-requests", body: { handle: "bea" } });
  expect(r).toMatchObject({ status: "pending", to: { handle: "bea" } });
  const lists = await community.requests();
  expect(lists.outgoing).toEqual([{ id: "r-new", handle: "bea", created_at: "2026-12-11T10:00:00Z" }]);
  vi.stubGlobal("fetch", vi.fn(() => reply({ incoming: [{ id: "r1", from: { handle: "ana", display_name: "Ana" }, created_at: "2026-12-11T10:00:00Z" }], outgoing: [] })));
  const incoming = await community.requests();
  expect(incoming.incoming).toEqual([{ id: "r1", handle: "ana", created_at: "2026-12-11T10:00:00Z" }]);
  vi.stubGlobal("fetch", vi.fn(() => reply({ id: "r", status: "pending", created_at: "2026-12-11T10:00:00Z" }, 201)));
  await expect(community.sendRequest("bea")).rejects.toMatchObject({ code: "unexpected_error" });
});

test("a_request_is_accepted_and_both_become_friends", async () => {
  const w = world({ incoming: [{ id: "r1", from: { handle: "bea" }, created_at: "2026-12-09T10:00:00Z" }] });
  mount();
  fireEvent.click(await screen.findByRole("button", { name: "Aceptar solicitud de @bea" }));
  expect(await screen.findByText("No comparte datos")).toBeTruthy();
  expect(w.calls.some(c => c.method === "POST" && c.url === "/api/community/friend-requests/r1/accept")).toBe(true);
  expect(screen.queryByRole("button", { name: /Aceptar/ })).toBeNull();
  expect(screen.getByText("No tienes solicitudes recibidas.")).toBeTruthy();
  expect(w.friends.map(f => f.handle)).toEqual(["bea"]);
});

test("a_sender_cancels_a_request", async () => {
  const w = world({ outgoing: [{ id: "r2", to: { handle: "cris" }, created_at: "2026-12-10T10:00:00Z" }], incoming: [{ id: "r9", from: { handle: "dani" }, created_at: "2026-12-10T10:00:00Z" }] });
  mount();
  fireEvent.click(await screen.findByRole("button", { name: "Cancelar solicitud a @cris" }));
  await waitFor(() => expect(screen.getByText("No tienes solicitudes enviadas.")).toBeTruthy());
  expect(w.calls.some(c => c.method === "DELETE" && c.url === "/api/community/friend-requests/r2")).toBe(true);
  w.gone = new Set(["r9"]);
  fireEvent.click(screen.getByRole("button", { name: "Aceptar solicitud de @dani" }));
  expect(await screen.findByText("Esta solicitud ya no está disponible.")).toBeTruthy();
  expect(document.body.textContent).not.toMatch(/cancel(ó|ada) por|rechaz(ó|ada) por/i);
});

test("a_friend_is_removed_for_both", async () => {
  const w = world({ friends: [bea] });
  mount();
  fireEvent.click(await screen.findByRole("button", { name: "Más acciones de @bea" }));
  fireEvent.click(screen.getByRole("button", { name: "Quitar amigo @bea" }));
  fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Quitar amigo" }));
  await waitFor(() => expect(screen.getByText("Aún no tienes amigos")).toBeTruthy());
  expect(w.calls.find(c => c.method === "DELETE")).toMatchObject({ url: "/api/community/friends/bea" });
  expect(w.calls.some(c => c.url.includes("notifications"))).toBe(false);
});

const cris = { handle: "cris", since: "2026-11-02T10:00:00Z", profile: {} };
const ana = (over: Record<string, unknown> = {}) => ({ handle: "ana", relation: "none", display_name: "Ana", initials: "A", streak_weeks: 4, ...over });

test("a_friend_sees_the_friends_fields", async () => {
  expect(readFileSync("contracts/community-api.md", "utf8")).toContain("GET /community/profiles/{handle}");
  const w = world({ profiles: { ana: [200, ana({ relation: "friend", sessions_this_week: 2 })] } });
  const seen = await community.profileOf("ana");
  expect(w.calls[0]).toMatchObject({ method: "GET", url: "/api/community/profiles/ana" });
  expect(seen).toEqual({ handle: "ana", relation: "friend", display_name: "Ana", initials: "A", streak_weeks: 4, sessions_this_week: 2 });
  expect("bio" in seen).toBe(false);
  for (const bad of [ana({ bio: 5 }), ana({ weight_kg: 70 }), ana({ relation: "stranger" }), ana({ streak_weeks: -1 })]) {
    vi.stubGlobal("fetch", vi.fn(() => reply(bad)));
    await expect(community.profileOf("ana")).rejects.toMatchObject({ code: "unexpected_error" });
  }
});

test("the_blocked_list_lets_the_member_unblock", async () => {
  const w = world({ blocks: [{ handle: "bea", created_at: "2026-12-02T10:00:00Z" }, { handle: "cris", created_at: "2026-12-01T10:00:00Z" }], friends: [cris] });
  mount();
  const list = within((await screen.findByText("Miembros bloqueados")).closest("section")!);
  expect(await list.findByText("@bea")).toBeTruthy();
  expect(list.getByText("@cris")).toBeTruthy();
  expect(list.getByText(/Desbloquear a alguien no restablece la amistad/)).toBeTruthy();
  expect(list.queryByText(/motivo|raz[oó]n|acoso|spam/i)).toBeNull();
  fireEvent.click(list.getByRole("button", { name: "Desbloquear a @bea" }));
  await waitFor(() => expect(list.queryByText("@bea")).toBeNull());
  expect(list.getByText("@cris")).toBeTruthy();
  expect(writes(w, "DELETE", "/blocks/bea")).toHaveLength(1);
  fireEvent.click(await screen.findByRole("button", { name: "Más acciones de @cris" }));
  fireEvent.click(screen.getByRole("button", { name: "Bloquear @cris" }));
  expect(within(screen.getByRole("dialog")).getByText(/Dejaréis de ser amigos, se cancelarán las solicitudes pendientes/)).toBeTruthy();
});


function assertModal(dialog: HTMLElement, opener: HTMLElement, initial: string) {
  expect(dialog.tagName).toBe("DIALOG");
  expect(document.activeElement).toBe(within(dialog).getByRole(initial === "Motivo del reporte" ? "combobox" : "button", { name: initial }));
  expect(dialog.getAttribute("aria-modal")).toBe("true");
  const controls = [...dialog.querySelectorAll<HTMLElement>("button:not(:disabled),select,textarea")];
  const first = controls[0], last = controls[controls.length - 1];
  last.focus();
  fireEvent.keyDown(last, { key: "Tab" });
  expect(document.activeElement).toBe(first);
  fireEvent.keyDown(first, { key: "Tab", shiftKey: true });
  expect(document.activeElement).toBe(last);
  fireEvent.keyDown(dialog, { key: "Escape" });
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(document.activeElement).toBe(opener);
}

test("the_block_sheet_explains_its_consequences", async () => {
  // The sheet is the shared Dialog since T05: its title wraps a long handle (finding F90fb).
  expect(readCss("app/ui/ui.css").rules(".ui-dialog-title")).toContainEqual(expect.objectContaining({ "overflow-wrap": "anywhere" }));
  const w = world({ friends: [bea] });
  mount();
  fireEvent.click(await screen.findByRole("button", { name: "Más acciones de @bea" }));
  const opener = screen.getByRole("button", { name: "Bloquear @bea" });
  fireEvent.click(opener);
  expect(screen.getByRole("dialog", { name: "Bloquear a @bea" }).querySelector(".ui-dialog-title")!.textContent).toBe("Bloquear a @bea");
  assertModal(screen.getByRole("dialog", { name: "Bloquear a @bea" }), opener, "Cancelar");
  fireEvent.click(opener);
  const sheet = within(screen.getByRole("dialog", { name: "Bloquear a @bea" }));
  expect(sheet.getByText(/Dejaréis de ser amigos, se cancelarán las solicitudes pendientes y ninguno verá el perfil del otro/)).toBeTruthy();
  expect(sheet.getByText(/Puedes deshacerlo desde Miembros bloqueados/)).toBeTruthy();
  expect(sheet.getByText(/@bea no recibirá ningún aviso/)).toBeTruthy();
  expect(writes(w, "PUT", "/blocks/bea")).toHaveLength(0);
  fireEvent.click(sheet.getByRole("button", { name: "Cancelar" }));
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(writes(w, "PUT", "/blocks/bea")).toHaveLength(0);
  fireEvent.click(screen.getByRole("button", { name: "Bloquear @bea" }));
  fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Bloquear" }));
  expect(await screen.findByText("Aún no tienes amigos")).toBeTruthy();
  expect(writes(w, "PUT", "/blocks/bea")).toHaveLength(1);
  expect(await screen.findByText("@bea")).toBeTruthy();
  cleanup();
  world({ profiles: { bea: [200, ana({ handle: "bea", display_name: "Bea Ruiz", relation: "friend" })] } });
  render(<PublicProfile handle="bea" />);
  const profileOpener = await screen.findByRole("button", { name: "Bloquear" });
  fireEvent.click(profileOpener);
  assertModal(screen.getByRole("dialog", { name: "Bloquear a @bea" }), profileOpener, "Cancelar");
});

test("a_report_is_filed", async () => {
  expect(readFileSync("contracts/community-api.md", "utf8")).toContain("POST /community/reports");
  const w = world({ friends: [bea] });
  const r = await community.report({ handle: "bea", reason: "harassment", note: "Mensajes ofensivos" });
  expect(w.calls[0]).toMatchObject({ method: "POST", url: "/api/community/reports", body: { handle: "bea", reason: "harassment", note: "Mensajes ofensivos" } });
  expect(r).toEqual({ id: "rep1" });
  vi.stubGlobal("fetch", vi.fn(() => reply({ id: "rep1", state: "open" }, 201)));
  await expect(community.report({ handle: "bea", reason: "spam" })).rejects.toMatchObject({ code: "unexpected_error" });
  world({ friends: [bea] });
  mount();
  fireEvent.click(await screen.findByRole("button", { name: "Más acciones de @bea" }));
  fireEvent.click(screen.getByRole("button", { name: "Reportar @bea" }));
  fireEvent.change(screen.getByLabelText("Nota del reporte"), { target: { value: "Mensajes ofensivos" } });
  fireEvent.click(screen.getByRole("button", { name: "Enviar reporte" }));
  const done = await screen.findByText("Hemos recibido tu reporte.");
  expect(done).toBeTruthy();
  expect(screen.getByRole("dialog").textContent).not.toMatch(/resuelto|revisado|acci[oó]n tomada|abierto/i);
});

test("the_report_sheet_collects_a_reason_and_confirms_generically", async () => {
  // The sheet is the shared Dialog since T05: its title wraps a long handle (finding F90fb).
  expect(readCss("app/ui/ui.css").rules(".ui-dialog-title")).toContainEqual(expect.objectContaining({ "overflow-wrap": "anywhere" }));
  const w = world({ friends: [bea] });
  mount();
  fireEvent.click(await screen.findByRole("button", { name: "Más acciones de @bea" }));
  const opener = screen.getByRole("button", { name: "Reportar @bea" });
  fireEvent.click(opener);
  expect(screen.getByRole("dialog", { name: "Reportar a @bea" }).querySelector(".ui-dialog-title")!.textContent).toBe("Reportar a @bea");
  assertModal(screen.getByRole("dialog", { name: "Reportar a @bea" }), opener, "Motivo del reporte");
  fireEvent.click(opener);
  const sheet = within(screen.getByRole("dialog", { name: "Reportar a @bea" }));
  const select = sheet.getByLabelText("Motivo del reporte") as HTMLSelectElement;
  expect([...select.options].map(o => o.value)).toEqual(["harassment", "impersonation", "inappropriate_content", "spam", "other"]);
  fireEvent.change(select, { target: { value: "spam" } });
  const note = sheet.getByLabelText("Nota del reporte") as HTMLTextAreaElement;
  expect(note.maxLength).toBe(500);
  fireEvent.change(note, { target: { value: "x".repeat(501) } });
  expect(note.value).toHaveLength(500);
  expect(sheet.getByText("500 de 500 caracteres")).toBeTruthy();
  fireEvent.change(note, { target: { value: "x".repeat(120) } });
  w.fail["POST /reports"] = [409, { code: "report_open", id: "r0" }];
  fireEvent.click(sheet.getByRole("button", { name: "Enviar reporte" }));
  expect(await sheet.findByText(/Ya tienes un reporte abierto/)).toBeTruthy();
  w.fail["POST /reports"] = [429, { code: "rate_limited", scope: "daily", retry_after_s: 3600 }];
  fireEvent.click(sheet.getByRole("button", { name: "Enviar reporte" }));
  expect(await sheet.findByText(/límite de reportes de hoy/)).toBeTruthy();
  delete w.fail["POST /reports"];
  fireEvent.click(sheet.getByRole("button", { name: "Enviar reporte" }));
  expect(await sheet.findByText("Hemos recibido tu reporte.")).toBeTruthy();
  const sent = w.calls.filter(c => c.method === "POST" && c.url === "/api/community/reports").pop()!;
  expect(sent.body).toEqual({ handle: "bea", reason: "spam", note: "x".repeat(120) });
  cleanup();
  world({ profiles: { bea: [200, ana({ handle: "bea", display_name: "Bea Ruiz", relation: "friend" })] } });
  render(<PublicProfile handle="bea" />);
  const profileOpener = await screen.findByRole("button", { name: "Reportar" });
  fireEvent.click(profileOpener);
  assertModal(screen.getByRole("dialog", { name: "Reportar a @bea" }), profileOpener, "Motivo del reporte");
});

test("a_friend_row_keeps_its_handle_and_avatar", async () => {
  world({ friends: [{ handle: "agente_cv1", since: "2026-11-01T10:00:00Z", profile: { display_name: "Agente CV", initials: "AC", streak_weeks: 2 } }] });
  mount();
  const more = await screen.findByRole("button", { name: "Más acciones de @agente_cv1" });
  const row = more.closest("li")!;
  expect(row.classList.contains("community-friend")).toBe(true);
  const handles = [...row.querySelectorAll(".community-handle")];
  expect(handles).toHaveLength(1);
  expect(handles[0].textContent).toBe("@agente_cv1");
  expect(row.querySelector(".community-avatar")!.textContent).toBe("AC");
  expect(screen.getAllByRole("button", { name: /Más acciones/ })).toHaveLength(1);
  for (const name of ["Quitar amigo @agente_cv1", "Bloquear @agente_cv1", "Reportar @agente_cv1"]) expect(screen.queryByRole("button", { name })).toBeNull();
  fireEvent.click(more);
  const group = within(row.querySelector<HTMLElement>('[role="group"]')!);
  for (const name of ["Quitar amigo @agente_cv1", "Bloquear @agente_cv1", "Reportar @agente_cv1"]) expect(group.getByRole("button", { name })).toBeTruthy();
  const css = readCss("app/community/community.css");
  expect(css.rules(".community-friend .community-handle")).toContainEqual(expect.objectContaining({ "white-space": "nowrap", "overflow-wrap": "normal" }));
  expect(css.rules(".community-friend .community-avatar")).toContainEqual(expect.objectContaining({ flex: "none", width: "40px" }));
  expect(css.rules(".community-screen .community-friend .community-more")).toContainEqual(expect.objectContaining({ "min-width": "44px", "min-height": "44px" }));
  expect(css.rules(".community-friend .community-avatar")).toContainEqual(expect.objectContaining({ display: "flex", "align-items": "center", "justify-content": "center" }));
  expect(handles[0].getAttribute("title")).toBe("@agente_cv1");
  cleanup();
  world({ friends: [{ handle: "c91_d2392", since: "2026-11-01T10:00:00Z", profile: {} }] });
  mount();
  const bare = (await screen.findByRole("button", { name: "Más acciones de @c91_d2392" })).closest("li")!;
  expect(bare.querySelectorAll(".community-handle")).toHaveLength(1);
  expect(bare.querySelector("strong.community-handle")!.getAttribute("title")).toBe("@c91_d2392");
  expect(bare.querySelector(".community-avatar")!.textContent).toBe("C");
});

test("the_public_page_shows_the_projection", async () => {
  const w = world({ profiles: { ana: [200, ana()] } });
  render(<PublicProfile handle="ana" />);
  expect(await screen.findByRole("heading", { name: "Ana" })).toBeTruthy();
  expect(screen.getByText("4 semanas de racha")).toBeTruthy();
  expect(screen.getByText("A")).toBeTruthy();
  expect(document.body.textContent).not.toMatch(/peso|cintura|calor[ií]as|medidas|sesiones esta semana/i);
  expect(await screen.findByRole("button", { name: "Añadir amigo" })).toBeTruthy();
  expect(screen.getByRole("button", { name: "Bloquear" })).toBeTruthy();
  expect(screen.getByRole("button", { name: "Reportar" })).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Añadir amigo" }));
  expect(await screen.findByText("Solicitud enviada a @ana")).toBeTruthy();
  expect(w.calls.some(c => c.method === "POST" && c.url === "/api/community/friend-requests")).toBe(true);
  cleanup();
  world({ profiles: { ana: [200, ana()] }, signedIn: false });
  render(<PublicProfile handle="ana" />);
  expect(await screen.findByText(/Inicia sesión para enviarle una solicitud/)).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Añadir amigo" })).toBeNull();
  expect(screen.queryByRole("button", { name: "Bloquear" })).toBeNull();
  expect(screen.queryByRole("button", { name: "Reportar" })).toBeNull();
});

test("every_unavailable_profile_shows_the_same_page", async () => {
  const pages: string[] = [];
  for (const handle of ["nadie", "privado", "bloqueado"]) {
    world({ profiles: {} });
    const { container } = render(<PublicProfile handle={handle} />);
    expect(await screen.findByRole("heading", { name: "Este perfil no está disponible" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Volver al inicio" })).toBeTruthy();
    pages.push(container.innerHTML);
    cleanup();
  }
  expect(new Set(pages).size).toBe(1);
  expect(pages[0]).not.toMatch(/nadie|privado|bloqueado|no existe|bloque/i);
});

test("the_public_page_is_noindex", async () => {
  expect(publicMetadata.robots).toEqual({ index: false, follow: false });
  const element = await PublicProfilePage({ params: Promise.resolve({ handle: "ana" }) });
  expect((element.props as { handle: string }).handle).toBe("ana");
  const rules = await nextConfig.headers!();
  expect(rules).toEqual([{ source: "/u/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] }]);
  const files = readdirSync("app");
  expect(files.filter(f => /^(sitemap|robots)\./.test(f))).toEqual([]);
  expect(existsSync("public/sitemap.xml")).toBe(false);
});

test("comunidad_works_at_every_width_and_theme", () => {
  const css = readCss("app/community/community.css");
  expect(css.colors()).toEqual([]);
  expect(css.atRules.some((query) => query.startsWith("@media (min-width: 768px)"))).toBe(true);
  // Controls are the shared ones (DSN-R04): 44 px through --control-height, and the global 2 px focus
  // ring at a 3 px offset, which community.css no longer overrides.
  const shared = readCss("app/ui/ui.css");
  expect(shared.rules(".ui-button", { media: null })).toContainEqual(expect.objectContaining({ "min-height": "var(--control-height)" }));
  expect(readCss("app/design/scale.css").rules(":root")).toContainEqual(expect.objectContaining({ "--control-height": "44px" }));
  expect(css.declarations.filter((declaration) => declaration.prop.startsWith("outline"))).toEqual([]);
  expect(readCss("app/design/base.css").rules(":focus-visible", { match: "exact" })).toContainEqual(expect.objectContaining({ outline: "2px solid var(--focus-ring)", "outline-offset": "3px" }));
  for (const length of css.lengths(["width"]).filter((item) => item.unit === "px")) expect(length.number).toBeLessThanOrEqual(390);
  for (const length of css.lengths(["min-width"], { places: ["declaration"] }).filter((item) => item.unit === "px")) expect(length.number).toBeLessThanOrEqual(390);
  expect(css.rules(".community-public main")).toContainEqual(expect.objectContaining({ "min-width": "0" }));
  // The sheets are the shared Dialog (finding F90fb): no dialog style is left here; the shared one
  // has the scrim, the bottom sheet on mobile and a surface that scrolls within the viewport.
  expect(css.uses(".community-sheet")).toBe(false);
  expect(css.list.flatMap((rule) => rule.selectors).filter((selector) => selector.includes("::backdrop"))).toEqual([]);
  expect(shared.rules(".ui-dialog::backdrop")).toContainEqual(expect.objectContaining({ background: "var(--scrim)" }));
  expect(shared.rules(".ui-dialog", { media: "(max-width: 767px)" })).toContainEqual(expect.objectContaining({ position: "fixed", inset: "auto 0 0 0" }));
  expect(shared.rules(".ui-dialog-surface", { media: null })).toContainEqual(expect.objectContaining({ "overflow-y": "auto" }));
  for (const media of ["(max-width: 767px)", "(min-width: 768px)"]) expect(shared.rules(".ui-dialog-surface", { media }).some((props) => /dvh/.test(props["max-height"] ?? "")), media).toBe(true);
  expect(css.rules(".community-screen .community-list li.community-friend")).toContainEqual(expect.objectContaining({ display: "grid" }));
  expect(css.rules(".community-friend .community-handle")).toContainEqual(expect.objectContaining({ "word-break": "keep-all" }));
  expect(css.rules(".community-handle", { match: "mentions" })).not.toContainEqual(expect.objectContaining({ "overflow-wrap": "anywhere" }));
  expect(css.rules(".community-list .community-handle")).toContainEqual(expect.objectContaining({ "min-width": "0", "white-space": "nowrap", overflow: "hidden", "text-overflow": "ellipsis" }));
  expect(shared.rules(".ui-dialog-title")).toContainEqual(expect.objectContaining({ "overflow-wrap": "anywhere" }));
  expect(css.rules(".community-list li > div", { match: "exact" })).toContainEqual({ "overflow-wrap": "anywhere" });
  expect(css.rules(".community-screen .community-list li.community-request > div")).toContainEqual(expect.objectContaining({ flex: "1 1 12rem", "min-width": "min(12rem, 100%)" }));
  expect(css.rules(".community-list .community-date")).toContainEqual(expect.objectContaining({ "white-space": "nowrap" }));
  const { container } = render(<Blocked items={[{ handle: "bea", created_at: "2026-12-02T10:00:00Z" }]} onChanged={() => {}} />);
  expect([...container.querySelectorAll("button")].map((button) => button.className)).toEqual(["ui-button ui-button--secondary"]);
  expect(container.querySelector("li")!.classList.contains("community-friend")).toBe(false);
  expect(container.querySelector("li strong")!.className).toBe("community-handle");
  expect(container.querySelector("li strong")!.getAttribute("title")).toBe("@bea");
  const short = render(<Requests incoming={[{ id: "r0", handle: "rq_corto", created_at: "2026-12-12T10:00:00Z" }]} outgoing={[]} onChanged={() => {}} />);
  expect(short.container.querySelector("li")!.classList.contains("community-request")).toBe(true);
  const requestButtons = [...short.container.querySelectorAll("button")];
  expect(requestButtons).toHaveLength(2);
  for (const button of requestButtons) expect(button.classList.contains("ui-button"), button.textContent!).toBe(true);
  expect(short.container.querySelector("li .community-date")!.textContent).toMatch(/^Recibida el /);
  expect(short.container.querySelector("li strong")!.textContent).toBe("@rq_corto");
  short.unmount();
  const long = { id: "r1", handle: "c91_d2392", created_at: "2026-12-02T10:00:00Z" };
  const asked = render(<Requests incoming={[long]} outgoing={[{ ...long, id: "r2" }]} onChanged={() => {}} />);
  const strongs = [...asked.container.querySelectorAll("li strong")];
  expect(strongs).toHaveLength(2);
  for (const s of strongs) { expect(s.className).toBe("community-handle"); expect(s.getAttribute("title")).toBe("@c91_d2392"); expect(s.textContent).toBe("@c91_d2392"); }
});

test("a_member_sees_their_own_public_page_without_a_biography", async () => {
  world({ profiles: { ana: [200, { handle: "ana", relation: "self", display_name: "Ana", initials: "A", bio: null, streak_weeks: 4 }] } });
  render(<PublicProfile handle="ana" />);
  expect(await screen.findByRole("heading", { name: "Ana" })).toBeTruthy();
  expect(screen.getByText("A")).toBeTruthy();
  expect(screen.getByText("4 semanas de racha")).toBeTruthy();
  expect(screen.queryByText("No se ha podido cargar el perfil")).toBeNull();
  expect(screen.queryByRole("alert")).toBeNull();
});

test("comunidad_row_layout_contract_is_pinned", () => {
  const css = readCss("app/community/community.css");
  const rule = (selector: string) => Object.assign({}, ...css.rules(selector, { media: null, match: "exact" })) as Record<string, string>;
  expect(rule(".community-list .community-handle")).toMatchObject({ "min-width": "0", "overflow-wrap": "normal", "white-space": "nowrap", overflow: "hidden", "text-overflow": "ellipsis" });
  expect(rule(".community-list .community-date")).toMatchObject({ "white-space": "nowrap" });
  expect(rule(".community-screen .community-list li.community-request > div")).toMatchObject({ flex: "1 1 12rem", "min-width": "min(12rem, 100%)" });
  expect(rule(".community-avatar")).toMatchObject({ display: "inline-flex", "align-items": "center", "justify-content": "center" });
  expect(rule(".community-friend .community-avatar")).toMatchObject({ display: "flex", "align-items": "center", "justify-content": "center" });
  const { container } = render(<Requests incoming={[{ id: "r9", handle: "rq_corto", created_at: "2026-12-12T10:00:00Z" }]} outgoing={[]} onChanged={() => {}} />);
  expect(container.querySelector("li")!.classList.contains("community-request")).toBe(true);
  expect(container.querySelector("li strong")!.className).toBe("community-handle");
  expect(container.querySelector("li .community-date")).not.toBeNull();
});
