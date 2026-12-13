// Asistente on DESIGN.md v3.0 (nature-overhaul T11): the automated part of DSN-029 and the screen's
// height. The reviewer's pass at 390 and 1280 px in light and dark belongs to delivery.
import { afterEach, expect, test, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { Assistant } from "../app/assistant/Assistant";
import { Messages } from "../app/assistant/Messages";
import { Shell } from "../app/shell/Shell";
import AsistentePage from "../app/app/asistente/page";
import type { AssistantMessage } from "../app/assistant/types";
import { injectStyles, readCss } from "./style-helper";

vi.mock("next/navigation", () => ({ usePathname: () => "/app/asistente", useRouter: () => ({ push: vi.fn() }), useSearchParams: () => new URLSearchParams() }));
vi.mock("../app/account/ProfileProvider", () => ({ ProfileProvider: ({ children }: { children: ReactNode }) => children, useProfile: () => ({ profile: { timezone: "Europe/Madrid", display_name: "Álex" } }), useUnits: () => "kg" }));
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

const answer = (body: unknown, status = 200) => ({ ok: status >= 200 && status < 300, status, json: async () => body }) as Response;
const base: AssistantMessage = { id: "m", role: "assistant", text: "", range: null, facts: [], sources: [], refusal: null, action: null };
const proposal = { id: "a1", type: "log_meal", status: "pending", payload: { date: "2026-12-08", meal_id: "breakfast", entries: [{ food_id: "f1", name: "Yogur", quantity: 150, unit: "g", kcal: 120, protein: 7.5, carbs: 10.5, fat: 4.5, fiber: null }], unmatched: ["Fruta"] } };
const messages: AssistantMessage[] = [
  { ...base, id: "u1", role: "user", text: "¿Cuánto he entrenado esta semana?" },
  { ...base, id: "a1m", text: "Esta semana has completado 4 sesiones.", range: { from: "2026-12-07", to: "2026-12-12" }, facts: [{ label: "Sesiones", value: 4, unit: "sesiones" }, { label: "Volumen", value: 30589, unit: "kg" }], sources: [{ kind: "workout", id: "w1" }, { kind: "nutrition_day", date: "2026-12-08" }] },
  { ...base, id: "u2", role: "user", text: "Apunta mi desayuno" },
  { ...base, id: "a2m", text: "He preparado el registro.", action: proposal },
];
function server() {
  vi.stubGlobal("fetch", vi.fn((url: string, init?: RequestInit) => {
    if (url === "/api/ai/status") return Promise.resolve(answer({ enabled: true, provider: "fake", configured: true }));
    if (url === "/api/ai/conversations") return Promise.resolve(answer([{ id: "c1", title: "Mi semana", last_message_at: "2026-12-12T10:00:00Z" }]));
    if (url === "/api/ai/conversations/c1") return Promise.resolve(answer({ id: "c1", messages }));
    if (url === "/api/ai/actions/a1") return Promise.resolve(answer(proposal));
    if (url.endsWith("/messages") && init?.method === "POST") return Promise.resolve(answer({ degraded: { code: "provider_unavailable", message: "El asistente no está disponible ahora mismo." } }));
    return Promise.resolve(answer({ unread_count: 0, items: [] }));
  }));
}
const luminance = (color: string) => { const [r, g, b] = color.match(/\d+(\.\d+)?/g)!.slice(0, 3).map(Number).map((v) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const contrast = (a: string, b: string) => { const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };

test("asistente_follows_the_v3_recipes", async () => {
  server();
  render(<Assistant />);
  fireEvent.click(await screen.findByRole("button", { name: /Mi semana/ }));
  const log = screen.getByRole("log", { name: "Asistente" });
  const card = await within(log).findByRole("region", { name: "Acción propuesta" });
  await within(card).findByText("Yogur");
  fireEvent.change(screen.getByLabelText("Tu mensaje"), { target: { value: "¿Y hoy?" } });
  fireEvent.click(screen.getByRole("button", { name: "Enviar" }));
  const degraded = await screen.findByRole("alert");
  // Answers: carved wells under the decorative mark; the member's messages are the solid colour.
  const answers = [...log.querySelectorAll(".assistant-message.assistant")];
  expect(answers).toHaveLength(2);
  for (const item of answers) {
    expect(item.querySelector(".assistant-speaker")!.textContent).toBe("Asistente");
    expect(item.querySelector('.assistant-avatar[aria-hidden="true"] svg')).not.toBeNull();
    expect(item.querySelector(".assistant-bubble")).not.toBeNull();
  }
  expect([...log.querySelectorAll(".assistant-message.user .sr-only")].map((name) => name.textContent)).toEqual(["Tú", "Tú"]);
  const css = readCss("app/assistant/assistant.css");
  expect(css.rules(".assistant-bubble", { media: null, match: "exact" })).toContainEqual(expect.objectContaining({ background: "var(--surface-card)", "box-shadow": "var(--shadow-carved)" }));
  expect(css.rules(".assistant-message.user .assistant-bubble", { media: null, match: "exact" })).toContainEqual(expect.objectContaining({ background: "var(--action-primary)", color: "var(--on-action)" }));
  // Facts as compact Stats, sources as static Chips, the proposal a raised Card with one primary action.
  expect(log.querySelectorAll(".assistant-facts .ui-stat.ui-stat--compact")).toHaveLength(2);
  expect([...log.querySelectorAll(".assistant-facts .ui-stat-value")].map((value) => value.textContent)).toEqual(["4 sesiones", "30.589 kg"]);
  expect(within(screen.getByRole("group", { name: "Fuentes" })).getAllByText(/Entreno|Nutrición/).map((chip) => chip.className)).toEqual(["ui-chip ui-chip--static", "ui-chip ui-chip--static"]);
  expect(card.className).toContain("ui-card--raised");
  expect(card.querySelector(".assistant-eyebrow")!.textContent).toBe("Propuesta");
  expect(card.querySelectorAll(".ui-button--primary")).toHaveLength(1);
  expect(card.querySelector("ul.ui-card--carved")).not.toBeNull();
  expect(card.querySelector(".ui-callout--caution")!.textContent).toContain("Sin identificar: Fruta");
  // The composer: a growing Textarea with its counter and the primary round «Enviar».
  const field = screen.getByLabelText("Tu mensaje");
  expect(field.closest(".ui-textarea")).not.toBeNull();
  expect(field.closest(".assistant-composer")!.querySelector(".ui-textarea-count")!.textContent).toBe("7/2000");
  expect(screen.getByRole("button", { name: "Enviar" }).className).toContain("ui-icon-button--primary");
  // The degraded reply is a caution Callout with a secondary Reintentar.
  expect(degraded.className).toContain("ui-callout--caution");
  expect(within(degraded).getByRole("button", { name: "Reintentar" }).className).toContain("ui-button--secondary");
  // Every button and link of the screen is a shared control.
  const screenSection = screen.getByRole("region", { name: "Asistente" });
  const shared = ["ui-button", "ui-icon-button", "ui-list-row-button"];
  for (const control of screenSection.querySelectorAll("button, a")) expect(shared.some((name) => control.classList.contains(name)), control.outerHTML.slice(0, 80)).toBe(true);
  // assistant.css: text only in text roles, on-action or attention-text; nothing on surface-sunken; no
  // sideways scroll, literal z-index, .ui- selector or fixed width over 390 px; motion only without reduced motion.
  const colours = css.declarations.filter((declaration) => declaration.prop === "color").map((declaration) => declaration.value);
  expect(colours.filter((value) => !/^var\(--(text-(primary|secondary|tertiary)|on-action|attention-text)\)$/.test(value))).toEqual([]);
  expect(css.declarations.filter((declaration) => declaration.value.includes("--surface-sunken"))).toEqual([]);
  expect(css.declarations.filter((declaration) => declaration.prop === "overflow-x" || (declaration.prop === "overflow" && declaration.value !== "hidden"))).toEqual([]);
  expect(css.declarations.filter((declaration) => declaration.prop === "z-index")).toEqual([]);
  expect(css.list.flatMap((rule) => rule.selectors).filter((selector) => selector.includes(".ui-"))).toEqual([]);
  expect(css.lengths(["width", "min-width"]).filter((length) => length.place === "declaration" && length.unit === "px" && length.number > 390)).toEqual([]);
  const motion = css.declarations.filter((declaration) => declaration.prop.startsWith("animation") || declaration.prop.startsWith("transition"));
  expect(motion.length).toBeGreaterThan(0);
  for (const declaration of motion) expect(declaration.media.join(" "), declaration.selectors.join(", ")).toContain("prefers-reduced-motion: no-preference");
  cleanup();
  // The member's bubble, the one solid colour carrying body text: on-action on action-primary.
  const style = injectStyles("app/design/tokens.css", "app/design/scale.css", "app/ui/ui.css", "app/assistant/assistant.css");
  for (const theme of ["light", "dark"]) {
    document.documentElement.className = theme;
    const { container } = render(<Messages messages={[{ ...base, id: "u", role: "user", text: "¿Cuánto he entrenado?" }]} />);
    const bubble = container.querySelector(".assistant-message.user .assistant-bubble")!;
    const { color, backgroundColor } = getComputedStyle(bubble);
    expect(backgroundColor, theme).not.toMatch(/^(transparent|rgba\(.*,\s*0\))?$/);
    expect(contrast(color, backgroundColor), theme).toBeGreaterThanOrEqual(4.5);
    cleanup();
  }
  style.remove();
  document.documentElement.className = "";
});

test("the_chat_fills_the_screen_between_the_shell_bars", async () => {
  server();
  render(<Shell><AsistentePage /></Shell>);
  const section = screen.getByRole("region", { name: "Asistente" });
  expect(section.classList.contains("shell-fill")).toBe(true);
  expect(section.parentElement!.matches("main.shell-content")).toBe(true);
  expect(section.closest(".shell-body")!.querySelector(":scope > header.top-bar")).not.toBeNull();
  await screen.findByText("Mi semana");
  // shell.css owns the geometry: the body is a viewport-high column and the content takes the rest.
  const shell = readCss("app/shell/shell.css");
  expect(shell.rules(".shell-body:has(.shell-fill)", { media: null, match: "exact" })).toContainEqual({ display: "flex", "flex-direction": "column", height: "max(100dvh, 36rem)" });
  expect(shell.rules(".shell-body:has(.shell-fill) .shell-content", { media: null, match: "exact" })).toContainEqual(expect.objectContaining({ display: "flex", flex: "1", "flex-direction": "column", "min-height": "0" }));
  expect(shell.rules(".shell-fill", { media: null, match: "exact" })).toContainEqual({ flex: "1", "min-height": "0" });
  // assistant.css copies no offset of the shell: no viewport unit, safe area or bar height.
  const css = readCss("app/assistant/assistant.css");
  expect(css.declarations.filter((declaration) => /\d(d|s|l)?v(h|w|min|max)\b|env\(|64px/.test(declaration.value))).toEqual([]);
  // Inside, the screen and the chat are columns that end in the composer; only the log scrolls.
  expect(css.rules(".assistant-screen", { media: null, match: "exact" })).toContainEqual(expect.objectContaining({ display: "flex", "flex-direction": "column" }));
  expect(css.rules(".assistant-layout", { media: null, match: "exact" })).toContainEqual(expect.objectContaining({ flex: "1", "min-height": "0", "grid-template-rows": "minmax(0, 1fr)" }));
  const chat = section.querySelector(".assistant-chat")!;
  expect(chat.lastElementChild!.className).toBe("assistant-composer");
  expect(css.declarations.filter((declaration) => declaration.prop === "overflow-y").flatMap((declaration) => declaration.selectors).sort()).toEqual([".assistant-list", ".assistant-log", ".assistant-off"]);
});
