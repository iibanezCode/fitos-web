// The /app/design catalog (DSN-R05): every app/ui component with its variants and states in a
// light and a dark panel, only for a signed-in member, unlisted and noindex.
import { createElement, type ReactNode } from "react";
import { afterEach, expect, test, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import * as ui from "../app/ui";
import { Catalog } from "../app/catalog/Catalog";
import DesignPage, { metadata } from "../app/app/design/page";
import AppLayout from "../app/app/layout";
import { Shell } from "../app/shell/Shell";
import { backForPath, destinations, titleForPath } from "../app/shell/destinations";
import { AuthError, auth } from "../app/auth/api";
import { injectStyles, readCss, readSource } from "./style-helper";

// Stable router and profile store, as in the app (see nav.test.tsx).
const nav = vi.hoisted(() => ({ path: "/app/design", router: { push: vi.fn(), replace: vi.fn(), refresh: vi.fn() } }));
vi.mock("next/navigation", () => ({ usePathname: () => nav.path, useRouter: () => nav.router, useSearchParams: () => new URLSearchParams() }));
const MEMBER = { id: "m1", email: "valentina.ruiz@example.com", display_name: "Valentina Ruiz", onboarded: true };
const profileStore = vi.hoisted(() => ({ status: "ready", profile: { display_name: "Valentina Ruiz", timezone: "Europe/Madrid", units: "kg" }, clear: vi.fn(), load: vi.fn(async () => {}) }));
vi.mock("../app/account/ProfileProvider", () => ({ ProfileProvider: ({ children }: { children: ReactNode }) => children, useProfile: () => profileStore, useUnits: () => "kg" }));
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  cleanup();
  nav.router.replace.mockClear();
  profileStore.clear.mockClear();
});
const quietFetch = () => vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({ unread_count: 0, items: [] }))));

type State = "busy" | "disabled" | "empty" | "error";
// One row per exported component: its variant names (from app/ui) and the states it has. A
// dialog is shown from its opener (per variant), which the test presses first.
const COMPONENTS: Record<string, { variants?: readonly string[]; variantClass?: string; states: State[]; opens?: Record<string, string> }> = {
  Button: { variants: ui.BUTTON_VARIANTS, states: ["busy", "disabled"] },
  ButtonLink: { variants: ui.BUTTON_VARIANTS, variantClass: "ui-button", states: [] },
  IconButton: { variants: ui.ICON_BUTTON_VARIANTS, states: ["disabled"] },
  Spinner: { states: [] },
  Card: { variants: ui.CARD_VARIANTS, states: [] },
  ListRow: { variants: ui.LIST_ROW_VARIANTS, states: [] },
  Stat: { variants: ui.STAT_SIZES, states: ["empty"] },
  Meter: { variants: ui.METER_VARIANTS, states: ["empty"] },
  Ring: { variants: ui.METER_VARIANTS, states: ["empty"] },
  Field: { states: ["disabled", "error"] },
  Select: { states: ["disabled", "error"] },
  Textarea: { states: ["disabled", "error"] },
  NumberField: { states: ["disabled", "error"] },
  Segmented: { variants: ui.SEGMENTED_VARIANTS, states: [] },
  Tabs: { states: [] },
  Badge: { variants: ui.BADGE_TONES, states: [] },
  Chip: { variants: ui.CHIP_VARIANTS, states: ["disabled"] },
  Callout: { variants: ui.CALLOUT_TONES, states: [] },
  RadioGroup: { states: ["disabled"] },
  Dialog: { states: [], opens: { "": "Abrir Dialog" } },
  ConfirmDialog: { variants: ui.CONFIRM_TONES, states: [], opens: { danger: "Abrir ConfirmDialog Peligro", primary: "Abrir ConfirmDialog Primario" } },
  Sheet: { states: [], opens: { "": "Abrir Sheet" } },
  Avatar: { variants: ui.AVATAR_TONES, states: [] },
  IconFace: { states: [] },
  Tooltip: { states: [] },
  Sparkline: { states: [] },
  MacroLine: { states: [] },
  Skeleton: { variants: ui.SKELETON_VARIANTS, states: [] },
  EmptyState: { states: [] },
  PageHeader: { states: [] },
  Timer: { variants: ui.TIMER_STATES, states: [] },
  ActionBar: { states: [] },
  Checkbox: { states: ["disabled"] },
  Figure: { states: ["empty"] },
  LineChart: { states: [] },
  BarChart: { states: [] },
  DataTable: { states: [] },
};
const kebab = (name: string) => name.replace(/[A-Z]/g, (letter, index) => (index ? "-" : "") + letter.toLowerCase());

function hasState(section: HTMLElement, root: string, state: State): boolean {
  const roots = [...section.querySelectorAll<HTMLElement>(`.${root}`)];
  if (state === "busy") return roots.some((element) => element.getAttribute("aria-busy") === "true");
  if (state === "empty") return roots.some((element) => element.classList.contains(`${root}--empty`));
  if (state === "disabled") return roots.some((element) => element.matches(":disabled") || element.querySelector(":disabled") !== null);
  return roots.some((element) =>
    [...element.querySelectorAll('[aria-invalid="true"]')].some((control) =>
      (control.getAttribute("aria-describedby") ?? "").split(" ").some((id) => {
        const message = id ? document.getElementById(id) : null;
        return message !== null && element.contains(message) && message.textContent!.trim() !== "";
      }),
    ),
  );
}

test("the_catalog_shows_every_component", () => {
  // The exported components: the PascalCase functions of app/ui. Each needs a row above.
  const exported = Object.entries(ui)
    .filter(([name, value]) => typeof value === "function" && /^[A-Z][a-z]/.test(name))
    .map(([name]) => name)
    .sort();
  expect(exported).toEqual(Object.keys(COMPONENTS).sort());

  const style = injectStyles("app/design/tokens.css", "app/design/scale.css", "app/ui/ui.css", "app/catalog/catalog.css");
  try {
    render(createElement(Catalog));
    expect(screen.getByRole("heading", { level: 1, name: "Catálogo de componentes" })).toBeTruthy();
    const tokens = readCss("app/design/tokens.css");
    const theme = { light: tokens.rules(":root", { media: null, match: "exact" })[0], dark: tokens.rules(".dark", { media: null, match: "exact" })[0] };
    const panels = { light: screen.getByRole("region", { name: "Claro" }), dark: screen.getByRole("region", { name: "Oscuro" }) };
    for (const [name, panel] of Object.entries(panels) as [keyof typeof panels, HTMLElement][]) {
      expect(panel.classList.contains(name), name).toBe(true);
      const computed = getComputedStyle(panel);
      for (const role of ["--bg-canvas", "--text-primary"]) expect(computed.getPropertyValue(role).trim().toUpperCase(), `${name} ${role}`).toBe(theme[name][role].toUpperCase());
      expect(theme.light["--bg-canvas"]).not.toBe(theme.dark["--bg-canvas"]);

      const sections = [...panel.querySelectorAll<HTMLElement>("[data-component]")];
      expect(sections.map((section) => section.dataset.component).sort(), name).toEqual(exported);
      for (const component of exported) {
        const row = COMPONENTS[component];
        const root = `ui-${kebab(component)}`;
        const section = sections.find((item) => item.dataset.component === component)!;
        expect(within(section).getByRole("heading", { level: 3, name: component })).toBeTruthy();
        if (row.opens) {
          expect(Object.keys(row.opens).filter(Boolean).sort(), `${name} ${component} openers`).toEqual([...(row.variants ?? [])].sort());
          for (const [variant, opener] of Object.entries(row.opens)) {
            fireEvent.click(within(section).getByRole("button", { name: opener }));
            const shown = section.querySelector<HTMLElement>(`.${root}`);
            expect(shown, `${name} ${component} opens ${root}`).not.toBeNull();
            expect(shown!.tagName, `${name} ${component}`).toBe("DIALOG");
            if (variant) expect(section.querySelector(`.${root}--${variant}`), `${name} ${component} ${variant}`).not.toBeNull();
          }
          continue;
        }
        expect(section.querySelector(`.${root}`), `${name} ${component} renders ${root}`).not.toBeNull();
        for (const variant of row.variants ?? []) expect(section.querySelector(`.${row.variantClass ?? root}--${variant}`), `${name} ${component} ${variant}`).not.toBeNull();
        for (const state of row.states) expect(hasState(section, root, state), `${name} ${component} ${state}`).toBe(true);
      }
    }
  } finally {
    style.remove();
  }
});

test("the_catalog_is_private_and_unlisted", async () => {
  quietFetch();
  nav.path = "/app/design";
  const page = () => createElement(AppLayout, null, createElement(DesignPage));

  // A visitor: the guard sends them to log in with the catalog as next, and the catalog never shows.
  const me = vi.spyOn(auth, "me").mockRejectedValueOnce(new AuthError("unauthenticated", 401));
  const visitor = render(page());
  await waitFor(() => expect(nav.router.replace).toHaveBeenCalledWith("/login?next=%2Fapp%2Fdesign"));
  expect(screen.queryByRole("heading", { name: "Catálogo de componentes" })).toBeNull();
  expect(profileStore.clear).toHaveBeenCalled();
  visitor.unmount();

  // A signed-in member: the catalog inside the shell, with none of the member's data.
  me.mockResolvedValue(MEMBER);
  render(page());
  const title = await screen.findByRole("heading", { level: 1, name: "Catálogo de componentes" });
  expect(title.closest("main.shell-content")).not.toBeNull();
  const catalog = title.closest(".catalog")!;
  for (const data of [MEMBER.display_name, MEMBER.email, "Valentina"]) expect(catalog.textContent, data).not.toContain(data);

  // Unlisted: no sidebar, rail, bottom bar or top bar entry links to it, on the catalog and elsewhere.
  const chrome = () => [
    screen.getByRole("navigation", { name: "Navegación lateral" }),
    screen.getByRole("navigation", { name: "Navegación compacta" }),
    screen.getByRole("navigation", { name: "Navegación inferior" }),
    document.querySelector<HTMLElement>("header.top-bar")!,
  ];
  const chromeLinks = () => chrome().flatMap((part) => [...part.querySelectorAll("a")].map((link) => link.getAttribute("href") ?? ""));
  expect(chromeLinks().length).toBeGreaterThan(8);
  expect(chromeLinks().filter((href) => href.startsWith("/app/design"))).toEqual([]);
  cleanup();
  nav.path = "/app/hoy";
  render(createElement(Shell, null, createElement("p", null, "Hoy")));
  expect(chromeLinks().filter((href) => href.startsWith("/app/design"))).toEqual([]);
  expect(destinations.filter((tab) => tab.href.startsWith("/app/design"))).toEqual([]);
  expect(titleForPath("/app/design")).toBe("FitOS");
  expect(backForPath("/app/design")).toBeNull();

  // Noindex, and no member data source: the page and the catalog import no profile or API module.
  expect(metadata.robots).toEqual({ index: false, follow: false });
  expect(readSource("app/app/design/page.tsx").imports.sort()).toEqual(["../../catalog/Catalog", "next"]);
  expect(readSource("app/catalog/Catalog.tsx").imports.sort()).toEqual(["../ui", "./catalog.css", "lucide-react", "react"]);
  nav.path = "/app/design";
});
