import { render, screen, within } from "@testing-library/react";
import { useLayoutEffect, type ReactNode } from "react";
import { expect, test, vi } from "vitest";
import { Shell } from "../app/shell/Shell";
import { DESKTOP_WIDTH, MIN_RAIL_HEIGHT, TABLET_WIDTH, shellMode } from "../app/shell/breakpoints";
import { readCss } from "./style-helper";
import { tabForPath, titleForPath } from "../app/shell/destinations";
import { ProfileProvider, useProfile } from "../app/account/ProfileProvider";
import AjustesPage from "../app/app/ajustes/page";

vi.mock("next/navigation", () => ({ usePathname: () => "/app/hoy", useRouter: () => ({ push: vi.fn() }), useSearchParams: () => new URLSearchParams() }));
test("the_sidebar_lists_the_three_tabs_and_the_profile_opens_ajustes", () => {
  expect(shellMode(1280, 800)).toBe("sidebar");
  render(<Shell>Contenido</Shell>);
  const nav = within(screen.getByRole("navigation", { name: "Navegación lateral" }));
  for (const [label, href] of [["Hoy","/app/hoy"],["Entreno","/app/entreno"],["Progreso","/app/progreso"]]) expect(nav.getByRole("link", { name: label }).getAttribute("href")).toBe(href);
  expect(within(document.querySelector("aside.sidebar") as HTMLElement).queryByRole("link", { name: /Perfil/ })).toBeNull();
  expect(within(screen.getByRole("banner")).getByRole("link", { name: "Perfil y ajustes" }).getAttribute("href")).toBe("/app/ajustes");
});
test("an_icon_rail_shows_the_three_tabs_from_768_to_1023", () => {
  expect(shellMode(768, 1024)).toBe("rail");
  expect(shellMode(1023, 768)).toBe("rail");
  expect(shellMode(768, 500)).toBe("bottom-bar");
  render(<Shell>Contenido</Shell>);
  const nav = within(screen.getByRole("navigation", { name: "Navegación compacta" }));
  for (const label of ["Hoy", "Entreno", "Progreso"]) expect(nav.getByRole("link", { name: label })).toBeTruthy();
});
test("a_bottom_bar_shows_the_three_tabs_below_768", () => {
  expect(shellMode(390, 844)).toBe("bottom-bar");
  render(<Shell>Contenido</Shell>);
  const nav = within(screen.getByRole("navigation", { name: "Navegación inferior" }));
  for (const label of ["Hoy", "Entreno", "Progreso"]) expect(nav.getByRole("link", { name: label })).toBeTruthy();
  const queries = readCss("app/shell/shell.css").atRules;
  for (const feature of [`(min-width: ${TABLET_WIDTH}px)`, `(max-width: ${DESKTOP_WIDTH - 1}px)`, `(min-width: ${DESKTOP_WIDTH}px)`, `(min-height: ${MIN_RAIL_HEIGHT}px)`]) {
    expect(queries.some((query) => query.startsWith("@media") && query.includes(feature)), feature).toBe(true);
  }
});
test("nutricion_is_the_fourth_tab_in_the_sidebar_rail_and_bottom_bar", () => {
  render(<Shell>Contenido</Shell>);
  for (const name of ["Navegación lateral", "Navegación compacta", "Navegación inferior"]) {
    const nav = within(screen.getByRole("navigation", { name }));
    const links = nav.getAllByRole("link");
    expect(links.map(link => link.textContent?.trim())).toEqual(["Hoy", "Entreno", "Progreso", "Nutrición"]);
    expect(links[3].getAttribute("href")).toBe("/app/nutricion");
  }
  expect(tabForPath("/app/nutricion")?.id).toBe("nutricion");
  expect(titleForPath("/app/nutricion")).toBe("Nutrición");
});

const fourTabs = [["Hoy", "/app/hoy"], ["Entreno", "/app/entreno"], ["Progreso", "/app/progreso"], ["Nutrición", "/app/nutricion"]];
const readTabs = (name: string) => within(screen.getByRole("navigation", { name })).getAllByRole("link").map(link => [link.textContent?.trim(), link.getAttribute("href")]);
test("the_sidebar_lists_the_four_tabs_and_the_profile_opens_ajustes", () => {
  expect(shellMode(1280, 800)).toBe("sidebar");
  render(<Shell>Contenido</Shell>);
  expect(readTabs("Navegación lateral")).toEqual(fourTabs);
  expect(within(document.querySelector("aside.sidebar") as HTMLElement).queryByRole("link", { name: /Perfil/ })).toBeNull();
  expect(within(screen.getByRole("banner")).getByRole("link", { name: "Perfil y ajustes" }).getAttribute("href")).toBe("/app/ajustes");
});
test("an_icon_rail_shows_the_four_tabs_from_768_to_1023", () => {
  expect(shellMode(768, 1024)).toBe("rail");
  expect(shellMode(1023, 768)).toBe("rail");
  render(<Shell>Contenido</Shell>);
  expect(readTabs("Navegación compacta").map(([label]) => label)).toEqual(fourTabs.map(([label]) => label));
  expect(within(document.querySelector("aside.rail") as HTMLElement).queryByRole("link", { name: /Perfil/ })).toBeNull();
});
test("a_bottom_bar_shows_the_four_tabs_below_768", () => {
  expect(shellMode(390, 844)).toBe("bottom-bar");
  render(<Shell>Contenido</Shell>);
  expect(readTabs("Navegación inferior").map(([label]) => label)).toEqual(fourTabs.map(([label]) => label));
});

// A loaded profile, as the session guard leaves it.
function Member({ children }: { children: ReactNode }) {
  const { update } = useProfile();
  useLayoutEffect(() => update({ display_name: "Valentina Ruiz", timezone: "Europe/Madrid", units: "kg", locale: "es-ES", theme: "light" }), [update]);
  return <>{children}</>;
}

test("the_shell_and_ajustes_follow_the_v3_recipes", async () => {
  vi.stubGlobal("fetch", vi.fn(() => Promise.resolve(new Response(JSON.stringify({ unread_count: 3, items: [] })))));
  render(<ProfileProvider><Member><Shell><AjustesPage /></Shell></Member></ProfileProvider>);
  const css = readCss("app/shell/shell.css");

  // Sidebar and rail: flat on the muted canvas with a 1 px inset line; the active item carved.
  expect(css.rules(".sidebar, .rail", { media: null, match: "exact" })).toContainEqual(expect.objectContaining({ background: "var(--bg-canvas-muted)", "box-shadow": "inset -1px 0 0 var(--border-subtle)" }));
  expect(css.rules(".sidebar a, .rail a", { media: null, match: "exact" })).toContainEqual(expect.objectContaining({ "min-height": "44px", color: "var(--text-secondary)", "font-size": "var(--text-label)" }));
  expect(css.rules(".sidebar a:hover, .rail a:hover", { media: null, match: "exact" })).toContainEqual({ background: "var(--surface-muted)" });
  expect(css.rules(".sidebar a[aria-current], .rail a[aria-current]", { media: null, match: "exact" })).toContainEqual({ background: "var(--surface-card)", "box-shadow": "var(--shadow-carved)", color: "var(--text-primary)" });
  // No link of the shell is drawn as a button by shell.css: the raised faces come from app/ui.
  for (const declaration of css.declarations) {
    if (declaration.selectors.some((selector) => /(^|[\s>+~,(])a(?=$|[\s>+~),.:#[])|-entry|back-link/.test(selector))) expect(declaration.value, declaration.selectors.join(", ")).not.toMatch(/--action-primary|--surface-raised|--shadow-raised/);
  }

  // Rail: every label is a Tooltip inside its link, with no native title.
  const rail = document.querySelector("aside.rail") as HTMLElement;
  for (const link of within(rail).getAllByRole("link")) {
    expect(link.querySelector(":scope > .ui-tooltip")!.textContent).toBe(link.getAttribute("aria-label"));
    expect(link.getAttribute("title")).toBeNull();
  }
  expect(css.rules(".rail a", { media: null, match: "exact" })).toContainEqual(expect.objectContaining({ position: "relative" }));

  // Top bar: flat on the canvas; Asistente, Comunidad and the bell show a raised IconFace in their
  // 44 px link, the count is a count Badge, and the profile control shows the member's Avatar.
  const bar = css.rules(".top-bar", { media: null, match: "exact" })[0];
  expect(bar.background).toBeUndefined();
  expect(bar["box-shadow"]).toBeUndefined();
  expect(bar["min-height"]).toBe("calc(64px + env(safe-area-inset-top))");
  const header = screen.getByRole("banner");
  for (const name of ["Asistente", "Comunidad", /^Notificaciones/]) {
    const link = within(header).getByRole("link", { name });
    expect(link.querySelector(":scope > .ui-icon-face"), String(name)).not.toBeNull();
  }
  const bell = await within(header).findByRole("link", { name: "Notificaciones, 3 sin leer" });
  expect(bell.querySelector(".bell-badge > .ui-badge.ui-badge--count")!.textContent).toBe("3");
  for (const props of css.rules(".bell-badge")) for (const prop of ["background", "color", "border-radius", "font"]) expect(props[prop], prop).toBeUndefined();
  const profile = within(header).getByRole("link", { name: "Perfil y ajustes" });
  const avatar = profile.querySelector(":scope > svg.ui-avatar")!;
  expect(avatar.textContent).toBe("VR");
  expect(avatar.getAttribute("aria-hidden")).toBe("true");

  // Ajustes: the menu is a carved list of full-width rows and Cerrar sesión is the last control.
  const account = readCss("app/account/account.css");
  const menu = screen.getByRole("navigation", { name: "Secciones de ajustes" }).querySelector("ul")!;
  expect(menu.classList.contains("ui-card")).toBe(true);
  expect(menu.classList.contains("ui-card--carved")).toBe(true);
  expect(menu.querySelectorAll(":scope > li.ui-list-row--link > a.ui-list-row-link")).toHaveLength(4);
  const shared = readCss("app/ui/ui.css");
  expect(shared.rules(".ui-card--carved", { media: null, match: "exact" })).toContainEqual(expect.objectContaining({ background: "var(--surface-card)", "box-shadow": "var(--shadow-carved)" }));
  expect(shared.rules(".ui-card--carved", { media: null, match: "exact" })[0].border).toBeUndefined();
  expect(shared.rules(".ui-list-row-body, .ui-list-row-link", { media: null, match: "exact" })).toContainEqual(expect.objectContaining({ display: "flex", color: "inherit" }));
  expect(account.find(".account-menu", { match: "mentions" })).toEqual([]);
  const main = document.querySelector("main.shell-content") as HTMLElement;
  const controls = [...main.querySelectorAll("a, button")];
  expect(controls.map((control) => control.textContent?.replace("→", "").trim())).toEqual(["Perfil", "Preferencias", "Seguridad y sesiones", "Datos y privacidad", "Cerrar sesión"]);
  vi.unstubAllGlobals();
});
