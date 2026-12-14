import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { createHash } from "node:crypto";
import { afterEach, expect, test, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import Ajustes from "../app/app/ajustes/page";
import { Collaboration } from "../app/collaboration/Collaboration";
import { ProGuard } from "../app/professional/ProGuard";
import { ProShell } from "../app/professional/ProShell";
import { Clients } from "../app/professional/Clients";
import { ReceivedInvitations } from "../app/professional/ReceivedInvitations";
import { InvitationPage } from "../app/collaboration/InvitationPage";
import { collaboration, CollaborationError } from "../app/collaboration/api";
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

// ---------------------------------------------------------------- T02: consent section and invitation page

const nav = vi.hoisted(() => { const replace = vi.fn(), refresh = vi.fn(), push = vi.fn(); return { path: "/app/ajustes", replace, refresh, router: { push, replace, refresh } }; });
vi.mock("next/navigation", () => ({ usePathname: () => nav.path, useRouter: () => nav.router }));

type Reply = { status?: number; body: unknown } | ((body: unknown) => { status?: number; body: unknown });
type Call = { method: string; path: string; body: unknown; csrf: string | null };
let calls: Call[] = [];
function api(routes: Record<string, Reply>) {
  calls = [];
  vi.stubGlobal("fetch", vi.fn(async (input: string, init: RequestInit = {}) => {
    const method = init.method ?? "GET";
    const body = init.body ? JSON.parse(String(init.body)) : undefined;
    calls.push({ method, path: input, body, csrf: (init.headers as Record<string, string> | undefined)?.["X-CSRF-Token"] ?? null });
    const route = routes[`${method} ${input.replace(/\?.*$/, "")}`];
    if (!route) return new Response(JSON.stringify({ error: { code: "not_found" } }), { status: 404 });
    const reply = typeof route === "function" ? route(body) : route;
    return new Response(JSON.stringify(reply.body), { status: reply.status ?? 200 });
  }));
}
afterEach(() => { vi.unstubAllGlobals(); cleanup(); nav.path = "/app/ajustes"; nav.replace.mockClear(); });

const at = (day: number) => `2026-12-${String(day).padStart(2, "0")}T12:00:00Z`;
const invitation = (over: Record<string, unknown> = {}) => ({ id: "i1", email: "ana.coach@example.com", scopes: ["training", "progress"], status: "pending", expires_at: at(21), created_at: at(14), ...over });
const relation = (over: Record<string, unknown> = {}) => ({ id: "r1", professional: { name: "Pablo Mena", specialty: "trainer" }, scopes: ["training", "progress"], status: "active", started_at: at(5), ended_at: null, ended_by: null, ...over });
const events = [
  { id: "e3", at: at(11), kind: "read", professional: { name: "Pablo Mena" }, scope: "training" },
  { id: "e2", at: at(6), kind: "grants_changed", professional: { name: "Pablo Mena" }, scope: "progress" },
  { id: "e1", at: at(5), kind: "invitation_accepted", professional: { name: "Pablo Mena" }, scope: null },
];
const member = (extra: Record<string, Reply> = {}) => ({
  "GET /api/collaboration/invitations": { body: { items: [invitation(), invitation({ id: "i2", email: "pablo@example.com", status: "accepted" }), invitation({ id: "i3", email: "rosa@example.com", status: "expired", expires_at: at(1) })] } },
  "GET /api/collaboration/relations": { body: { items: [relation()] } },
  "GET /api/collaboration/audit": { body: { items: events, next: null } },
  ...extra,
});

test("the_vendored_professional_contract_matches_its_lock_entry", () => {
  const lock = readFileSync("contracts.lock", "utf8");
  const sha = createHash("sha256").update(readFileSync("contracts/professional-api.md")).digest("hex");
  expect(sha).toBe("bf390a1efdedcfef7f2de47c1b7503ab80639bcd4cec34fb1096b2e24a1d6590");
  expect(lock).toContain("professional-api.md:\n    revision: 0153e45028cd06ca91dd3faa0d20187c9ac0e0d0\n    sha256: " + sha);
});

test("the_member_invites_a_professional_with_scopes", async () => {
  const created = invitation();
  api({ "POST /api/collaboration/invitations": { status: 201, body: created }, "GET /api/collaboration/invitations": { body: { items: [created] } } });
  document.cookie = "fitos_csrf=token-1";
  const sent = await collaboration.invite("ana.coach@example.com", ["training", "progress"]);
  expect(calls[0]).toMatchObject({ method: "POST", path: "/api/collaboration/invitations", body: { email: "ana.coach@example.com", scopes: ["training", "progress"] }, csrf: "token-1" });
  expect(sent).toMatchObject({ status: "pending", scopes: ["training", "progress"] });
  expect(Date.parse(sent.expires_at) - Date.parse(sent.created_at)).toBe(7 * 24 * 3600 * 1000);
  expect((await collaboration.invitations()).map((i) => i.id)).toEqual([sent.id]);
  api({ "POST /api/collaboration/invitations": { status: 201, body: { ...created, scopes: ["recipes"] } } });
  await expect(collaboration.invite("ana.coach@example.com", ["training"])).rejects.toMatchObject({ code: "unexpected_error" });
  api({ "POST /api/collaboration/invitations": { status: 422, body: { error: { code: "invalid_invitation", field: "scopes" } } } });
  await expect(collaboration.invite("a@b.co", [])).rejects.toMatchObject({ code: "invalid_invitation", status: 422, field: "scopes" });
});

test("a_professional_account_is_created_from_an_invitation_link", async () => {
  api({
    "GET /api/pro/invitations/by-token/tok%201": { body: { status: "pending", member_name: "Elena", scopes: ["training"], expires_at: at(21), invited_email: "coach@example.com", account_exists: false } },
    "POST /api/pro/signup": { status: 201, body: { professional: { name: "Coach", email: "coach@example.com", specialty: "trainer", email_verified: true } } },
  });
  const found = await collaboration.lookup("tok 1");
  expect(found.account_exists).toBe(false);
  await collaboration.signup({ token: "tok 1", name: "Coach", password: "a-long-password-1", specialty: "trainer" });
  expect(calls[1]).toMatchObject({ method: "POST", path: "/api/pro/signup", body: { token: "tok 1", name: "Coach", password: "a-long-password-1", specialty: "trainer" } });
  expect(calls.some((c) => c.path.includes("/accept"))).toBe(false);
  api({ "POST /api/pro/signup": { status: 404, body: { error: { code: "not_found" } } } });
  await expect(collaboration.signup({ token: "x", name: "C", password: "p", specialty: "trainer" })).rejects.toBeInstanceOf(CollaborationError);
});

test("accepting_creates_an_active_relation_with_the_invited_grants", async () => {
  api({
    "POST /api/pro/invitations/i1/accept": { body: relation({ id: "r9" }) },
    "GET /api/collaboration/relations": { body: { items: [relation({ id: "r9" })] } },
    "GET /api/collaboration/invitations": { body: { items: [invitation({ status: "accepted" })] } },
  });
  const accepted = await collaboration.accept("i1");
  expect(calls[0]).toMatchObject({ method: "POST", path: "/api/pro/invitations/i1/accept", body: {} });
  expect(accepted).toMatchObject({ status: "active", scopes: ["training", "progress"] });
  expect((await collaboration.relations()).map((r) => [r.id, r.status, r.scopes])).toEqual([["r9", "active", ["training", "progress"]]]);
  expect((await collaboration.invitations())[0].status).toBe("accepted");
  await collaboration.accept("i1", true);
  expect(calls.at(-1)?.body).toEqual({ link_account: true });
});

test("the_member_lists_their_audit_events", async () => {
  api({ "GET /api/collaboration/audit": { body: { items: events, next: "c2" } } });
  const page = await collaboration.audit();
  expect(page.items.map((e) => e.id)).toEqual(["e3", "e2", "e1"]);
  expect(page.items[0]).toMatchObject({ professional: { name: "Pablo Mena" }, scope: "training", kind: "read" });
  expect(page.next).toBe("c2");
  await collaboration.audit("c2");
  expect(calls[1].path).toBe("/api/collaboration/audit?cursor=c2");
  api({ "GET /api/collaboration/audit": { body: { items: [{ ...events[0], weight: 78.4 }], next: null } } });
  await expect(collaboration.audit()).rejects.toMatchObject({ code: "unexpected_error" });
});

test("ajustes_offers_the_invite_form_and_the_relations", async () => {
  api(member());
  render(<Collaboration />);
  expect(await screen.findByRole("heading", { name: "Invitar a un profesional" })).toBeTruthy();
  expect(screen.getByLabelText("Correo del profesional")).toBeTruthy();
  const boxes = screen.getAllByRole("checkbox") as HTMLInputElement[];
  expect(boxes).toHaveLength(3);
  expect(boxes.every((b) => !b.checked)).toBe(true);
  const list = within(screen.getByRole("heading", { name: "Invitaciones" }).closest("section")!);
  expect(list.getAllByRole("listitem")).toHaveLength(3);
  for (const text of ["ana.coach@example.com", "Pendiente", "Caduca el 21/12/2026", "Aceptada", "Caducada", "Caducó el 01/12/2026"]) expect(list.getByText(new RegExp(text.replace(/\//g, "\\/")))).toBeTruthy();
  expect(screen.getByRole("heading", { name: "Profesionales con acceso" })).toBeTruthy();
  const audit = within(screen.getByRole("heading", { name: "Registro de accesos" }).closest("section")!);
  expect(audit.getAllByRole("listitem")).toHaveLength(3);
  expect(audit.getByText("Pablo Mena consultó Entreno")).toBeTruthy();
});

test("the_member_invites_from_ajustes", async () => {
  api(member({ "POST /api/collaboration/invitations": { status: 201, body: invitation({ id: "i9", email: "elena@example.com", scopes: ["training", "progress"] }) } }));
  render(<Collaboration />);
  const email = (await screen.findByLabelText("Correo del profesional")) as HTMLInputElement;
  fireEvent.change(email, { target: { value: "elena@example.com" } });
  fireEvent.click(screen.getByRole("button", { name: "Enviar invitación" }));
  expect(await screen.findByText("Elige al menos un ámbito para compartir.")).toBeTruthy();
  expect(calls.some((c) => c.method === "POST")).toBe(false);
  fireEvent.click(screen.getByLabelText(/Entreno/));
  fireEvent.click(screen.getByLabelText(/Progreso/));
  fireEvent.click(screen.getByRole("button", { name: "Enviar invitación" }));
  expect(await screen.findByText("Invitación enviada a elena@example.com. Caduca el 21/12/2026.")).toBeTruthy();
  expect(calls.find((c) => c.method === "POST")?.body).toEqual({ email: "elena@example.com", scopes: ["training", "progress"] });
  expect(screen.getByText("elena@example.com")).toBeTruthy();
  expect(email.value).toBe("");
  expect((screen.getAllByRole("checkbox") as HTMLInputElement[]).every((b) => !b.checked)).toBe(true);
});

test("revoking_asks_for_confirmation_and_says_what_happens", async () => {
  api(member({ "POST /api/collaboration/relations/r1/revoke": { body: relation({ status: "ended", ended_at: at(14), ended_by: "member" }) } }));
  render(<Collaboration />);
  fireEvent.click(await screen.findByRole("button", { name: "Retirar acceso a Pablo Mena" }));
  const dialog = screen.getByRole("alertdialog");
  expect(within(dialog).getByText(/dejará de ver tus datos ahora mismo y no conservará ninguna copia/)).toBeTruthy();
  fireEvent.click(within(dialog).getByRole("button", { name: "Cancelar" }));
  expect(screen.queryByRole("alertdialog")).toBeNull();
  expect(calls.some((c) => c.method === "POST")).toBe(false);
  expect(screen.getByText("Activo")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Retirar acceso a Pablo Mena" }));
  fireEvent.click(within(screen.getByRole("alertdialog")).getByRole("button", { name: "Retirar acceso" }));
  expect(await screen.findByText("Finalizado")).toBeTruthy();
  expect(calls.filter((c) => c.method === "POST")).toHaveLength(1);
  expect(screen.queryByRole("button", { name: "Retirar acceso a Pablo Mena" })).toBeNull();
  expect(screen.getByText("El acceso de Pablo Mena ha finalizado.")).toBeTruthy();
});

test("the_collaboration_section_is_hidden_while_the_flag_is_off", async () => {
  api({ "GET /api/collaboration/audit": { status: 404, body: { error: { code: "not_found" } } } });
  const off = render(<Ajustes />);
  await waitFor(() => expect(calls).toHaveLength(1));
  expect(screen.queryByText("Colaboración profesional")).toBeNull();
  expect(screen.getAllByRole("link")).toHaveLength(4);
  off.unmount();
  api(member());
  render(<Ajustes />);
  const row = await screen.findByText("Colaboración profesional");
  expect(row.closest("a")?.getAttribute("href")).toBe("/app/ajustes/colaboracion");
  cleanup();
  api({ "GET /api/collaboration/invitations": { status: 404, body: { error: { code: "not_found" } } }, "GET /api/collaboration/relations": { status: 404, body: { error: { code: "not_found" } } }, "GET /api/collaboration/audit": { status: 404, body: { error: { code: "not_found" } } } });
  render(<Collaboration />);
  expect(await screen.findByText("Esta sección no está disponible.")).toBeTruthy();
  expect(screen.queryByLabelText("Correo del profesional")).toBeNull();
});

const lookup = (over: Record<string, unknown> = {}) => ({ id: "i1", status: "pending", member_name: "Elena", scopes: ["training", "progress"], expires_at: at(21), invited_email: "coach@example.com", account_exists: false, ...over });
const route = (body: unknown, me: Reply = { status: 401, body: { error: { code: "unauthenticated" } } }) => ({ "GET /api/pro/invitations/by-token/t": { body }, "GET /api/pro/me": me });

test("the_invitation_page_handles_every_state", async () => {
  api(route(lookup()));
  const valid = render(<InvitationPage token="t" />);
  expect(await screen.findByText(/Elena te invita/)).toBeTruthy();
  expect(screen.getByText("Entreno")).toBeTruthy();
  expect(screen.getByText("Progreso")).toBeTruthy();
  expect(screen.queryByText("Nutrición")).toBeNull();
  expect(screen.getByRole("button", { name: "Crear cuenta profesional" })).toBeTruthy();
  valid.unmount();
  for (const status of ["expired", "revoked"]) {
    api(route(lookup({ status })));
    const closed = render(<InvitationPage token="t" />);
    expect(await screen.findByText(/La invitación ya no está disponible/)).toBeTruthy();
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByLabelText("Contraseña")).toBeNull();
    closed.unmount();
  }
  api(route(lookup({ account_exists: true }), { body: { name: "Otro", email: "otro@example.com", specialty: "trainer" } }));
  render(<InvitationPage token="t" />);
  expect(await screen.findByText("Esta invitación es para otro correo")).toBeTruthy();
  expect(screen.getByRole("button", { name: "Vincular y aceptar" })).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Vincular y aceptar" }));
  await waitFor(() => expect(calls.some((c) => c.path === "/api/pro/invitations/i1/accept")).toBe(true));
  expect(calls.find((c) => c.path.endsWith("/accept"))?.body).toEqual({ link_account: true });
});

test("the_invitation_page_signs_up_and_accepts", async () => {
  let signedUp = false;
  api({
    "GET /api/pro/invitations/by-token/t": { body: lookup({ id: undefined }) },
    "GET /api/pro/me": () => (signedUp ? { body: { name: "Coach", email: "coach@example.com", specialty: "trainer" } } : { status: 401, body: { error: { code: "unauthenticated" } } }),
    "POST /api/pro/signup": () => { signedUp = true; return { status: 201, body: { name: "Coach" } }; },
    "GET /api/pro/invitations": { body: { items: [{ id: "i7", member_name: "Elena", scopes: ["training", "progress"], status: "pending", expires_at: at(21) }] } },
    "POST /api/pro/invitations/i7/accept": { body: relation() },
  });
  render(<InvitationPage token="t" />);
  fireEvent.change(await screen.findByLabelText("Nombre"), { target: { value: "Coach" } });
  fireEvent.change(screen.getByLabelText("Contraseña"), { target: { value: "a-long-password-1" } });
  fireEvent.change(screen.getByLabelText("Especialidad"), { target: { value: "nutritionist" } });
  fireEvent.click(screen.getByRole("button", { name: "Crear cuenta profesional" }));
  fireEvent.click(await screen.findByRole("button", { name: "Aceptar invitación" }));
  expect(await screen.findByText("Invitación aceptada")).toBeTruthy();
  expect(calls.find((c) => c.path === "/api/pro/signup")?.body).toEqual({ token: "t", name: "Coach", password: "a-long-password-1", specialty: "nutritionist" });
  expect(screen.getByRole("link", { name: "Ir a Clientes" }).getAttribute("href")).toBe("/pro/clientes");
});

// ---------------------------------------------------------------- T03: professional shell

const client = (name: string, over: Record<string, unknown> = {}) => ({ id: name.toLowerCase().replace(/\W+/g, "-"), name, scopes: ["training", "progress"], status: "active", started_at: at(3), ended_at: null, ...over });
const ana = client("Ana Ruiz"), luis = client("Luis Gil", { scopes: ["nutrition"] }), eva = client("Eva Mora", { status: "ended", ended_at: at(9) });
// One handler answers both statuses and the name filter like the backend does.
function proClients(rows: Record<string, unknown>[], activeCount?: number) {
  const base = { "GET /api/pro/me": { body: { name: "Pablo Mena", email: "pablo@example.com", specialty: "trainer" } } };
  vi.stubGlobal("fetch", vi.fn(async (input: string, init: RequestInit = {}) => {
    const url = new URL(input, "http://x");
    calls.push({ method: init.method ?? "GET", path: input, body: undefined, csrf: null });
    if (url.pathname === "/api/pro/me") return new Response(JSON.stringify(base["GET /api/pro/me"].body));
    if (url.pathname === "/api/pro/clients") {
      const status = url.searchParams.get("status"), q = (url.searchParams.get("q") ?? "").toLowerCase();
      const items = rows.filter((r) => r.status === status && String(r.name).toLowerCase().includes(q));
      return new Response(JSON.stringify({ items, active_count: activeCount ?? rows.filter((r) => r.status === "active").length, limit: 20 }));
    }
    return new Response(JSON.stringify({ error: { code: "not_found" } }), { status: 404 });
  }));
  calls = [];
}

test("the_professional_lists_clients_and_searches_by_name", async () => {
  proClients([ana, luis, eva]);
  const names = async (status: "active" | "ended", q = "") => (await collaboration.clients(status, q)).items.map((c) => c.name);
  expect(await names("active")).toEqual(["Ana Ruiz", "Luis Gil"]);
  expect(await names("active", "ana")).toEqual(["Ana Ruiz"]);
  expect(await names("ended")).toEqual(["Eva Mora"]);
  expect(calls.map((c) => c.path)).toEqual(["/api/pro/clients?status=active", "/api/pro/clients?status=active&q=ana", "/api/pro/clients?status=ended"]);
  const row = (await collaboration.clients("active")).items[0];
  expect(Object.keys(row).sort()).toEqual(["ended_at", "id", "name", "scopes", "started_at", "status"]);
  // A row that leaks an email, a handle or a health value is refused.
  for (const leak of [{ email: "ana@example.com" }, { handle: "ana_r" }, { weight: 61 }]) {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ items: [{ ...ana, ...leak }], active_count: 1, limit: 20 }))));
    await expect(collaboration.clients("active")).rejects.toMatchObject({ code: "unexpected_error" });
  }
  // Rendered: each row shows the name, the scopes and the start, and no email.
  proClients([ana, luis, eva]);
  render(<Clients />);
  const ananRow = (await screen.findByText("Ana Ruiz")).closest("li")!;
  expect(within(ananRow).getByText("Entreno")).toBeTruthy();
  expect(within(ananRow).getByText("Progreso")).toBeTruthy();
  expect(ananRow.textContent).toContain("03/12/2026");
  expect(document.body.textContent).not.toContain("@");
});

test("the_professional_shell_has_three_tabs_and_no_member_navigation", async () => {
  nav.path = "/pro/clientes";
  proClients([]);
  render(<ProGuard><ProShell><p>Contenido</p></ProShell></ProGuard>);
  expect(await screen.findByText("Contenido")).toBeTruthy();
  for (const label of ["Navegación profesional lateral", "Navegación profesional compacta", "Navegación profesional inferior"]) {
    const links = within(screen.getByRole("navigation", { name: label })).getAllByRole("link");
    expect(links.map((a) => a.getAttribute("aria-label") ?? a.textContent)).toEqual(["Clientes", "Invitaciones", "Perfil"]);
    expect(links[0].getAttribute("aria-current")).toBe("page");
  }
  for (const member of ["Hoy", "Entreno", "Progreso", "Nutrición", "Asistente", "Comunidad"]) expect(screen.queryByRole("link", { name: member })).toBeNull();
  expect(screen.queryByRole("navigation", { name: "Navegación lateral" })).toBeNull();
  expect(screen.queryByRole("navigation", { name: "Navegación inferior" })).toBeNull();
  expect(nav.replace).not.toHaveBeenCalled();
  // A member session is redirected to the app and sees no professional content.
  cleanup();
  vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ error: { code: "not_a_professional" } }), { status: 403 })));
  render(<ProGuard><ProShell><p>Contenido</p></ProShell></ProGuard>);
  await waitFor(() => expect(nav.replace).toHaveBeenCalledWith("/app/hoy"));
  expect(screen.queryByText("Contenido")).toBeNull();
  // No session goes to the login with the screen as next.
  cleanup();
  vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ error: { code: "unauthenticated" } }), { status: 401 })));
  render(<ProGuard><ProShell><p>Contenido</p></ProShell></ProGuard>);
  await waitFor(() => expect(nav.replace).toHaveBeenCalledWith("/login?next=%2Fpro%2Fclientes"));
});

test("the_clients_tab_lists_searches_and_explains_empty_and_full_states", async () => {
  proClients([ana, luis, eva]);
  render(<Clients />);
  expect(await screen.findByRole("heading", { name: "Clientes activos" })).toBeTruthy();
  expect(screen.getByRole("heading", { name: "Clientes finalizados" })).toBeTruthy();
  expect(screen.getByText("2 de 20 clientes")).toBeTruthy();
  expect(screen.getByText("Eva Mora")).toBeTruthy();
  expect(screen.queryByText("Límite de clientes alcanzado")).toBeNull();
  fireEvent.change(screen.getByLabelText("Buscar por nombre"), { target: { value: "ana" } });
  await waitFor(() => expect(screen.queryByText("Luis Gil")).toBeNull());
  expect(screen.getByText("Ana Ruiz")).toBeTruthy();
  fireEvent.change(screen.getByLabelText("Buscar por nombre"), { target: { value: "zzz" } });
  expect(await screen.findByText("Ningún cliente activo coincide con «zzz».")).toBeTruthy();
  cleanup();
  proClients([]);
  render(<Clients />);
  expect(await screen.findByRole("heading", { name: "Aún no tienes clientes" })).toBeTruthy();
  expect(screen.getByText(/llegan a través de las invitaciones que te envían los miembros/)).toBeTruthy();
  expect(screen.getByRole("link", { name: "Ver invitaciones" }).getAttribute("href")).toBe("/pro/invitaciones");
  cleanup();
  proClients(Array.from({ length: 20 }, (_, i) => client(`Cliente ${i + 1}`)));
  render(<Clients />);
  expect(await screen.findByRole("heading", { name: "Límite de clientes alcanzado" })).toBeTruthy();
  expect(screen.getByText("20 de 20 clientes")).toBeTruthy();
});

test("the_invitations_tab_accepts_and_declines", async () => {
  const received = (id: string, name: string, status: string, scopes = ["training", "progress"]) => ({ id, member_name: name, scopes, status, expires_at: at(status === "pending" ? 21 : 1) });
  let list = [received("i1", "Marta Soler", "pending"), received("i2", "Pedro Gil", "pending", ["nutrition"]), received("i3", "Daniel Ortiz", "expired", ["nutrition"])];
  let accept: { status?: number; body: unknown } = { body: relation({ id: "r5" }) };
  let rows: Record<string, unknown>[] = [];
  vi.stubGlobal("fetch", vi.fn(async (input: string, init: RequestInit = {}) => {
    const method = init.method ?? "GET";
    calls.push({ method, path: input, body: init.body ? JSON.parse(String(init.body)) : undefined, csrf: null });
    const url = new URL(input, "http://x");
    if (url.pathname === "/api/pro/invitations" && method === "GET") return new Response(JSON.stringify({ items: list }));
    if (/\/accept$/.test(url.pathname)) return new Response(JSON.stringify(accept.body), { status: accept.status ?? 200 });
    if (/\/decline$/.test(url.pathname)) return new Response(JSON.stringify({ id: "i2", status: "declined" }));
    if (url.pathname === "/api/pro/clients") return new Response(JSON.stringify({ items: rows.filter((r) => r.status === url.searchParams.get("status")), active_count: rows.length, limit: 20 }));
    return new Response(JSON.stringify({ error: { code: "not_found" } }), { status: 404 });
  }));
  calls = [];
  render(<ReceivedInvitations />);
  expect(await screen.findByText(/Marta Soler te invita a ver: Entreno, Progreso/)).toBeTruthy();
  expect(screen.getAllByText("Caduca el 21/12/2026").length).toBe(2);
  const expired = screen.getByText("Daniel Ortiz").closest("li")!;
  expect(within(expired).getByText("Caducada")).toBeTruthy();
  expect(within(expired).queryByRole("button")).toBeNull();
  // The cap refuses the first acceptance and leaves the invitation pending.
  accept = { status: 409, body: { error: { code: "client_limit" } } };
  fireEvent.click(screen.getByRole("button", { name: "Aceptar la invitación de Marta Soler" }));
  expect(await screen.findByText("Has alcanzado el límite de clientes")).toBeTruthy();
  expect(screen.getByRole("button", { name: "Aceptar la invitación de Marta Soler" })).toBeTruthy();
  // Accepting adds the client to Clientes.
  accept = { body: relation({ id: "r5" }) };
  rows = [client("Marta Soler")];
  fireEvent.click(screen.getByRole("button", { name: "Aceptar la invitación de Marta Soler" }));
  expect(await screen.findByText("Has aceptado la invitación de Marta Soler. Ya aparece en Clientes.")).toBeTruthy();
  expect(calls.filter((c) => c.path === "/api/pro/invitations/i1/accept").at(-1)?.body).toEqual({});
  expect(screen.queryByRole("button", { name: "Aceptar la invitación de Marta Soler" })).toBeNull();
  // A different-email account must confirm the link.
  accept = { status: 409, body: { error: { code: "email_mismatch" } } };
  fireEvent.click(screen.getByRole("button", { name: "Aceptar la invitación de Pedro Gil" }));
  expect(await screen.findByRole("dialog")).toBeTruthy();
  accept = { body: relation({ id: "r6" }) };
  fireEvent.click(screen.getByRole("button", { name: "Vincular y aceptar" }));
  await waitFor(() => expect(calls.filter((c) => c.path === "/api/pro/invitations/i2/accept").at(-1)?.body).toEqual({ link_account: true }));
  cleanup();
  render(<Clients />);
  expect(await screen.findByText("Marta Soler")).toBeTruthy();
  // Declining posts decline and moves the invitation to the previous ones.
  cleanup();
  list = [received("i2", "Pedro Gil", "pending", ["nutrition"])];
  render(<ReceivedInvitations />);
  fireEvent.click(await screen.findByRole("button", { name: "Rechazar la invitación de Pedro Gil" }));
  expect(await screen.findByText("Rechazada")).toBeTruthy();
  expect(calls.some((c) => c.method === "POST" && c.path === "/api/pro/invitations/i2/decline")).toBe(true);
});

// ---------------------------------------------------------------- T04: client file with scope tabs

import { ClientFile, type FileTab } from "../app/professional/ClientFile";
import { readCss } from "./style-helper";

const luisClient = { id: "luis", name: "Luis Prieto", started_at: at(3) };
const summaryBody = (scopes: string[], extra: Record<string, unknown> = {}) => ({ client: luisClient, scopes, ...extra });
const nutritionBody = { days: [{ date: "2026-12-11", calories: 2080, protein: 132, carbs: 240, fat: 70 }], target: { calories: 2150 } };
const progressBody = { weight_trend: [{ date: "2026-12-01", weight_kg: 78.9 }, { date: "2026-12-11", weight_kg: 78.4 }], waist_trend: [{ date: "2026-12-11", waist_cm: 84 }], records: [{ exercise_id: "e1", name: "Press banca", weight_kg: 80, reps: 5, date: "2026-12-05" }], streak_weeks: 3 };
type FileRoutes = Record<string, { status?: number; body: unknown }>;
function fileApi(routes: FileRoutes) {
  calls = [];
  vi.stubGlobal("fetch", vi.fn(async (input: string, init: RequestInit = {}) => {
    calls.push({ method: init.method ?? "GET", path: input, body: undefined, csrf: null });
    const route = routes[input];
    if (!route) return new Response(JSON.stringify({ error: { code: "not_found" } }), { status: 404 });
    return new Response(JSON.stringify(route.body), { status: route.status ?? 200 });
  }));
}
const tabNames = () => within(screen.getByRole("navigation", { name: "Secciones de la ficha" })).getAllByRole("link").map((a) => a.textContent);

test("the_client_summary_shows_only_the_granted_scopes", async () => {
  const training = { last_session_at: "2026-12-11T18:00:00Z", sessions_last_30_days: 9 };
  const progress = { latest_weight: 78.4, latest_waist: 84, streak_weeks: 3 };
  fileApi({ "/api/pro/clients/luis/summary": { body: summaryBody(["training", "progress"], { training, progress }) } });
  render(<ClientFile id="luis" tab="resumen" />);
  expect(await screen.findByRole("heading", { name: "Luis Prieto" })).toBeTruthy();
  expect(screen.getByText("11/12/2026")).toBeTruthy();
  expect(screen.getByText("Sesiones en 30 días")).toBeTruthy();
  expect(screen.getByText("9")).toBeTruthy();
  expect(screen.getByText("78,4")).toBeTruthy();
  expect(screen.getByText("3 semanas")).toBeTruthy();
  expect(screen.queryByRole("heading", { name: "Nutrición" })).toBeNull();
  expect(screen.queryByText("Objetivo diario activo")).toBeNull();
  // The summary reads one route only and no scope route.
  expect(calls.map((c) => c.path)).toEqual(["/api/pro/clients/luis/summary"]);
  // The client refuses a nutrition key that was not granted and any identity or private field.
  const reply = (body: unknown) => vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify(body))));
  reply(summaryBody(["training"], { training, nutrition: { target: null, days_logged_last_7: 0 } }));
  await expect(collaboration.summary("luis")).rejects.toMatchObject({ code: "unexpected_error" });
  reply({ client: { ...luisClient, email: "luis@example.com" }, scopes: ["training"], training });
  await expect(collaboration.summary("luis")).rejects.toMatchObject({ code: "unexpected_error" });
  reply({ client: { ...luisClient, handle: "luis_fit" }, scopes: ["training"], training });
  await expect(collaboration.summary("luis")).rejects.toMatchObject({ code: "unexpected_error" });
  reply(summaryBody(["training"], { training }));
  await expect(collaboration.summary("luis")).resolves.toMatchObject({ scopes: ["training"] });
});

test("the_client_file_shows_tabs_only_for_granted_scopes", async () => {
  fileApi({ "/api/pro/clients/luis/summary": { body: summaryBody(["nutrition", "progress"], { nutrition: { target: { calories: 2150 }, days_logged_last_7: 5 }, progress: { latest_weight: 78.4, latest_waist: 84, streak_weeks: 3 } }) },
    "/api/pro/clients/luis/nutrition": { body: nutritionBody }, "/api/pro/clients/luis/progress": { body: progressBody } });
  const view = render(<ClientFile id="luis" tab="nutricion" />);
  expect(await screen.findByText(/2080 kcal/)).toBeTruthy();
  expect(tabNames()).toEqual(["Resumen", "Nutrición", "Progreso"]);
  expect(screen.queryByRole("link", { name: "Entreno" })).toBeNull();
  expect(screen.getByRole("link", { name: "Nutrición" }).getAttribute("aria-current")).toBe("page");
  expect(view.container.querySelectorAll("input, textarea, select, form")).toHaveLength(0);
  view.rerender(<ClientFile id="luis" tab="progreso" />);
  expect(await screen.findByText("Press banca")).toBeTruthy();
  expect(view.container.querySelectorAll("input, textarea, select, form")).toHaveLength(0);
  expect(screen.queryByRole("button")).toBeNull();
  // A direct visit to the Entreno path shows the access-not-granted state and never calls the route.
  calls = [];
  view.rerender(<ClientFile id="luis" tab="entreno" />);
  expect(await screen.findByRole("heading", { name: "Acceso no concedido" })).toBeTruthy();
  expect(screen.getByText(/no comparte Entreno contigo/)).toBeTruthy();
  expect(calls.some((c) => c.path.endsWith("/training"))).toBe(false);
  expect(tabNames()).toEqual(["Resumen", "Nutrición", "Progreso"]);
  expect(screen.queryByText("Press banca")).toBeNull();
});

test("a_revoked_client_file_closes_without_data", async () => {
  const routes: FileRoutes = { "/api/pro/clients/luis/summary": { body: summaryBody(["nutrition", "progress"]) }, "/api/pro/clients/luis/nutrition": { body: nutritionBody }, "/api/pro/clients/luis/progress": { body: progressBody } };
  fileApi(routes);
  const view = render(<ClientFile id="luis" tab="nutricion" />);
  expect(await screen.findByText(/2080 kcal/)).toBeTruthy();
  expect(screen.getByRole("heading", { name: "Luis Prieto" })).toBeTruthy();
  // The member revokes: every route answers 404 and the professional changes tab.
  fileApi({});
  view.rerender(<ClientFile id="luis" tab="progreso" />);
  expect(await screen.findByRole("heading", { name: "Acceso retirado" })).toBeTruthy();
  expect(screen.getByRole("link", { name: "Volver a Clientes" }).getAttribute("href")).toBe("/pro/clientes");
  const text = view.container.textContent ?? "";
  for (const stale of ["Luis Prieto", "2080", "2150", "Press banca", "78,4", "Nutrición"]) expect(text).not.toContain(stale);
  expect(screen.queryByRole("navigation", { name: "Secciones de la ficha" })).toBeNull();
  // A scope route that answers 404 while the summary still answered also closes the file.
  fileApi({ "/api/pro/clients/luis/summary": { body: summaryBody(["nutrition"]) } });
  view.rerender(<ClientFile id="luis" tab="nutricion" />);
  expect(await screen.findByRole("heading", { name: "Acceso retirado" })).toBeTruthy();
  expect(view.container.textContent).not.toContain("Luis Prieto");
});

test("the_client_file_layout_holds_at_every_width_and_theme", async () => {
  const sheets = readCss("app/professional/professional.css", "app/professional/clientfile.css");
  // Every grid or flex container shrinks inside its parent, and no rule fixes a width wider than the screen.
  const containers = sheets.list.filter((rule) => /grid|flex/.test(rule.props.display ?? ""));
  expect(containers.length).toBeGreaterThan(3);
  for (const rule of containers) expect(rule.props["min-width"] ?? rule.props["grid-template-columns"], rule.selector).toBeTruthy();
  expect(sheets.list.every((rule) => !("width" in rule.props) || !/px$/.test(rule.props.width))).toBe(true);
  // Long names and values wrap.
  for (const selector of [".pro-file-head", ".pro-wrap", ".pro-section h2"]) expect(sheets.rules(selector), selector).toContainEqual(expect.objectContaining({ "overflow-wrap": "anywhere" }));
  // Columns are one shrinkable track on narrow screens and several from 768 px.
  expect(sheets.rules(".pro-stats", { media: null })).toContainEqual(expect.objectContaining({ "grid-template-columns": "minmax(0, 1fr)" }));
  expect(sheets.lengths(["min-width"], { places: ["media"] }).some((l) => l.number === 768 && l.unit === "px")).toBe(true);
  // Design tokens only, so light and dark both apply: no colour literal.
  expect(sheets.colors("hex", "rgb", "hsl")).toEqual([]);
  expect(sheets.declarations.every((d) => !/\b(color|background)/.test(d.prop) || /var\(--/.test(d.value))).toBe(true);
  // The rendered file keeps the natural focus order: no positive tabindex, header before tabs before content.
  fileApi({ "/api/pro/clients/luis/summary": { body: summaryBody(["nutrition"], { nutrition: { target: null, days_logged_last_7: 2 } }) }, "/api/pro/clients/luis/nutrition": { body: nutritionBody } });
  const view = render(<ClientFile id="luis" tab="resumen" />);
  await screen.findByRole("heading", { name: "Luis Prieto" });
  expect(view.container.querySelectorAll("[tabindex]:not([tabindex='0']):not([tabindex='-1'])")).toHaveLength(0);
  const order = [...view.container.querySelectorAll("h1, nav, section")].map((el) => el.tagName);
  expect(order.indexOf("H1")).toBeLessThan(order.indexOf("NAV"));
  expect(order.indexOf("NAV")).toBeLessThan(order.indexOf("SECTION", order.indexOf("NAV")));
});
