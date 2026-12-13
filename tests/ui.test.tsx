// Behaviour of the shared components that the catalog does not show (DSN-R04).
import { Fragment, createElement, useState } from "react";
import { expect, test, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { Dumbbell, Search } from "lucide-react";
import { AVATAR_SIZES, AVATAR_TONES, ActionBar, Avatar, Button, ButtonLink, Callout, Card, Checkbox, ConfirmDialog, EmptyState, Field, Figure, IconButton, IconFace, ListRow, MacroLine, Meter, NumberField, PageHeader, RadioGroup, Ring, Select, SKELETON_VARIANTS, Skeleton, Sparkline, Stat, Tabs, Textarea, Tooltip } from "../app/ui";
import { linearScale, smoothPath } from "../app/ui/chart";
import { avatarTone, initials } from "../app/ui/Avatar";
import { readCss } from "./style-helper";
import { DECIMAL_MESSAGE } from "../app/shared/decimal";

test("a_busy_button_keeps_its_name_and_ignores_clicks", () => {
  const click = vi.fn();
  const submit = vi.fn((event: Event) => event.preventDefault());
  render(
    createElement("form", { onSubmit: submit }, createElement(Button, { type: "submit", variant: "primary", busy: true, onClick: click }, "Guardar")),
  );
  const button = screen.getByRole("button", { name: "Guardar" });
  expect(button.getAttribute("aria-busy")).toBe("true");
  expect(button.getAttribute("aria-disabled")).toBe("true");
  expect(button.className).toContain("ui-button--busy");
  const spinner = button.querySelector(".ui-spinner")!;
  expect(spinner.getAttribute("aria-hidden")).toBe("true");
  fireEvent.click(button);
  expect(click).not.toHaveBeenCalled();
  expect(submit).not.toHaveBeenCalled();
});

test("tabs_move_with_the_arrow_keys_home_and_end", () => {
  const items = ["Buscar", "Escanear", "Manual"].map((label) => ({ id: label.toLowerCase(), label, content: createElement("p", null, `Panel ${label}`) }));
  render(createElement(Tabs, { label: "Fuentes", items }));
  const list = screen.getByRole("tablist", { name: "Fuentes" });
  const tabs = within(list).getAllByRole("tab");
  const selected = () => tabs.filter((tab) => tab.getAttribute("aria-selected") === "true").map((tab) => tab.textContent);
  const visible = () => screen.getAllByRole("tabpanel").map((panel) => panel.textContent);
  expect(selected()).toEqual(["Buscar"]);
  expect(visible()).toEqual(["Panel Buscar"]);
  for (const tab of tabs) {
    const panel = document.getElementById(tab.getAttribute("aria-controls")!)!;
    expect(panel.getAttribute("role")).toBe("tabpanel");
    expect(panel.getAttribute("aria-labelledby")).toBe(tab.id);
  }
  expect(tabs.map((tab) => tab.tabIndex)).toEqual([0, -1, -1]);
  fireEvent.keyDown(tabs[0], { key: "ArrowRight" });
  expect(selected()).toEqual(["Escanear"]);
  expect(document.activeElement).toBe(tabs[1]);
  fireEvent.keyDown(tabs[1], { key: "End" });
  expect(selected()).toEqual(["Manual"]);
  fireEvent.keyDown(tabs[2], { key: "ArrowRight" });
  expect(selected()).toEqual(["Buscar"]);
  fireEvent.keyDown(tabs[0], { key: "ArrowLeft" });
  expect(selected()).toEqual(["Manual"]);
  fireEvent.keyDown(tabs[2], { key: "Home" });
  expect(selected()).toEqual(["Buscar"]);
  expect(document.activeElement).toBe(tabs[0]);
  fireEvent.click(tabs[2]);
  expect(visible()).toEqual(["Panel Manual"]);
});

test("a_field_links_its_hint_and_error", () => {
  const view = render(createElement(Field, { label: "Correo", type: "email", hint: "Lo usas para entrar" }));
  const input = screen.getByLabelText("Correo") as HTMLInputElement;
  expect(input.type).toBe("email");
  expect(input.getAttribute("aria-invalid")).toBeNull();
  expect(document.getElementById(input.getAttribute("aria-describedby")!)!.textContent).toBe("Lo usas para entrar");
  view.rerender(createElement(Field, { label: "Correo", type: "email", hint: "Lo usas para entrar", error: "Escribe un correo válido" }));
  expect(input.getAttribute("aria-invalid")).toBe("true");
  const described = input.getAttribute("aria-describedby")!.split(" ").map((id) => document.getElementById(id)!.textContent);
  expect(described).toEqual(["Lo usas para entrar", "Escribe un correo válido"]);
  expect(screen.getByRole("alert").textContent).toBe("Escribe un correo válido");
});

test("the_number_field_reads_the_decimal_comma", () => {
  const seen: (number | null)[] = [];
  function Both() {
    const [text, setText] = useState("72,4");
    const [value, setValue] = useState<number | null>(76.8);
    return createElement(
      "div",
      null,
      createElement(NumberField, { label: "Peso texto", unit: "kg", value: text, onChange: setText }),
      createElement(NumberField, { label: "Peso número", unit: "kg", value, onValue: (next: number | null) => { seen.push(next); setValue(next); } }),
    );
  }
  render(createElement(Both));
  const text = screen.getByLabelText("Peso texto") as HTMLInputElement;
  const number = screen.getByLabelText("Peso número") as HTMLInputElement;
  expect(text.value).toBe("72,4");
  expect(number.value).toBe("76,8");
  for (const input of [text, number]) {
    expect(input.inputMode).toBe("decimal");
    expect(document.getElementById(input.getAttribute("aria-describedby")!)!.textContent).toBe("kg");
  }
  fireEvent.change(number, { target: { value: "77,05" } });
  expect(seen).toEqual([77.05]);
  fireEvent.change(text, { target: { value: "7,2,4" } });
  expect(text.getAttribute("aria-invalid")).toBe("true");
  expect(document.getElementById(text.getAttribute("aria-describedby")!)!.getAttribute("role")).toBe("alert");
  expect(screen.getByRole("alert").textContent).toBe(DECIMAL_MESSAGE);
});

test("meters_expose_their_value_and_the_over_state", () => {
  render(
    createElement(
      "div",
      null,
      createElement(Meter, { label: "Energía", value: 1480, max: 2180, valueText: "1.480 de 2.180 kcal" }),
      createElement(Meter, { label: "Sesiones", value: 4, max: 3, valueText: "4 de 3 sesiones" }),
      createElement(Meter, { label: "Agua", value: null, max: 8, valueText: "—" }),
      createElement(Ring, { label: "Semana", value: 2, max: 3, valueText: "2 de 3 sesiones", figure: "2/3" }),
      createElement(Ring, { label: "Mes", value: null, max: 12, valueText: "—" }),
    ),
  );
  const energy = screen.getByRole("meter", { name: "Energía" });
  expect([energy.getAttribute("aria-valuenow"), energy.getAttribute("aria-valuemin"), energy.getAttribute("aria-valuemax"), energy.getAttribute("aria-valuetext")]).toEqual(["1480", "0", "2180", "1.480 de 2.180 kcal"]);
  expect((energy.querySelector(".ui-meter-fill") as HTMLElement).style.inlineSize).toMatch(/^67\.8/);
  expect(screen.getByText("1.480 de 2.180 kcal")).toBeTruthy();
  const over = screen.getByRole("meter", { name: "Sesiones" });
  expect(over.closest(".ui-meter")!.className).toContain("ui-meter--over");
  expect((over.querySelector(".ui-meter-fill") as HTMLElement).style.inlineSize).toBe("100%");
  const empty = screen.getByRole("meter", { name: "Agua" });
  expect(empty.getAttribute("aria-valuenow")).toBeNull();
  expect(empty.getAttribute("aria-valuetext")).toBe("sin registro");
  expect(empty.querySelector(".ui-meter-fill")).toBeNull();
  expect(empty.closest(".ui-meter")!.className).toContain("ui-meter--empty");
  const ring = screen.getByRole("meter", { name: "Semana" });
  expect(ring.className).toContain("ui-ring--within");
  expect(ring.getAttribute("aria-valuetext")).toBe("2 de 3 sesiones");
  expect(ring.textContent).toBe("2/3");
  const month = screen.getByRole("meter", { name: "Mes" });
  expect(month.className).toContain("ui-ring--empty");
  expect(month.querySelector(".ui-ring-arc")).toBeNull();
});

test("a_button_is_found_by_its_own_text", () => {
  render(
    createElement(
      "div",
      null,
      createElement(Button, { icon: createElement(Search) }, "Buscar"),
      createElement(Button, { variant: "primary", busy: true }, "Guardar"),
      createElement(ButtonLink, { href: "/app/hoy" }, "Ir a Hoy"),
    ),
  );
  expect(screen.getByText("Buscar")).toBe(screen.getByRole("button", { name: "Buscar" }));
  expect(screen.getByText("Guardar")).toBe(screen.getByRole("button", { name: "Guardar" }));
  expect(screen.getByText("Ir a Hoy")).toBe(screen.getByRole("link", { name: "Ir a Hoy" }));
  expect(screen.getByRole("button", { name: "Buscar" }).querySelector(".ui-button-icon")!.getAttribute("aria-hidden")).toBe("true");
});

test("a_radio_group_is_a_labelled_set_of_radios", () => {
  function Choice({ disabled }: { disabled?: boolean }) {
    const [kind, setKind] = useState("strength");
    return createElement(RadioGroup, { label: "Tipo", value: kind, onChange: setKind, disabled, hint: "El tipo no se puede cambiar después.", options: [{ value: "strength", label: "Fuerza" }, { value: "cardio", label: "Cardio" }] });
  }
  const view = render(createElement(Choice));
  const group = screen.getByRole("group", { name: "Tipo" });
  const strength = within(group).getByRole("radio", { name: "Fuerza" }) as HTMLInputElement;
  const cardio = within(group).getByRole("radio", { name: "Cardio" }) as HTMLInputElement;
  expect(strength.checked).toBe(true);
  expect(strength.name).toBe(cardio.name);
  expect(document.getElementById(group.getAttribute("aria-describedby")!)!.textContent).toBe("El tipo no se puede cambiar después.");
  fireEvent.click(cardio);
  expect(cardio.checked).toBe(true);
  expect(strength.checked).toBe(false);
  view.unmount();
  render(createElement(Choice, { disabled: true }));
  for (const radio of screen.getAllByRole("radio")) expect((radio as HTMLInputElement).disabled).toBe(true);
});

test("a_confirm_dialog_orders_and_focuses_its_actions", () => {
  const confirm = vi.fn();
  const cancel = vi.fn();
  const view = render(createElement(ConfirmDialog, { title: "¿Eliminar registro?", confirmLabel: "Eliminar", onConfirm: confirm, onCancel: cancel }, "Dejará de aparecer en el historial."));
  let dialog = screen.getByRole("dialog", { name: "¿Eliminar registro?" });
  expect(dialog.className).toContain("ui-confirm-dialog--danger");
  expect(document.getElementById(dialog.getAttribute("aria-describedby")!)!.textContent).toBe("Dejará de aparecer en el historial.");
  expect([...dialog.querySelectorAll("button")].map((button) => button.textContent)).toEqual(["Cancelar", "Eliminar"]);
  expect(dialog.querySelector("button:last-of-type")!.textContent).toBe("Eliminar");
  expect(screen.getByRole("button", { name: "Eliminar" }).className).toContain("ui-button--danger");
  expect(document.activeElement).toBe(screen.getByRole("button", { name: "Cancelar" }));
  fireEvent.click(screen.getByRole("button", { name: "Eliminar" }));
  expect(confirm).toHaveBeenCalledTimes(1);
  fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
  expect(cancel).toHaveBeenCalledTimes(1);
  view.unmount();

  render(createElement(ConfirmDialog, { title: "Cambiar zona horaria", confirmLabel: "Confirmar y guardar", tone: "primary", focus: "confirm", alert: true, error: "No se ha podido guardar.", onConfirm: confirm, onCancel: cancel }));
  dialog = screen.getByRole("alertdialog", { name: "Cambiar zona horaria" });
  expect(dialog.className).toContain("ui-confirm-dialog--primary");
  expect(document.activeElement).toBe(screen.getByRole("button", { name: "Confirmar y guardar" }));
  expect(within(dialog).getByRole("alert").textContent).toContain("No se ha podido guardar.");
  cleanup();

  render(createElement(ConfirmDialog, { title: "Eliminar sesión", confirmLabel: "Eliminar sesión", canConfirm: false, busy: true, onConfirm: confirm, onCancel: cancel }));
  dialog = screen.getByRole("dialog", { name: "Eliminar sesión" });
  expect(within(dialog).getAllByRole("button").map((button) => button.textContent)).toEqual(["Cancelar"]);
  expect((screen.getByRole("button", { name: "Cancelar" }) as HTMLButtonElement).disabled).toBe(true);
  fireEvent.keyDown(dialog, { key: "Escape" });
  expect(cancel).toHaveBeenCalledTimes(1);
});

const MOTION = "(prefers-reduced-motion: no-preference)";

test("the_avatar_shows_initials_on_a_stable_tone", () => {
  expect(initials("Valentina Ruiz")).toBe("VR");
  expect(initials("Ana")).toBe("A");
  expect(initials("  álex   de la  díaz ")).toBe("ÁD");
  // The tone follows from the name: the same name, the same tone; every tone is reachable.
  for (const name of ["Ana", "Valentina Ruiz", "Luis Pérez"]) {
    expect(AVATAR_TONES).toContain(avatarTone(name));
    expect(avatarTone(name)).toBe(avatarTone(name));
  }
  expect(new Set(["Luis Pérez", "Ana López", "Elena Vidal"].map(avatarTone))).toEqual(new Set(AVATAR_TONES));
  const { container } = render(createElement(Avatar, { name: "Valentina Ruiz" }));
  const svg = container.querySelector("svg")!;
  expect(svg.getAttribute("width")).toBe("40");
  expect(svg.getAttribute("aria-hidden")).toBe("true");
  expect(svg.classList.contains(`ui-avatar--${avatarTone("Valentina Ruiz")}`)).toBe(true);
  expect(svg.textContent).toBe("VR");
  cleanup();
  // Initials in text-primary on each fill (no pair near the AA limit), raised small.
  const css = readCss("app/ui/ui.css");
  expect(css.rules(".ui-avatar-initials")).toContainEqual(expect.objectContaining({ fill: "var(--text-primary)", "font-family": "var(--font-body)", "font-weight": "600" }));
  const fills = { sage: "var(--action-pill)", terracotta: "var(--attention-soft)", sand: "var(--caution-soft)" };
  for (const tone of AVATAR_TONES) expect(css.rules(`.ui-avatar--${tone} .ui-avatar-fill`)).toContainEqual({ fill: fills[tone] });
  expect(css.rules(".ui-avatar")).toContainEqual(expect.objectContaining({ "box-shadow": "var(--shadow-raised-sm)" }));
});

test("the_avatar_has_a_profile_size_and_given_initials", () => {
  // DESIGN.md «Page structure»: 40 px in lists and the top bar, 64 px on profiles; the community
  // contract's initials (first two words) are drawn as given, the tone still follows the name.
  expect(AVATAR_SIZES).toEqual(["md", "lg"]);
  const { container } = render(createElement(Avatar, { name: "María José Pérez", initials: "MJ", size: "lg" }));
  const svg = container.querySelector("svg")!;
  expect(svg.getAttribute("width")).toBe("64");
  expect(svg.getAttribute("height")).toBe("64");
  expect(svg.getAttribute("viewBox")).toBe("0 0 40 40");
  expect(svg.classList.contains("ui-avatar--lg")).toBe(true);
  expect(svg.classList.contains(`ui-avatar--${avatarTone("María José Pérez")}`)).toBe(true);
  expect(svg.textContent).toBe("MJ");
  cleanup();
  const plain = render(createElement(Avatar, { name: "María José Pérez" })).container.querySelector("svg")!;
  expect(plain.getAttribute("width")).toBe("40");
  expect(plain.classList.contains("ui-avatar--md")).toBe(true);
  expect(plain.textContent).toBe("MP");
});

test("an_icon_face_is_a_raised_circle_inside_its_control", () => {
  render(createElement("a", { href: "/app/hoy", "aria-label": "Buscar" }, createElement(IconFace, { icon: createElement(Search, { size: 24 }) })));
  const link = screen.getByRole("link", { name: "Buscar" });
  const face = link.querySelector(".ui-icon-face")!;
  expect(face.getAttribute("aria-hidden")).toBe("true");
  expect(link.querySelector("svg")!.getAttribute("width")).toBe("24");
  expect(face.textContent).toBe("");
  cleanup();
  const css = readCss("app/ui/ui.css");
  // The same raised circle as the icon button, in one rule.
  expect(css.rules(".ui-icon-button, .ui-icon-face", { match: "exact" })).toContainEqual(expect.objectContaining({ width: "var(--control-height)", height: "var(--control-height)", "border-radius": "var(--radius-full)", background: "var(--surface-raised)", "box-shadow": "var(--shadow-raised-sm)" }));
  expect(css.rules(":active > .ui-icon-face", { media: null })).toContainEqual({ "box-shadow": "var(--shadow-pressed)" });
  expect(css.rules('[aria-current="page"] > .ui-icon-face')).toContainEqual({ background: "var(--surface-card)", "box-shadow": "var(--shadow-carved)" });
  // Lift and press move only without reduced motion.
  expect(css.rules(":hover > .ui-icon-face", { media: MOTION })).toContainEqual({ transform: "translateY(-1px)" });
  expect(css.rules(":hover > .ui-icon-face", { media: null })).toEqual([]);
  expect(css.declarations.filter((declaration) => declaration.prop === "transform" && declaration.selectors.some((selector) => selector.includes("ui-icon-face")) && !declaration.media.length)).toEqual([]);
});

test("a_tooltip_shows_on_hover_and_focus_only", () => {
  render(createElement("a", { href: "/app/hoy", "aria-label": "Hoy" }, "·", createElement(Tooltip, null, "Hoy")));
  const link = screen.getByRole("link", { name: "Hoy" });
  const tip = link.querySelector(".ui-tooltip")!;
  expect(tip.getAttribute("aria-hidden")).toBe("true");
  expect(tip.textContent).toBe("Hoy");
  // Escape hides it without moving the pointer or the focus; leaving or coming back resets it.
  fireEvent.pointerEnter(link);
  fireEvent.keyDown(document, { key: "Escape" });
  expect(tip.classList.contains("ui-tooltip--dismissed")).toBe(true);
  fireEvent.pointerLeave(link);
  expect(tip.classList.contains("ui-tooltip--dismissed")).toBe(false);
  fireEvent.keyDown(document, { key: "Escape" });
  expect(tip.classList.contains("ui-tooltip--dismissed")).toBe(true);
  fireEvent.focusIn(link);
  expect(tip.classList.contains("ui-tooltip--dismissed")).toBe(false);
  fireEvent.keyDown(document, { key: "Escape" });
  fireEvent.focusOut(link);
  expect(tip.classList.contains("ui-tooltip--dismissed")).toBe(false);
  fireEvent.keyDown(document, { key: "Enter" });
  expect(tip.classList.contains("ui-tooltip--dismissed")).toBe(false);
  cleanup();
  const css = readCss("app/ui/ui.css");
  expect(css.rules(".ui-tooltip", { media: null, match: "exact" })).toContainEqual(expect.objectContaining({ position: "absolute", visibility: "hidden", opacity: "0", "z-index": "var(--z-tooltip)", background: "var(--surface-raised)", "box-shadow": "var(--shadow-raised-sm)", "border-radius": "var(--radius-md)" }));
  expect(css.rules(":hover > .ui-tooltip:not(.ui-tooltip--dismissed), :focus-visible > .ui-tooltip:not(.ui-tooltip--dismissed)", { match: "exact" })).toContainEqual({ visibility: "visible", opacity: "1" });
  expect(css.rules(".ui-tooltip", { media: MOTION, match: "exact" })).toContainEqual({ transition: expect.stringMatching(/^opacity var\(--duration-fast\) var\(--ease-out\)/) });
  expect(css.declarations.filter((declaration) => declaration.prop === "transition" && declaration.selectors.includes(".ui-tooltip") && !declaration.media.length)).toEqual([]);
});

test("goal_meters_fill_when_the_goal_is_reached", () => {
  render(
    createElement(
      "div",
      null,
      createElement(Ring, { goal: true, label: "Pasado", value: 4, max: 3, valueText: "4 de 3 sesiones", figure: "4/3" }),
      createElement(Ring, { goal: true, label: "Justo", value: 3, max: 3, valueText: "3 de 3 sesiones", figure: "3/3" }),
      createElement(Ring, { goal: true, label: "Debajo", value: 2, max: 3, valueText: "2 de 3 sesiones", figure: "2/3" }),
      createElement(Meter, { goal: true, label: "Meta", value: 1, max: 1, valueText: "Meta alcanzada" }),
      createElement(Meter, { goal: true, label: "Media", value: 0.5, max: 1, valueText: "Faltan 2,3 kg" }),
      createElement(Ring, { label: "Límite", value: 4, max: 3, valueText: "4 de 3" }),
    ),
  );
  const ring = (name: string) => screen.getByRole("meter", { name });
  for (const name of ["Pasado", "Justo"]) {
    expect(ring(name).className, name).toContain("ui-ring--reached");
    expect(ring(name).className, name).not.toContain("ui-ring--over");
    const arc = ring(name).querySelector(".ui-ring-arc")!;
    const [dash, gap] = arc.getAttribute("stroke-dasharray")!.split(" ").map(Number);
    expect(dash).toBeCloseTo(gap, 5);
  }
  expect(ring("Pasado").getAttribute("aria-valuenow")).toBe("4");
  expect(ring("Debajo").className).toContain("ui-ring--within");
  expect(ring("Límite").className).toContain("ui-ring--over");
  const meta = screen.getByRole("meter", { name: "Meta" });
  expect(meta.closest(".ui-meter")!.className).toContain("ui-meter--reached");
  expect((meta.querySelector(".ui-meter-fill") as HTMLElement).style.inlineSize).toBe("100%");
  const half = screen.getByRole("meter", { name: "Media" });
  expect(half.closest(".ui-meter")!.className).toContain("ui-meter--within");
  expect(half.getAttribute("aria-valuetext")).toBe("Faltan 2,3 kg");
  expect((half.querySelector(".ui-meter-fill") as HTMLElement).style.inlineSize).toBe("50%");
  cleanup();
  const css = readCss("app/ui/ui.css");
  expect(css.rules(".ui-meter--reached .ui-meter-fill")).toContainEqual({ background: "var(--action-primary)" });
  expect(css.rules(".ui-ring--reached .ui-ring-arc")).toContainEqual({ stroke: "var(--action-primary)" });
});

test("chart_paths_are_smooth_without_overshoot", () => {
  const scale = linearScale([70, 80], [48, 0]);
  expect(scale(70)).toBe(48);
  expect(scale(80)).toBe(0);
  expect(scale(75)).toBe(24);
  expect(linearScale([5, 5], [40, 0])(5)).toBe(20);
  expect(smoothPath([[0, 0]])).toBe("");
  expect(smoothPath([[0, 10], [30, 20]])).toBe("M0 10 C10 13.3 20 16.7 30 20");
  const points: [number, number][] = [[0, 40], [10, 10], [20, 12], [30, 12], [40, 30], [50, 5]];
  const path = smoothPath(points);
  expect(path.startsWith("M0 40 ")).toBe(true);
  expect(path.endsWith(" 50 5")).toBe(true);
  const segments = path.split(" C").slice(1).map((segment) => segment.split(" ").map(Number));
  expect(segments).toHaveLength(points.length - 1);
  segments.forEach(([, c1y, , c2y], index) => {
    const [low, high] = [Math.min(points[index][1], points[index + 1][1]), Math.max(points[index][1], points[index + 1][1])];
    for (const y of [c1y, c2y]) {
      expect(y, `segment ${index}`).toBeGreaterThanOrEqual(low - 0.05);
      expect(y, `segment ${index}`).toBeLessThanOrEqual(high + 0.05);
    }
  });
  // A flat stretch stays flat.
  expect(segments[2][1]).toBe(12);
  expect(segments[2][3]).toBe(12);
});

test("a_sparkline_draws_the_trend_and_the_goal", () => {
  const values = [81.6, 80.9, 80.1, 79.3];
  const view = render(createElement("div", null, createElement(Sparkline, { values, goal: 77 })));
  const svg = view.container.querySelector("svg.ui-sparkline")!;
  expect(svg.getAttribute("aria-hidden")).toBe("true");
  expect(svg.getAttribute("focusable")).toBe("false");
  const [, , width, height] = svg.getAttribute("viewBox")!.split(" ").map(Number);
  const line = svg.querySelector(".ui-sparkline-line")!;
  expect(line.getAttribute("pathLength")).toBe("1");
  const d = line.getAttribute("d")!;
  const ends = [d.slice(1).split(" ").slice(0, 2), d.split(" ").slice(-2)].map((pair) => pair.map(Number));
  // One segment per pair of values; the line falls with the weight, the goal sits lowest.
  expect(d.split(" C")).toHaveLength(values.length);
  expect(ends[1][1]).toBeGreaterThan(ends[0][1]);
  const goal = svg.querySelector(".ui-sparkline-goal")!;
  const goalY = Number(goal.getAttribute("y1"));
  expect(goalY).toBeGreaterThan(ends[1][1]);
  expect(goalY).toBeLessThanOrEqual(height);
  expect(Number(goal.getAttribute("x2"))).toBeLessThanOrEqual(width);
  const end = svg.querySelector(".ui-sparkline-end")!;
  expect(Number(end.getAttribute("cx"))).toBeCloseTo(ends[1][0], 1);
  expect(Number(end.getAttribute("cy"))).toBeCloseTo(ends[1][1], 1);
  cleanup();
  const bare = render(createElement("div", null, createElement(Sparkline, { values })));
  expect(bare.container.querySelector(".ui-sparkline-goal")).toBeNull();
  cleanup();
  const single = render(createElement("div", null, createElement(Sparkline, { values: [79.3], goal: 77 })));
  expect(single.container.querySelector("svg")).toBeNull();
  cleanup();
  const css = readCss("app/ui/ui.css");
  expect(css.rules(".ui-sparkline-line", { media: null, match: "exact" })).toContainEqual(expect.objectContaining({ fill: "none", stroke: "var(--action-primary)" }));
  expect(css.rules(".ui-sparkline-goal", { media: null, match: "exact" })).toContainEqual(expect.objectContaining({ stroke: "var(--attention)", "stroke-dasharray": "3 3" }));
  // The stroke draws on entry only without reduced motion; otherwise it is complete from the start.
  expect(css.rules(".ui-sparkline-line", { media: MOTION, match: "exact" })).toContainEqual({ "stroke-dasharray": "1", "stroke-dashoffset": "1", animation: "ui-sparkline-draw var(--duration-draw) var(--ease-out) forwards" });
  expect(css.declarations.filter((declaration) => ["stroke-dashoffset", "animation"].includes(declaration.prop) && declaration.selectors.includes(".ui-sparkline-line") && !declaration.media.length)).toEqual([]);
});

test("the_macro_line_lists_the_macros", () => {
  const view = render(
    createElement(
      "div",
      null,
      createElement(MacroLine, { protein: 96, carbs: 148, fat: 34, digits: 0 }),
      createElement(MacroLine, { protein: 96.4, carbs: 148.25, fat: 34, fiber: 21.5 }),
      createElement(MacroLine, { protein: 96, carbs: 148, fat: 34, fiber: null }),
    ),
  );
  const lines = [...view.container.querySelectorAll(".ui-macro-line")];
  expect(lines.map((line) => line.textContent)).toEqual([
    "Proteína 96 g · Carbohidratos 148 g · Grasas 34 g",
    "Proteína 96,4 g · Carbohidratos 148,3 g · Grasas 34,0 g · Fibra 21,5 g",
    "Proteína 96,0 g · Carbohidratos 148,0 g · Grasas 34,0 g",
  ]);
  for (const separator of lines[1].querySelectorAll(".ui-macro-line-separator")) expect(separator.getAttribute("aria-hidden")).toBe("true");
});

test("a_stat_reads_its_value_and_unit_apart", () => {
  const view = render(createElement(Stat, { label: "Peso", value: "76,8", unit: "kg" }));
  expect(view.container.querySelector(".ui-stat-figure")!.textContent).toBe("76,8 kg");
});

// ---- nature-overhaul T10: the pieces of Entreno ----

test("a_checkbox_shows_its_label_and_state", () => {
  function Done() {
    const [checked, setChecked] = useState(false);
    return createElement("div", null,
      createElement(Checkbox, { label: "Completada", "aria-label": "Marcar serie 1 como completada", checked, onChange: (event: { target: HTMLInputElement }) => setChecked(event.target.checked) }),
      createElement(Checkbox, { label: "Bloqueada", checked: true, disabled: true, onChange: () => {} }));
  }
  render(createElement(Done));
  const box = screen.getByRole("checkbox", { name: "Marcar serie 1 como completada" }) as HTMLInputElement;
  const label = box.closest("label")!;
  expect(label.className).toContain("ui-checkbox");
  expect(label.firstChild!.textContent).toBe("Completada");
  expect(box.className).toBe("ui-checkbox-input");
  expect(box.checked).toBe(false);
  fireEvent.click(box);
  expect(box.checked).toBe(true);
  fireEvent.click(within(label).getByText("Completada"));
  expect(box.checked).toBe(false);
  const blocked = screen.getByRole("checkbox", { name: "Bloqueada" }) as HTMLInputElement;
  expect(blocked.disabled).toBe(true);
  expect(blocked.checked).toBe(true);
  expect(blocked.closest("label")!.className).toContain("ui-checkbox--disabled");
  const css = readCss("app/ui/ui.css");
  expect(css.rules(".ui-checkbox", { media: null, match: "exact" })).toContainEqual(expect.objectContaining({ "min-height": "var(--control-height)", "justify-items": "center", "align-items": "center" }));
  expect(css.rules(".ui-checkbox-input", { media: null, match: "exact" })).toContainEqual(expect.objectContaining({ width: "var(--icon-lg)", height: "var(--icon-lg)", "box-shadow": "var(--shadow-carved-sm)" }));
  expect(css.rules(".ui-checkbox-input:checked", { media: null, match: "exact" })).toContainEqual(expect.objectContaining({ background: "var(--action-primary)" }));
});

test("the_action_bar_lays_out_its_actions", () => {
  render(createElement(ActionBar, null, createElement(Button, { variant: "primary" }, "Terminar sesión"), createElement(Button, { variant: "danger" }, "Descartar sesión")));
  const finish = screen.getByRole("button", { name: "Terminar sesión" });
  const bar = finish.closest("footer")!;
  expect(bar.className).toBe("ui-action-bar");
  expect([...bar.children].map((child) => child.textContent)).toEqual(["Terminar sesión", "Descartar sesión"]);
  const css = readCss("app/ui/ui.css");
  expect(css.rules(".ui-action-bar", { media: null, match: "exact" })).toContainEqual(expect.objectContaining({
    position: "sticky",
    bottom: "calc(var(--space-sm) + env(safe-area-inset-bottom))",
    "z-index": "var(--z-sticky)",
    "grid-auto-flow": "column",
    "grid-auto-columns": "minmax(0, 1fr)",
    padding: "var(--space-sm)",
    background: "var(--surface-raised)",
    "box-shadow": "var(--shadow-raised)",
  }));
  expect(css.find(".ui-action-bar", { match: "mentions" }).filter((rule) => rule.media.length)).toEqual([]);
});

test("a_callout_title_can_be_a_heading", () => {
  const view = render(createElement(Callout, { tone: "error", alert: true, level: 2, title: "No se ha podido archivar la rutina" }, "Comprueba tu conexión e inténtalo de nuevo."));
  const alert = screen.getByRole("alert");
  const heading = within(alert).getByRole("heading", { level: 2, name: "No se ha podido archivar la rutina" });
  expect(heading.className).toBe("ui-callout-title");
  view.rerender(createElement(Callout, { tone: "info", title: "Rutina archivada" }));
  expect(screen.queryByRole("heading")).toBeNull();
  expect(screen.getByText("Rutina archivada").tagName).toBe("P");
  view.rerender(createElement(Callout, { tone: "caution", level: 3, title: "Esta sesión cambió en otro dispositivo" }));
  expect(screen.getByRole("heading", { level: 3 }).textContent).toBe("Esta sesión cambió en otro dispositivo");
  expect(readCss("app/ui/ui.css").rules(".ui-callout-title", { media: null, match: "exact" })).toContainEqual(expect.objectContaining({ "font-family": "var(--font-body)", "font-size": "var(--text-body)" }));
});

test("a_figure_reads_as_a_term_and_its_value", () => {
  const view = render(createElement("dl", { className: "stats" },
    createElement(Figure, { label: "Distancia", value: "5,20 km", missing: "Sin registro" }),
    createElement(Figure, { label: "Pulsaciones medias", value: null, missing: "Sin registro" })));
  const list = view.container.querySelector("dl.stats")!;
  const cells = [...list.children] as HTMLElement[];
  expect(cells.map((cell) => cell.className)).toEqual(["ui-figure", "ui-figure ui-figure--empty"]);
  expect(cells.map((cell) => [...cell.children].map((child) => child.tagName))).toEqual([["DT", "DD"], ["DT", "DD"]]);
  expect(cells.map((cell) => [cell.querySelector("dt")!.textContent, cell.querySelector("dd")!.textContent])).toEqual([["Distancia", "5,20 km"], ["Pulsaciones medias", "Sin registro"]]);
  expect(screen.getByText("5,20 km").tagName).toBe("DD");
  expect(screen.getByText("Distancia").closest("dl")).toBe(list);
  const css = readCss("app/ui/ui.css");
  expect(css.rules(".ui-figure-value", { media: null, match: "exact" })).toContainEqual(expect.objectContaining({ "font-family": "var(--font-display)", "font-variant-numeric": "tabular-nums", "overflow-wrap": "anywhere" }));
  expect(css.rules(".ui-figure", { media: null, match: "exact" })).toContainEqual(expect.objectContaining({ "border-top": "1px solid var(--border-subtle)" }));
  expect(css.find(".ui-figure", { match: "mentions" }).flatMap((rule) => rule.declarations).filter((declaration) => /^background/.test(declaration.prop))).toEqual([]);
});

test("a_field_error_is_the_alert_itself", () => {
  render(createElement("div", null,
    createElement(Field, { label: "Nombre", error: "Escribe un nombre" }),
    createElement(Select, { label: "Actividad", error: "Elige una actividad", children: createElement("option", null, "Correr") }),
    createElement(Textarea, { label: "Notas", error: "Las notas admiten hasta 500 caracteres." }),
    createElement(NumberField, { label: "Peso", unit: "kg", value: "", onChange: () => {}, error: "Indica el peso" })));
  for (const [label, text] of [["Nombre", "Escribe un nombre"], ["Actividad", "Elige una actividad"], ["Notas", "Las notas admiten hasta 500 caracteres."], ["Peso", "Indica el peso"]]) {
    const message = screen.getByText(text);
    expect(message.getAttribute("role"), label).toBe("alert");
    expect(message.className, label).toBe("ui-field-error");
    expect(message.querySelector("span"), label).toBeNull();
    expect(message.querySelector("svg")!.getAttribute("aria-hidden"), label).toBe("true");
    const control = screen.getByLabelText(label);
    expect(control.getAttribute("aria-invalid"), label).toBe("true");
    expect(control.getAttribute("aria-describedby")!.split(" ").at(-1), label).toBe(message.id);
  }
});

test("a_field_keeps_the_callers_description", () => {
  const view = render(createElement("div", null,
    createElement("p", { id: "duration-note" }, "Horas y minutos"),
    createElement(Field, { label: "Horas", error: "La duración debe ser de entre 1 minuto y 24 horas.", errorId: "duration-error" }),
    createElement(Field, { label: "Minutos", "aria-invalid": true, "aria-describedby": "duration-error" }),
    createElement(Select, { label: "Actividad", hint: "Solo cardio", "aria-describedby": "duration-note", children: createElement("option", null, "Correr") }),
    createElement(Textarea, { label: "Notas", "aria-describedby": "duration-note", error: "Demasiado largo" }),
    createElement(NumberField, { label: "Distancia", unit: "km", value: "", onChange: () => {}, "aria-describedby": "duration-note", hint: "Coma decimal" })));
  const ids = (label: string) => screen.getByLabelText(label).getAttribute("aria-describedby")!.split(" ");
  const texts = (label: string) => ids(label).map((id) => document.getElementById(id)!.textContent);
  expect(ids("Horas")).toEqual(["duration-error"]);
  expect(screen.getByText("La duración debe ser de entre 1 minuto y 24 horas.").id).toBe("duration-error");
  expect(ids("Minutos")).toEqual(["duration-error"]);
  expect(screen.getByLabelText("Minutos").getAttribute("aria-invalid")).toBe("true");
  expect(texts("Actividad")).toEqual(["Horas y minutos", "Solo cardio"]);
  expect(texts("Notas")).toEqual(["Horas y minutos", "Demasiado largo"]);
  expect(texts("Distancia")).toEqual(["Horas y minutos", "km", "Coma decimal"]);
  view.rerender(createElement(Field, { label: "Horas" }));
  expect(screen.getByLabelText("Horas").hasAttribute("aria-describedby")).toBe(false);
});

// ---- nature-overhaul T11: the pieces of the chat ----

test("a_list_row_can_select_with_a_button", () => {
  const select = vi.fn();
  render(createElement(Card, { as: "ul", "aria-label": "Conversaciones", children: createElement(Fragment, null,
    createElement(ListRow, { title: "Tres", detail: "09/12/2026", onSelect: select, selected: true, action: createElement(IconButton, { variant: "quiet", label: "Eliminar", icon: createElement(Search) }) }),
    createElement(ListRow, { title: "Dos", detail: "08/12/2026", onSelect: select, disabled: true })) }));
  const [first, second] = screen.getAllByRole("button", { name: /Tres|Dos/ });
  // The whole row is the button; its first span is the title, then the detail.
  expect(first.className).toBe("ui-list-row-button");
  expect(first.querySelector("span")!.textContent).toBe("Tres");
  expect(first.querySelector(".ui-list-row-detail")!.textContent).toBe("09/12/2026");
  expect(first.getAttribute("aria-current")).toBe("true");
  expect(first.closest("li")!.className).toContain("ui-list-row--selected");
  expect(second.getAttribute("aria-current")).toBeNull();
  expect(second.closest("li")!.className).toContain("ui-list-row--button");
  // The action sits beside the button, not inside it.
  const remove = screen.getByRole("button", { name: "Eliminar" });
  expect(first.contains(remove)).toBe(false);
  expect(remove.closest(".ui-list-row-action")).not.toBeNull();
  fireEvent.click(first);
  expect(select).toHaveBeenCalledTimes(1);
  fireEvent.click(second);
  expect(select).toHaveBeenCalledTimes(1);
  expect((second as HTMLButtonElement).disabled).toBe(true);
  const css = readCss("app/ui/ui.css");
  expect(css.rules(".ui-list-row-button", { media: null, match: "exact" })).toContainEqual(expect.objectContaining({ "min-height": "var(--control-height)", "text-align": "left" }));
  expect(css.rules(".ui-icon-button--primary", { media: null, match: "exact" })).toContainEqual({ background: "var(--action-primary)", color: "var(--on-action)" });
  cleanup();
});

test("a_textarea_can_hide_its_label_and_count", () => {
  function Message() {
    const [text, setText] = useState("");
    return createElement(Textarea, { label: "Tu mensaje", hideLabel: true, grow: true, counter: true, rows: 1, maxLength: 2000, "aria-describedby": "fuera", value: text, onChange: (event: { target: HTMLTextAreaElement }) => setText(event.target.value) });
  }
  render(createElement("div", null, createElement("p", { id: "fuera" }, "Nota"), createElement(Message)));
  const field = screen.getByLabelText("Tu mensaje") as HTMLTextAreaElement;
  const label = document.querySelector(`label[for="${field.id}"]`)!;
  expect(label.className).toContain("sr-only");
  const count = field.parentElement!.querySelector(".ui-textarea-count")!;
  expect(count.textContent).toBe("0/2000");
  expect(field.getAttribute("aria-describedby")!.split(" ")).toEqual(["fuera", count.id]);
  fireEvent.change(field, { target: { value: "Hola" } });
  expect(count.textContent).toBe("4/2000");
  // Without counter or hideLabel nothing changes for existing callers.
  cleanup();
  render(createElement(Textarea, { label: "Notas", defaultValue: "x" }));
  const plain = screen.getByLabelText("Notas");
  expect(plain.parentElement!.className).toContain("ui-field");
  expect(document.querySelector(".ui-textarea-count")).toBeNull();
  expect(document.querySelector("label")!.className).not.toContain("sr-only");
  const css = readCss("app/ui/ui.css");
  expect(css.rules(".ui-textarea .ui-control--grow", { media: null, match: "exact" })).toContainEqual(expect.objectContaining({ "min-height": "var(--control-height-lg)", "max-height": "12rem", "overflow-y": "auto" }));
  cleanup();
});

test("a_skeleton_names_its_status_and_hides_its_blocks", () => {
  for (const variant of SKELETON_VARIANTS) {
    render(createElement(Skeleton, { variant, label: "Cargando tus sesiones…" }));
    // One status, named by its own text (a status takes no name from content), blocks hidden from readers.
    const status = screen.getByRole("status", { name: "Cargando tus sesiones…" });
    expect(status.textContent, variant).toBe("Cargando tus sesiones…");
    expect(status.classList.contains("sr-only"), variant).toBe(true);
    const blocks = [...document.querySelectorAll(".ui-skeleton-block")];
    expect(blocks.length, variant).toBeGreaterThanOrEqual(2);
    for (const block of blocks) expect(block.closest('[aria-hidden="true"]'), variant).not.toBeNull();
    expect(document.querySelector(`.ui-skeleton--${variant}`), variant).not.toBeNull();
    cleanup();
  }
  // The page follows its final layout: a title and two carved cards; no card nests another.
  render(createElement(Skeleton, { variant: "page", label: "Cargando…" }));
  expect(document.querySelectorAll(".ui-skeleton-card")).toHaveLength(2);
  expect(document.querySelectorAll(".ui-skeleton-card .ui-skeleton-card")).toHaveLength(0);
  cleanup();
  // Without a status the text stays for readers but nothing announces.
  render(createElement(Skeleton, { label: "Cargando…", status: false }));
  expect(screen.queryByRole("status")).toBeNull();
  expect(document.querySelector(".sr-only")!.textContent).toBe("Cargando…");
  cleanup();
});

test("an_empty_state_keeps_its_title_and_one_action", () => {
  render(createElement(EmptyState, { icon: Dumbbell, title: "Crea tu primera rutina", level: 3, action: createElement(ButtonLink, { href: "/app/entreno/rutinas/nueva", variant: "primary" }, "Crear rutina") }, "Reúne tus ejercicios en una rutina."));
  expect(screen.getByRole("heading", { level: 3, name: "Crea tu primera rutina" })).toBeTruthy();
  expect(screen.getByText("Reúne tus ejercicios en una rutina.").tagName).toBe("P");
  expect(screen.getAllByRole("link")).toHaveLength(1);
  expect(document.querySelector(".ui-empty-state-icon")!.getAttribute("aria-hidden")).toBe("true");
  cleanup();
  // Without a level the title is a paragraph, and nothing else is added.
  render(createElement(EmptyState, { title: "No tienes notificaciones" }));
  expect(screen.queryByRole("heading")).toBeNull();
  expect(screen.getByText("No tienes notificaciones").tagName).toBe("P");
  expect(document.querySelector(".ui-empty-state-icon, .ui-empty-state-text, .ui-empty-state-action")).toBeNull();
  cleanup();
});

test("the_page_header_holds_the_only_h1", () => {
  // Only a title: the bare heading, so the screen's own wrappers and selectors keep matching.
  const { container } = render(createElement("section", { className: "screen" }, createElement(PageHeader, { title: "Progreso" })));
  expect(container.querySelector(".screen > h1.ui-page-header-title")!.textContent).toBe("Progreso");
  expect(container.querySelector("header")).toBeNull();
  cleanup();
  // With an eyebrow, a subtitle and an action: one header holding the single h1 and the slot.
  render(createElement(PageHeader, { title: "Entreno", eyebrow: "Lunes", subtitle: "Objetivo: 3 sesiones por semana" }, createElement(Button, null, "Editar objetivo")));
  expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
  const header = document.querySelector("header.ui-page-header")!;
  expect([...header.children].map((child) => child.className)).toEqual(["ui-page-header-eyebrow", "ui-page-header-title", "ui-page-header-subtitle", "ui-page-header-slot"]);
  expect(within(header as HTMLElement).getByRole("button", { name: "Editar objetivo" })).toBeTruthy();
  cleanup();
});
