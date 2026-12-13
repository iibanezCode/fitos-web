// Behaviour of the shared components that the catalog does not show (DSN-R04).
import { createElement, useState } from "react";
import { expect, test, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { Button, Field, Meter, NumberField, Ring, Tabs } from "../app/ui";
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
