// Theme painted first (NAV-R05): the cookie theme is applied by the root layout's script
// before hydration on every screen, and a member's saved theme takes precedence and updates it.
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterAll, afterEach, beforeAll, expect, test, vi } from "vitest";
import { injectStyles, readCss } from "./style-helper";

// next/font/google only runs inside the Next compiler.
vi.mock("next/font/google", () => ({
  Fraunces: () => ({ variable: "fraunces-variable", className: "fraunces", style: {} }),
  Figtree: () => ({ variable: "figtree-variable", className: "figtree", style: {} }),
}));
const nav = vi.hoisted(() => ({ path: "/login", router: { push: () => {}, replace: (_: string) => {}, refresh: () => {} } }));
vi.mock("next/navigation", () => ({ usePathname: () => nav.path, useRouter: () => nav.router, useSearchParams: () => new URLSearchParams() }));

import RootLayout, { viewport } from "../app/layout";
import AppLayout from "../app/app/layout";
import { LoginForm } from "../app/auth/LoginForm";
import { RegisterForm } from "../app/auth/RegisterForm";
import { Preferences } from "../app/account/Preferences";
import AjustesPage from "../app/app/ajustes/page";
import { auth } from "../app/auth/api";
import { account, type Profile } from "../app/account/api";
import { THEME_COLORS, THEME_META_COLORS, type Theme } from "../app/design/theme";

let tokens: HTMLStyleElement;
beforeAll(() => { tokens = injectStyles("app/design/tokens.css"); });
afterAll(() => tokens.remove());
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });

const root = document.documentElement;
const member = { id: "1", email: "ana@example.com", display_name: "Ana", onboarded: true };
const profile: Profile = { display_name: "Ana", timezone: "Europe/Madrid", units: "kg", locale: "es-ES", theme: "dark" };

// The operating system's scheme as matchMedia reports it; the theme must never ask for it.
function systemPrefers(scheme: Theme) {
  const asked: string[] = [];
  vi.stubGlobal("matchMedia", (query: string) => {
    asked.push(query);
    return { matches: query.replace(/\s/g, "") === `(prefers-color-scheme:${scheme})`, media: query, addEventListener() {}, removeEventListener() {} };
  });
  return asked;
}

function storedTheme(): string | null {
  return /(?:^|;\s*)fitos_theme=([^;]*)/.exec(document.cookie)?.[1] ?? null;
}

// A new page load: nothing painted yet, the cookie as the browser keeps it, and the head that
// Next writes from the viewport export (one theme colour per system scheme).
function newDocument(cookie: Theme | null | "kept") {
  if (cookie !== "kept") document.cookie = cookie ? `fitos_theme=${cookie}; path=/` : "fitos_theme=; path=/; max-age=0";
  root.removeAttribute("data-theme");
  root.classList.remove("light", "dark");
  document.head.querySelectorAll('meta[name="theme-color"]').forEach((meta) => meta.remove());
  for (const entry of viewport.themeColor as { media: string; color: string }[]) {
    const meta = document.createElement("meta");
    meta.name = "theme-color";
    meta.content = entry.color;
    meta.media = entry.media;
    document.head.append(meta);
  }
}

// Runs the inline script of the root layout's <head> as the browser does, before any screen renders.
function runLayoutScript() {
  const markup = renderToStaticMarkup(RootLayout({ children: createElement("p", null, "Pantalla") }));
  const page = new DOMParser().parseFromString(markup, "text/html");
  const scripts = page.head.querySelectorAll("script");
  expect(scripts).toHaveLength(1);
  expect(page.body.querySelector("script")).toBeNull();
  new Function(scripts[0].textContent!)();
}

// The theme the tokens paint on <html>, and the theme colour the browser picks (the first matching meta).
function painted(): Theme {
  const canvas = getComputedStyle(root).getPropertyValue("--bg-canvas").trim().toUpperCase();
  const theme = (Object.keys(THEME_COLORS) as Theme[]).find((name) => THEME_COLORS[name] === canvas);
  expect(theme, canvas).toBeDefined();
  expect(getComputedStyle(root).colorScheme).toBe(theme);
  return theme!;
}
function themeColor(): string | undefined {
  const content = [...document.head.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')].find((meta) => !meta.media || window.matchMedia(meta.media).matches)?.content;
  const rgb = content && /^rgb\((\d+), (\d+), (\d+)\)$/.exec(content);
  return rgb ? "#" + rgb.slice(1).map((value) => Number(value).toString(16).padStart(2, "0")).join("").toUpperCase() : content;
}

// A client navigation: Next mounts its viewport metas again and unmounts the previous ones. React
// adopts an unowned <meta> whose name and content equal the one it mounts, so such a node goes too.
function nextNavigates() {
  const viewportColors = (viewport.themeColor as { color: string }[]).map((entry) => entry.color);
  document.head.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]').forEach((meta) => {
    if (viewportColors.includes(meta.getAttribute("content")!)) meta.remove();
  });
  for (const entry of viewport.themeColor as { media: string; color: string }[]) {
    const meta = document.createElement("meta");
    meta.name = "theme-color";
    meta.content = entry.color;
    meta.media = entry.media;
    document.head.append(meta);
  }
}

test("public_screens_use_the_last_chosen_theme", () => {
  const asked = systemPrefers("dark");
  // The script's theme colour can never be taken for one of Next's viewport metas.
  for (const theme of ["light", "dark"] as Theme[]) expect((viewport.themeColor as { color: string }[]).map((entry) => entry.color)).not.toContain(THEME_META_COLORS[theme]);
  // No automatic mode: tokens.css has no block that follows the system scheme.
  expect(readCss("app/design/tokens.css").atRules.filter((atRule) => atRule.includes("prefers-color-scheme"))).toEqual([]);
  const screens = [
    { path: "/login", view: LoginForm, heading: "Tu entrenamiento, a tu ritmo" },
    { path: "/registro", view: RegisterForm, heading: "Crea tu espacio" },
  ];
  for (const [cookie, expected] of [[null, "light"], ["dark", "dark"]] as const) {
    for (const item of screens) {
      newDocument(cookie);
      const before = asked.length;
      runLayoutScript();
      expect(asked.length, "the script never reads the system scheme").toBe(before);
      expect(painted(), `${item.path} before hydration`).toBe(expected);
      nav.path = item.path;
      const view = render(createElement(item.view));
      expect(screen.getByRole("heading", { level: 1, name: item.heading })).toBeTruthy();
      expect(painted(), item.path).toBe(expected);
      expect(themeColor(), item.path).toBe(THEME_COLORS[expected]);
      nextNavigates();
      expect(themeColor(), `${item.path} after a navigation`).toBe(THEME_COLORS[expected]);
      view.unmount();
    }
  }
  expect(storedTheme()).toBe("dark");
});

test("the_chosen_theme_is_painted_first", async () => {
  systemPrefers("light");
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({ unread_count: 0, items: [] }))));
  vi.spyOn(auth, "me").mockResolvedValue(member);
  vi.spyOn(account, "profile").mockResolvedValue(profile);
  const replace = vi.spyOn(nav.router, "replace");

  // First load of Hoy without a cookie: light until the profile arrives, then dark and stored.
  newDocument(null);
  runLayoutScript();
  expect(painted()).toBe("light");
  nav.path = "/app/hoy";
  const app = render(createElement(AppLayout, null, createElement("p", null, "Pantalla Hoy")));
  expect(await screen.findByText("Pantalla Hoy")).toBeTruthy();
  await waitFor(() => expect(storedTheme()).toBe("dark"));
  expect(painted()).toBe("dark");
  expect(themeColor()).toBe(THEME_COLORS.dark);
  nextNavigates();
  expect(themeColor()).toBe(THEME_COLORS.dark);
  app.unmount();

  // Reload: the stored theme is the first one painted, before any screen renders.
  newDocument("kept");
  runLayoutScript();
  expect(painted()).toBe("dark");
  expect(themeColor()).toBe(THEME_COLORS.dark);
  const again = render(createElement(AppLayout, null, createElement("p", null, "Pantalla Hoy")));
  expect(painted()).toBe("dark");
  await screen.findByText("Pantalla Hoy");
  expect(painted()).toBe("dark");

  // Log out from the end of Ajustes (D20): the profile is cleared and login keeps the stored theme,
  // on arrival and on a new load.
  vi.spyOn(auth, "logout").mockResolvedValue();
  nav.path = "/app/ajustes";
  again.rerender(createElement(AppLayout, null, createElement(AjustesPage)));
  expect(painted()).toBe("dark");
  fireEvent.click(await screen.findByRole("button", { name: "Cerrar sesión" }));
  await waitFor(() => expect(replace).toHaveBeenCalledWith("/login"));
  again.unmount();
  expect(root.classList.contains("dark")).toBe(false);
  nav.path = "/login";
  const login = render(createElement(LoginForm));
  expect(painted()).toBe("dark");
  login.unmount();
  newDocument("kept");
  runLayoutScript();
  expect(painted()).toBe("dark");

  // Choosing light in Preferencias updates the cookie and the next paint.
  vi.spyOn(account, "preferences").mockResolvedValue({ ...profile, theme: "light" });
  nav.path = "/app/ajustes/preferencias";
  const settings = render(createElement(AppLayout, null, createElement(Preferences)));
  fireEvent.click(await screen.findByLabelText("Claro"));
  fireEvent.click(screen.getByText("Guardar preferencias"));
  await screen.findByText("Preferencias guardadas");
  expect(account.preferences).toHaveBeenCalledWith("light");
  expect(storedTheme()).toBe("light");
  expect(painted()).toBe("light");
  expect(themeColor()).toBe(THEME_COLORS.light);
  nextNavigates();
  expect(themeColor()).toBe(THEME_COLORS.light);
  settings.unmount();
  newDocument("kept");
  runLayoutScript();
  expect(painted()).toBe("light");
  expect(themeColor()).toBe(THEME_COLORS.light);
});
