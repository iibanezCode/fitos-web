import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { createHash } from "node:crypto";
import { afterEach, expect, test, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import Ajustes from "../app/app/ajustes/page";
import { Collaboration } from "../app/collaboration/Collaboration";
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

vi.mock("next/navigation", () => ({ usePathname: () => "/app/ajustes", useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }) }));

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
afterEach(() => { vi.unstubAllGlobals(); cleanup(); });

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
