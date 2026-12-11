import { createElement } from "react";
import { afterEach, expect, test, vi } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import { Shell } from "../app/shell/Shell";
import { SegmentedControl } from "../app/shell/SegmentedControl";
import { destinations, tabForPath } from "../app/shell/destinations";
import { RoutineList } from "../app/routines/RoutineList";
import { routines } from "../app/routines/api";
import Library from "../app/app/entreno/ejercicios/page";

const nav = vi.hoisted(() => ({ path: "/app/entreno" }));
vi.mock("next/navigation", () => ({ usePathname: () => nav.path, useRouter: () => ({ push: vi.fn() }), useSearchParams: () => new URLSearchParams() }));
vi.mock("../app/account/ProfileProvider", () => ({ useProfile: () => ({ status: "ready", profile: { display_name: "Ana", timezone: "Europe/Madrid", units: "kg" }, clear: vi.fn() }), useUnits: () => "kg" }));
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); cleanup(); });

test("rutinas_links_to_the_library_and_it_is_not_a_destination", async () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({ unread_count: 0, items: [] }))));
  vi.spyOn(routines, "list").mockResolvedValue([{ id: "r1", name: "Torso A", exercise_count: 3, last_performed_at: null }]);
  const rutinas = render(createElement(RoutineList));
  const link = await screen.findByRole("link", { name: "Biblioteca de ejercicios" });
  const href = link.getAttribute("href")!;
  expect(href).toBe("/app/entreno/ejercicios");
  rutinas.unmount();
  expect(tabForPath(href)?.id).toBe("entreno");
  expect(destinations.map((tab) => tab.label)).toEqual(["Hoy", "Entreno", "Progreso", "Nutrición"]);
  const segments = render(createElement(SegmentedControl, { segment: "rutinas" }));
  expect(within(segments.container).getAllByRole("link").map((a) => a.textContent)).toEqual(["Rutinas", "Sesiones"]);
  segments.unmount();
  nav.path = href;
  vi.spyOn(routines, "library").mockResolvedValue([]);
  render(createElement(Shell, null, createElement(Library)));
  expect(await screen.findByRole("heading", { name: "Biblioteca de ejercicios", level: 1 })).toBeTruthy();
  const bottom = within(screen.getByRole("navigation", { name: "Navegación inferior" }));
  expect(bottom.getAllByRole("link").map((a) => a.textContent)).toEqual(["Hoy", "Entreno", "Progreso", "Nutrición"]);
  expect(bottom.getByRole("link", { name: "Entreno" }).getAttribute("aria-current")).toBe("page");
  expect(screen.queryByRole("navigation", { name: "Secciones de Entreno" })).toBeNull();
  nav.path = "/app/entreno";
});
