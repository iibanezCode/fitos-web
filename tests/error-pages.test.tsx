// Not-found, error, global error and loading pages (DSN-R09).
import { readdirSync } from "node:fs";
import { Component, createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { normalizeAtRule, readCss } from "./style-helper";

const nav = vi.hoisted(() => ({ path: "/no-existe", router: { push: () => {}, replace: () => {}, refresh: () => {} } }));
vi.mock("next/navigation", () => ({ usePathname: () => nav.path, useRouter: () => nav.router, useSearchParams: () => new URLSearchParams() }));
const server = vi.hoisted(() => ({ connection: async () => {} }));
vi.mock("next/server", () => server);

import RootNotFound from "../app/not-found";
import ScreenError from "../app/app/error";
import GlobalError from "../app/global-error";
import Loading from "../app/app/loading";
import { Shell } from "../app/shell/Shell";
import { auth } from "../app/auth/api";
import { account } from "../app/account/api";

afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); nav.path = "/no-existe"; });

const quietFetch = () => vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({ unread_count: 0, items: [] }))));
const shellLandmarks = () => [screen.queryByRole("navigation", { name: "Navegación lateral" }), screen.queryByRole("navigation", { name: "Navegación inferior" }), document.querySelector("header.top-bar")];
const TRACE = /at \w+ \(|\.tsx?:\d|Fallo interno|digest|NEXT_|Error:/;

test("an_unknown_route_shows_the_spanish_not_found_page", async () => {
  // Every unknown route falls through to app/not-found.tsx, which Next answers with a 404: no
  // catch-all page under app/ turns an unknown address into a 200, and the page renders per request.
  const routes = (readdirSync("app", { recursive: true }) as string[]).map((path) => path.split("\\").join("/"));
  expect(routes.filter((path) => path.includes("[..."))).toEqual([]);
  expect(routes.filter((path) => path.endsWith("not-found.tsx"))).toEqual(["not-found.tsx"]);
  const connection = vi.spyOn(server, "connection");

  // A visitor outside /app: the lockup, the title and Ir a Hoy, without the shell.
  nav.path = "/no-existe";
  const visitor = render(await RootNotFound());
  expect(connection).toHaveBeenCalledTimes(1);
  expect(screen.getByRole("heading", { level: 1, name: "No encontramos esta página" })).toBeTruthy();
  expect(screen.getByRole("img", { name: "FitOS" }).getAttribute("viewBox")).toBe("0 0 184 64");
  expect(screen.getByRole("link", { name: "Ir a Hoy" }).getAttribute("href")).toBe("/app/hoy");
  expect(shellLandmarks()).toEqual([null, null, null]);
  expect(document.body.textContent).not.toMatch(TRACE);
  visitor.unmount();

  // A signed-in member under /app: «Esta página no existe» inside the shell.
  quietFetch();
  vi.spyOn(auth, "me").mockResolvedValue({ id: "1", email: "ana@example.com", display_name: "Ana", onboarded: true });
  vi.spyOn(account, "profile").mockResolvedValue({ display_name: "Ana", timezone: "Europe/Madrid", units: "kg", locale: "es-ES", theme: "light" });
  nav.path = "/app/no-existe";
  render(await RootNotFound());
  const title = await screen.findByRole("heading", { level: 1, name: "Esta página no existe" });
  expect(title.closest("main.shell-content")).not.toBeNull();
  expect(shellLandmarks().every(Boolean)).toBe(true);
  expect(within(title.closest("main")!).getByRole("link", { name: "Ir a Hoy" }).getAttribute("href")).toBe("/app/hoy");
  expect(screen.queryByText("No encontramos esta página")).toBeNull();
  expect(document.body.textContent).not.toMatch(TRACE);
});

// Next wraps the screens of a segment in an error boundary inside the segment's layout; this one does the same.
type BoundaryProps = { children?: ReactNode; onReset: (clear: () => void) => void };
class Boundary extends Component<BoundaryProps, { error: unknown }> {
  state: { error: unknown } = { error: null };
  static getDerivedStateFromError(error: unknown) { return { error }; }
  render() {
    if (!this.state.error) return this.props.children;
    return createElement(ScreenError, { error: this.state.error, reset: () => this.props.onReset(() => this.setState({ error: null })) });
  }
}

test("a_failing_screen_offers_reintentar", () => {
  quietFetch();
  vi.spyOn(console, "error").mockImplementation(() => {});
  nav.path = "/app/nutricion";
  let failing = true;
  function Nutricion() {
    if (failing) throw Object.assign(new Error("Fallo interno\n    at Nutricion (app/nutrition/Day.tsx:12:3)"), { digest: "NEXT_4242" });
    return createElement("h1", null, "Nutrición");
  }
  const reset = vi.fn((clear: () => void) => { failing = false; clear(); });
  render(createElement(Shell, null, createElement(Boundary, { onReset: reset }, createElement(Nutricion))));
  const top = document.querySelector("header.top-bar");
  const alert = screen.getByText("No se ha podido cargar esta pantalla").closest<HTMLElement>('[role="alert"]')!;
  expect(alert.textContent).toContain("Comprueba tu conexión y vuelve a intentarlo. Tus datos guardados no se han perdido.");
  expect(alert.closest("main.shell-content")).not.toBeNull();
  expect(shellLandmarks().every(Boolean)).toBe(true);
  expect(within(alert).getByRole("link", { name: "Ir a Hoy" }).getAttribute("href")).toBe("/app/hoy");
  expect(document.body.textContent).not.toMatch(TRACE);
  fireEvent.click(within(alert).getByRole("button", { name: "Reintentar" }));
  expect(reset).toHaveBeenCalledTimes(1);
  expect(screen.getByRole("heading", { level: 1, name: "Nutrición" })).toBeTruthy();
  expect(document.querySelector("header.top-bar")).toBe(top);
});

test("the_global_error_offers_recargar", () => {
  const error = Object.assign(new Error("Fallo interno\n    at RootLayout (app/layout.tsx:20:5)"), { digest: "NEXT_4242" });
  const markup = renderToStaticMarkup(createElement(GlobalError, { error }));
  expect(markup.startsWith("<html")).toBe(true);
  const page = new DOMParser().parseFromString(markup, "text/html");
  expect(page.documentElement.lang).toBe("es");
  const main = page.body.querySelector("main")!;
  expect(main.querySelector('svg[role="img"][aria-label="FitOS"]')!.getAttribute("viewBox")).toBe("0 0 64 64");
  expect(main.querySelector("h1")!.textContent).toBe("Algo ha fallado");
  expect([...main.querySelectorAll("button")].map((button) => button.textContent)).toEqual(["Recargar"]);
  expect(page.body.textContent).not.toMatch(TRACE);
});

test("a_loading_route_shows_the_skeleton", () => {
  quietFetch();
  nav.path = "/app/hoy";
  render(createElement(Shell, null, createElement(Loading)));
  expect(shellLandmarks().every(Boolean)).toBe(true);
  const status = screen.getByRole("status");
  expect(status.textContent).toBe("Cargando…");
  expect(status.classList.contains("sr-only")).toBe(true);
  expect(status.closest("main.shell-content")).not.toBeNull();
  const blocks = [...document.querySelectorAll<HTMLElement>(".ui-skeleton-block")];
  expect(blocks.length).toBeGreaterThanOrEqual(6);
  for (const block of blocks) expect(block.closest('[aria-hidden="true"]')).not.toBeNull();
  expect(document.querySelector(".ui-skeleton--page")).not.toBeNull();
  expect(document.querySelectorAll(".ui-skeleton-card")).toHaveLength(2);

  // The recipes and the pulse live in the shared ui.css; the status page styles no skeleton and moves nothing.
  const css = readCss("app/ui/ui.css");
  const base = readCss("app/design/base.css");
  expect(base.rules(".sr-only", { media: null, match: "exact" })[0]).toMatchObject({ position: "absolute", width: "1px", height: "1px", overflow: "hidden" });
  expect(css.rules(".ui-skeleton-block", { media: null, match: "exact" })[0]).toMatchObject({ background: "var(--surface-sunken)", "box-shadow": "var(--shadow-carved-sm)" });
  expect(css.rules(".ui-skeleton-card", { media: null, match: "exact" })[0]).toMatchObject({ background: "var(--surface-card)", "box-shadow": "var(--shadow-carved)" });
  const motion = css.declarations.filter((declaration) => declaration.selectors.includes(".ui-skeleton-block") && declaration.prop.startsWith("animation"));
  expect(motion.map((declaration) => [declaration.selectors, declaration.media])).toEqual([[[".ui-skeleton-block"], [normalizeAtRule("@media (prefers-reduced-motion: no-preference)")]]]);
  expect(motion[0].value).toMatch(/^ui-skeleton-pulse var\(--duration-pulse\) var\(--ease-in-out\) infinite$/);
  const statusCss = readCss("app/status/status.css");
  expect(statusCss.uses("skeleton")).toBe(false);
  expect(statusCss.declarations.filter((declaration) => declaration.prop.startsWith("animation") || declaration.prop.startsWith("transition"))).toEqual([]);
});
