// Behaviour of the shared components that the catalog does not show (DSN-R04).
import { createElement, useState } from "react";
import { expect, test, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { Search } from "lucide-react";
import { AVATAR_TONES, Avatar, Button, ButtonLink, ConfirmDialog, Field, IconFace, Meter, NumberField, RadioGroup, Ring, Tabs, Tooltip } from "../app/ui";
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
