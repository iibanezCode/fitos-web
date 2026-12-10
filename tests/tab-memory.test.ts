import { StrictMode, createElement } from "react";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { Shell } from "../app/shell/Shell";
import { remember, reset } from "../app/shell/tab-memory";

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

function loadingPage(strict = false) {
  reset();
  navigation.pathname = "/app/entreno";
  window.history.replaceState({}, "", "/app/entreno?segmento=sesiones");
  let scroll = 430, max = 10000, now = 0, id = 0;
  const frames = new Map<number, FrameRequestCallback>();
  vi.spyOn(window, "scrollY", "get").mockImplementation(() => scroll);
  const scrollTo = vi.spyOn(window, "scrollTo").mockImplementation((_x, y) => { scroll = Math.min(Number(y), max); });
  vi.spyOn(window, "requestAnimationFrame").mockImplementation((callback) => { frames.set(++id, callback); return id; });
  vi.spyOn(window, "cancelAnimationFrame").mockImplementation((handle) => { frames.delete(handle); });
  vi.spyOn(performance, "now").mockImplementation(() => now);
  const tree = () => { const shell = createElement(Shell, null, "Contenido"); return strict ? createElement(StrictMode, null, shell) : shell; };
  const view = render(tree());
  const tab = (name: string) => within(screen.getByRole("navigation", { name: "Navegación lateral" })).getByRole("link", { name });
  const flush = (ms = 16) => { now += ms; const run = [...frames.values()]; frames.clear(); run.forEach((callback) => callback(now)); };
  const arrive = (href: string) => {
    const url = new URL(href, window.location.origin);
    navigation.pathname = url.pathname;
    window.history.replaceState({}, "", url.pathname + url.search);
    act(() => view.rerender(tree()));
  };
  // Progreso remembers 120 px inside a detail; the member leaves for Entreno and the content is still short when coming back.
  fireEvent.click(tab("Progreso"));
  arrive("/app/progreso");
  flush();
  arrive("/app/progreso/detalle?periodo=semana");
  scroll = 120;
  fireEvent.click(tab("Entreno"));
  arrive("/app/entreno?segmento=sesiones");
  flush();
  max = 0;
  scroll = 0;
  fireEvent.click(tab("Progreso"));
  return { view, tab, flush, frames, scrollTo, arrive, get scroll() { return scroll; }, grow: () => { max = 10000; } };
}

test("a_tab_restores_its_scroll_once_its_content_is_tall_enough", () => {
  const page = loadingPage();
  page.arrive("/app/progreso/detalle?periodo=semana");
  page.flush();
  expect(page.scroll).toBe(0);
  expect(page.frames.size).toBe(1);
  page.grow();
  page.flush();
  expect(page.scroll).toBe(120);
  expect(page.frames.size).toBe(0);
  const calls = page.scrollTo.mock.calls.length;
  page.flush();
  expect(page.scrollTo.mock.calls.length).toBe(calls);
});

test("the_scroll_restore_gives_up_after_two_seconds", () => {
  const page = loadingPage();
  page.arrive("/app/progreso/detalle?periodo=semana");
  page.flush();
  page.flush(2100);
  expect(page.frames.size).toBe(0);
  page.grow();
  page.flush();
  expect(page.scroll).toBe(0);
});

test("the_scroll_restore_stops_on_wheel_touch_keydown_unmount_and_a_newer_navigation", () => {
  for (const name of ["wheel", "touchstart", "keydown"]) {
    const page = loadingPage();
    page.arrive("/app/progreso/detalle?periodo=semana");
    page.flush();
    window.dispatchEvent(new Event(name));
    expect(page.frames.size).toBe(0);
    page.grow();
    page.flush();
    expect(page.scroll).toBe(0);
    cleanup();
    vi.restoreAllMocks();
  }
  let page = loadingPage();
  page.arrive("/app/progreso/detalle?periodo=semana");
  page.flush();
  page.view.unmount();
  expect(page.frames.size).toBe(0);
  page.grow();
  page.flush();
  expect(page.scroll).toBe(0);
  cleanup();
  vi.restoreAllMocks();
  page = loadingPage();
  page.arrive("/app/progreso/detalle?periodo=semana");
  page.flush();
  fireEvent.click(page.tab("Hoy"));
  expect(page.frames.size).toBe(0);
  page.grow();
  page.flush();
  expect(page.scroll).toBe(0);
});

test("the_scroll_restore_survives_a_rerender_with_the_same_href", () => {
  const page = loadingPage(true);
  page.arrive("/app/progreso/detalle?periodo=semana");
  page.flush();
  page.arrive("/app/progreso/detalle?periodo=semana");
  page.flush();
  expect(page.scroll).toBe(0);
  page.grow();
  page.flush();
  expect(page.scroll).toBe(120);
});

const DETAIL = "/app/progreso/detalle?periodo=semana";
function guardedPage() {
  reset();
  remember("progreso", DETAIL, 120);
  navigation.pathname = "/app/entreno";
  window.history.replaceState({}, "", "/app/entreno?segmento=sesiones");
  let scroll = 430, max = 0, now = 0, id = 0;
  const frames = new Map<number, FrameRequestCallback>();
  vi.spyOn(window, "scrollY", "get").mockImplementation(() => scroll);
  const scrollTo = vi.spyOn(window, "scrollTo").mockImplementation((_x, y) => { scroll = Math.min(Number(y), max); });
  vi.spyOn(window, "requestAnimationFrame").mockImplementation((callback) => { frames.set(++id, callback); return id; });
  vi.spyOn(window, "cancelAnimationFrame").mockImplementation((handle) => { frames.delete(handle); });
  vi.spyOn(performance, "now").mockImplementation(() => now);
  const mount = (strict = false) => {
    const shell = createElement(Shell, null, "Contenido");
    return render(strict ? createElement(StrictMode, null, shell) : shell);
  };
  const at = (href: string) => {
    const url = new URL(href, window.location.origin);
    navigation.pathname = url.pathname;
    window.history.replaceState({}, "", url.pathname + url.search);
  };
  const tab = (name: string) => within(screen.getByRole("navigation", { name: "Navegación lateral" })).getByRole("link", { name });
  const flush = (ms = 16) => { now += ms; const run = [...frames.values()]; frames.clear(); run.forEach((callback) => callback(now)); };
  return { mount, at, tab, flush, frames, scrollTo, advance: (ms: number) => { now += ms; }, grow: () => { max = 10000; }, get scroll() { return scroll; } };
}

test("the_tab_scroll_is_restored_after_the_shell_remounts", () => {
  const page = guardedPage();
  const old = page.mount();
  fireEvent.click(page.tab("Progreso"));
  old.unmount();
  page.at(DETAIL);
  page.mount();
  page.flush();
  expect(page.scroll).toBe(0);
  page.grow();
  page.flush();
  expect(page.scroll).toBe(120);
  expect(page.frames.size).toBe(0);
});

test("the_remounted_shell_restores_under_strict_mode", () => {
  const page = guardedPage();
  const old = page.mount();
  fireEvent.click(page.tab("Progreso"));
  old.unmount();
  page.at(DETAIL);
  page.mount(true);
  page.flush();
  page.grow();
  page.flush();
  expect(page.scroll).toBe(120);
});

test("an_old_shell_cleanup_cannot_cancel_the_new_restore", () => {
  const page = guardedPage();
  const old = page.mount();
  fireEvent.click(page.tab("Progreso"));
  page.at(DETAIL);
  const next = page.mount();
  page.flush();
  old.unmount();
  page.grow();
  page.flush();
  expect(page.scroll).toBe(120);
  next.unmount();
});

test("a_mount_at_another_href_discards_the_pending_scroll", () => {
  const page = guardedPage();
  const old = page.mount();
  fireEvent.click(page.tab("Progreso"));
  old.unmount();
  page.at("/app/hoy");
  const other = page.mount();
  page.flush();
  other.unmount();
  page.at(DETAIL);
  page.mount();
  page.grow();
  page.flush();
  expect(page.frames.size).toBe(0);
  expect(page.scrollTo).not.toHaveBeenCalled();
});

test("navigate_clears_a_stale_pending_scroll", () => {
  const page = guardedPage();
  const old = page.mount();
  fireEvent.click(page.tab("Progreso"));
  fireEvent.click(page.tab("Entreno"));
  old.unmount();
  page.at(DETAIL);
  page.mount();
  page.grow();
  page.flush();
  expect(page.scrollTo).not.toHaveBeenCalledWith(0, 120);
  expect(page.frames.size).toBe(0);
});

test("an_expired_pending_scroll_is_ignored", () => {
  const page = guardedPage();
  const old = page.mount();
  fireEvent.click(page.tab("Progreso"));
  old.unmount();
  page.advance(5001);
  page.at(DETAIL);
  page.mount();
  page.grow();
  page.flush();
  expect(page.scrollTo).not.toHaveBeenCalled();
  expect(page.frames.size).toBe(0);
});
