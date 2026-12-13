import { render, screen, within } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import { Shell } from "../app/shell/Shell";
import { DESKTOP_WIDTH, MIN_RAIL_HEIGHT, TABLET_WIDTH, shellMode } from "../app/shell/breakpoints";
import { readCss } from "./style-helper";
import { tabForPath, titleForPath } from "../app/shell/destinations";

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
