import { createElement } from "react";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { Shell } from "../app/shell/Shell";
import { reset } from "../app/shell/tab-memory";

const navigation = vi.hoisted(() => ({ pathname: "/app/entreno", push: vi.fn() }));
vi.mock("next/navigation", () => ({
  usePathname: () => navigation.pathname,
  useSearchParams: () => new URLSearchParams(window.location.search),
  useRouter: () => ({ push: navigation.push }),
}));

afterEach(() => {
  reset();
  vi.restoreAllMocks();
  navigation.push.mockReset();
});

test("each_tab_returns_to_its_own_stack_and_scroll", () => {
  reset();
  navigation.pathname = "/app/entreno";
  window.history.replaceState({}, "", "/app/entreno?segmento=sesiones");
  let scroll = 430;
  vi.spyOn(window, "scrollY", "get").mockImplementation(() => scroll);
  const scrollTo = vi.spyOn(window, "scrollTo").mockImplementation((_x, y) => { scroll = Number(y); });
  vi.spyOn(window, "requestAnimationFrame").mockImplementation((callback) => { callback(0); return 1; });
  const view = render(createElement(Shell, null, "Contenido"));
  const tab = (name: string) => within(screen.getByRole("navigation", { name: "Navegación lateral" })).getByRole("link", { name });
  const arrive = (href: string) => {
    const url = new URL(href, window.location.origin);
    navigation.pathname = url.pathname;
    window.history.replaceState({}, "", url.pathname + url.search);
    act(() => view.rerender(createElement(Shell, null, "Contenido")));
  };

  fireEvent.click(tab("Progreso"));
  expect(navigation.push).toHaveBeenLastCalledWith("/app/progreso", { scroll: false });
  arrive("/app/progreso");
  expect(scrollTo).toHaveBeenLastCalledWith(0, 0);

  // A detail is opened inside Progreso and scrolled before switching away.
  arrive("/app/progreso/detalle?periodo=semana");
  scroll = 120;
  fireEvent.click(tab("Entreno"));
  expect(navigation.push).toHaveBeenLastCalledWith("/app/entreno?segmento=sesiones", { scroll: false });
  arrive("/app/entreno?segmento=sesiones");
  expect(scrollTo).toHaveBeenLastCalledWith(0, 430);

  fireEvent.click(tab("Progreso"));
  expect(navigation.push).toHaveBeenLastCalledWith("/app/progreso/detalle?periodo=semana", { scroll: false });
  arrive("/app/progreso/detalle?periodo=semana");
  expect(scrollTo).toHaveBeenLastCalledWith(0, 120);
});
test("nutrition_tab_remembers_its_selected_date", () => {
  reset();navigation.pathname="/app/nutricion";
  window.history.replaceState({},"","/app/nutricion?fecha=2026-12-01");
  const view=render(createElement(Shell,null,"Contenido"));
  const nav=()=>within(screen.getByRole("navigation",{name:"Navegación lateral"}));
  fireEvent.click(nav().getByRole("link",{name:"Hoy"}));
  navigation.pathname="/app/hoy";window.history.replaceState({},"","/app/hoy");
  act(()=>view.rerender(createElement(Shell,null,"Contenido")));
  fireEvent.click(nav().getByRole("link",{name:"Nutrición"}));
  expect(navigation.push).toHaveBeenLastCalledWith("/app/nutricion?fecha=2026-12-01",{scroll:false});
});
