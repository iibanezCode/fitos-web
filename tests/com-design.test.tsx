// Comunidad on DESIGN.md v3.0 (DSN-R10, DSN-030): the task contribution of nature-overhaul T12.
// The reviewer's pass at 390 and 1280 px in light and dark is manual and belongs to delivery.
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { Comunidad } from "../app/community/Comunidad";
import { NotificationsPage } from "../app/community/NotificationsPage";
import { PublicProfile } from "../app/community/PublicProfile";
import { UnreadCountProvider } from "../app/community/UnreadCount";
import { readCss } from "./style-helper";

afterEach(() => { vi.unstubAllGlobals(); cleanup(); });

const reply = (body: unknown, status = 200) => Promise.resolve(new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } }));
const LONG = "a".repeat(29) + "z"; // a 30-character handle
type Fail = Record<string, [number, Record<string, unknown>]>;

function stub(fail: Fail = {}, signedIn = true) {
  const profile = { handle: "ana", display_name: "Ana Gil", initials: "AG", bio: null, visibility: { display_name: "friends", bio: "private", streak: "friends", weekly_sessions: "private" }, handle_changed_at: null, handle_available_from: null, public_profile_enabled: false };
  vi.stubGlobal("fetch", vi.fn((url: string, init?: RequestInit) => {
    const key = `${init?.method ?? "GET"} ${url.replace("/api/community", "")}`;
    if (fail[key]) return reply({ error: fail[key][1] }, fail[key][0]);
    if (url === "/api/auth/me") return signedIn ? reply({ id: "m1", email: "ana@fitos.local", display_name: "Ana Gil", onboarded: true }) : reply({ error: { code: "unauthenticated" } }, 401);
    if (url === "/api/notifications/unread-count") return reply({ unread_count: 1 });
    if (url.startsWith("/api/notifications/")) return reply({ items: [
      { id: "n2", type: "friend_request_received", group: "social", created_at: "2026-12-09T18:20:00Z", read: false, payload: { handle: "eva_k", request_id: "r3" } },
      { id: "n1", type: "friend_request_accepted", group: "social", created_at: "2026-12-02T21:40:00Z", read: true, payload: { handle: "carlos" } },
    ], next_cursor: "c2", unread_count: 1 });
    if (key === "GET /profile") return reply(profile);
    if (key.startsWith("GET /profile/preview?as=")) return reply({ as: "friend", visible: true, profile: { display_name: "Ana Gil", initials: "AG", streak_weeks: 4 } });
    if (key === "GET /friends") return reply({ items: [{ handle: "bea", since: "2026-11-01T10:00:00Z", profile: { display_name: "Bea Ruiz", initials: "BR", streak_weeks: 6, sessions_this_week: 3 } }] });
    if (key === "GET /friend-requests") return reply({ incoming: [{ id: "r1", from: { handle: "cris" }, created_at: "2026-12-09T10:00:00Z" }], outgoing: [{ id: "r2", to: { handle: "dani" }, created_at: "2026-12-10T10:00:00Z" }] });
    if (key === "GET /blocks") return reply({ items: [{ handle: LONG, created_at: "2026-12-02T10:00:00Z" }] });
    if (key === "GET /profiles/bea") return reply({ handle: "bea", relation: "none", display_name: "Bea Ruiz", initials: "BR", streak_weeks: 6, sessions_this_week: 3 });
    return reply({ error: { code: "not_found" } }, 404);
  }));
}

const SHARED_BUTTONS = ["ui-button", "ui-icon-button", "ui-segmented-option", "ui-list-row-button"];
const variantOf = (button: HTMLElement) => [...button.classList].find((name) => /^ui-button--(primary|secondary|tertiary|danger)$/.test(name));
const TEXT_COLORS = new Set(["var(--text-primary)", "var(--text-secondary)", "var(--text-tertiary)", "var(--action-text)", "inherit"]);

function sharedControlsOnly() {
  for (const button of screen.queryAllByRole("button")) expect(SHARED_BUTTONS.some((name) => button.classList.contains(name)), button.textContent ?? "").toBe(true);
  for (const field of document.querySelectorAll("input, select, textarea")) expect(field.classList.contains("ui-control"), field.outerHTML).toBe(true);
  for (const card of document.querySelectorAll(".ui-card")) expect(card.querySelectorAll(".ui-button--primary").length, card.textContent ?? "").toBeLessThanOrEqual(1);
  // Nothing carved sits in a carved card: no callout, no carved card.
  expect(document.querySelectorAll(".ui-card--carved .ui-callout, .ui-card--carved .ui-card--carved")).toHaveLength(0);
}

test("comunidad_follows_the_v3_recipes", async () => {
  // Comunidad: carved cards, secondary by default, one primary per card.
  stub();
  render(<Comunidad />);
  const friends = (await screen.findByRole("heading", { name: "Amigos" })).closest("section")!;
  await screen.findByText(`@${LONG}`);
  await screen.findByRole("heading", { name: "Solicitudes recibidas" });
  for (const name of ["Añadir amigo", "Amigos", "Solicitudes recibidas", "Solicitudes enviadas", "Miembros bloqueados", "Privacidad"]) {
    expect(screen.getByRole("heading", { name }).closest("section")!.classList.contains("ui-card--carved"), name).toBe(true);
  }
  expect(variantOf(screen.getByRole("button", { name: "Enviar solicitud" }))).toBe("ui-button--primary");
  expect(variantOf(screen.getByRole("button", { name: "Guardar biografía" }))).toBe("ui-button--primary");
  expect(variantOf(screen.getByRole("button", { name: "Cambiar nombre de usuario" }))).toBe("ui-button--secondary");
  // Request rows (product owner, Q1): Aceptar secondary, Rechazar tertiary, no primary.
  expect(variantOf(screen.getByRole("button", { name: "Aceptar solicitud de @cris" }))).toBe("ui-button--secondary");
  expect(variantOf(screen.getByRole("button", { name: "Rechazar solicitud de @cris" }))).toBe("ui-button--tertiary");
  expect(variantOf(screen.getByRole("button", { name: "Cancelar solicitud a @dani" }))).toBe("ui-button--secondary");
  for (const name of ["Solicitudes recibidas", "Solicitudes enviadas"]) expect(screen.getByRole("heading", { name }).closest("section")!.querySelectorAll(".ui-button--primary"), name).toHaveLength(0);
  // The friend row: the shared Avatar with the server's initials, a quiet IconButton, danger Quitar and Bloquear.
  const row = friends.querySelector("li.community-friend")!;
  expect(row.querySelector(".community-avatar .ui-avatar")!.textContent).toBe("BR");
  const more = within(friends).getByRole("button", { name: "Más acciones de @bea" });
  expect(more.classList.contains("ui-icon-button--quiet")).toBe(true);
  fireEvent.click(more);
  expect(variantOf(screen.getByRole("button", { name: "Quitar amigo @bea" }))).toBe("ui-button--danger");
  expect(variantOf(screen.getByRole("button", { name: "Bloquear @bea" }))).toBe("ui-button--danger");
  expect(variantOf(screen.getByRole("button", { name: "Reportar @bea" }))).toBe("ui-button--secondary");
  // Own profile: a 64 px avatar; the summary is a Badge.
  expect(screen.getByRole("heading", { name: "Ana Gil" }).closest(".community-identity")!.querySelector(".ui-avatar--lg")!.textContent).toBe("AG");
  expect(document.querySelector(".community-summary .ui-badge--positive")!.textContent).toBe("Compartido");
  // The preview: a flat card with the Segmented, showing the public layout in a carved card.
  const preview = screen.getByRole("heading", { name: "Vista previa" }).closest("section")!;
  expect(preview.classList.contains("ui-card--flat")).toBe(true);
  expect(preview.querySelector(".ui-segmented")).not.toBeNull();
  await within(preview).findByText("4 semanas de racha");
  expect(preview.querySelector(".ui-card--carved dl.community-figures .ui-figure")).not.toBeNull();
  // Blocked rows are shared ListRows; a 30-character handle shortens inside the row.
  const blocked = screen.getByRole("heading", { name: "Miembros bloqueados" }).closest("section")!;
  const handle = within(blocked).getByText(`@${LONG}`);
  expect(handle.closest("li")!.classList.contains("ui-list-row")).toBe(true);
  expect(variantOf(within(blocked).getByRole("button", { name: `Desbloquear a @${LONG}` }))).toBe("ui-button--secondary");
  sharedControlsOnly();
  // An invalid handle is a shared control marked aria-invalid.
  fireEvent.click(screen.getByRole("button", { name: "Cambiar nombre de usuario" }));
  const field = screen.getByRole("textbox", { name: "Nuevo nombre de usuario" });
  await waitFor(() => expect(field.getAttribute("aria-invalid")).toBe("true"));
  expect(field.classList.contains("ui-control")).toBe(true);
  cleanup();

  // A failed list: an error Callout beside the cards with a secondary Reintentar.
  stub({ "GET /friends": [500, { code: "unexpected_error" }] });
  render(<Comunidad />);
  const failed = await screen.findByText("No se han podido cargar tus amigos");
  expect(failed.closest(".ui-callout")!.classList.contains("ui-callout--error")).toBe(true);
  expect(variantOf(within(failed.closest(".ui-callout") as HTMLElement).getByRole("button", { name: "Reintentar" }))).toBe("ui-button--secondary");
  sharedControlsOnly();
  cleanup();

  // Notificaciones: ListRows with Badges, Marcar todo primary, Cargar más secondary.
  stub();
  render(<UnreadCountProvider><NotificationsPage /></UnreadCountProvider>);
  const group = await screen.findByRole("region", { name: "Social" });
  expect(group.classList.contains("ui-card--carved")).toBe(true);
  const rows = [...group.querySelectorAll("li")];
  expect(rows.map((li) => li.classList.contains("ui-list-row"))).toEqual([true, true]);
  expect(rows.map((li) => li.querySelector(".ui-badge")!.className)).toEqual(["ui-badge ui-badge--positive", "ui-badge ui-badge--neutral"]);
  expect(variantOf(screen.getByRole("button", { name: "Marcar todo como leído" }))).toBe("ui-button--primary");
  expect(variantOf(screen.getByRole("button", { name: "Cargar más" }))).toBe("ui-button--secondary");
  sharedControlsOnly();
  cleanup();

  // The public profile: a 64 px avatar, the figures as shared Figures, a danger Bloquear.
  stub();
  render(<PublicProfile handle="bea" />);
  const name = await screen.findByRole("heading", { name: "Bea Ruiz" });
  const card = name.closest("section")!;
  expect(card.classList.contains("ui-card--carved")).toBe(true);
  expect(card.querySelector(".ui-avatar--lg")!.textContent).toBe("BR");
  expect([...card.querySelectorAll("dl .ui-figure dd")].map((dd) => dd.textContent)).toEqual(["6 semanas de racha", "3 sesiones esta semana"]);
  expect(variantOf(await screen.findByRole("button", { name: "Añadir amigo" }))).toBe("ui-button--primary");
  expect(variantOf(screen.getByRole("button", { name: "Bloquear" }))).toBe("ui-button--danger");
  expect(variantOf(screen.getByRole("button", { name: "Reportar" }))).toBe("ui-button--secondary");
  sharedControlsOnly();
  cleanup();
  stub({}, false);
  render(<PublicProfile handle="bea" />);
  const prompt = await screen.findByText(/Inicia sesión para enviarle una solicitud/);
  expect(prompt.closest(".ui-callout")).not.toBeNull();
  expect(screen.getByRole("link", { name: "Iniciar sesión" }).classList.contains("ui-button--primary")).toBe(true);
  expect(screen.getByRole("link", { name: "Entrar" }).classList.contains("ui-button--tertiary")).toBe(true);
  sharedControlsOnly();
  cleanup();

  // The stylesheet: layout only.
  const css = readCss("app/community/community.css");
  for (const declaration of css.declarations.filter((item) => item.prop === "color")) expect(TEXT_COLORS.has(declaration.value), declaration.value).toBe(true);
  expect(css.list.filter((rule) => rule.declarations.some((item) => item.value.includes("--surface-sunken"))).map((rule) => rule.selector)).toEqual([".community-skeleton"]);
  expect(css.declarations.filter((item) => item.prop === "z-index")).toEqual([]);
  expect(css.declarations.filter((item) => item.prop.startsWith("outline"))).toEqual([]);
  expect(css.list.flatMap((rule) => rule.selectors).filter((selector) => /\.ui-|(^|[\s>+~(,])(a|button|input|select|textarea)(?=$|[\s>+~),.:#[])/.test(selector))).toEqual([]);
  for (const length of css.lengths(["width", "min-width"], { places: ["declaration"] }).filter((item) => item.unit === "px")) expect(length.number).toBeLessThanOrEqual(390);
  expect(css.rules(".community-grid", { media: "(min-width: 768px)" })).toContainEqual(expect.objectContaining({ "grid-template-columns": "repeat(auto-fit, minmax(min(100%, 320px), 1fr))" }));
  // The base avatar box has no size, fill or colour (the 64 px Avatar is not boxed at 40 px).
  for (const props of css.rules(".community-avatar", { media: null, match: "exact" })) {
    expect(Object.keys(props).filter((prop) => /width|height|background|^color$/.test(prop))).toEqual([]);
  }
  // A long handle shortens: the shared row's text column can shrink and the handle is a block with an ellipsis.
  expect(readCss("app/ui/ui.css").rules(".ui-list-row-text", { media: null })).toContainEqual(expect.objectContaining({ "grid-template-columns": "minmax(0, 1fr)" }));
  expect(css.rules(".community-list .community-handle", { media: null, match: "exact" })).toContainEqual(expect.objectContaining({ display: "block", "white-space": "nowrap", overflow: "hidden", "text-overflow": "ellipsis" }));
});
