// The shared Dialog (DSN-R06, DESIGN.md «Dialogs and sheets»): one native <dialog> for every
// dialog, confirmation and sheet. jsdom has no showModal, so the component runs its open-attribute
// fallback here; a stubbed showModal covers the browser path.
import { createElement, useState } from "react";
import { afterEach, expect, test, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { Button, Dialog, Field } from "../app/ui";
import { readCss } from "./style-helper";

afterEach(() => cleanup());

/** A screen whose «Abrir» button shows a Dialog; «Guardar» runs an action the test resolves. */
function Screen({ action }: { action: () => Promise<void> }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  async function save() {
    setBusy(true);
    await action();
    setBusy(false);
    setOpen(false);
  }
  return createElement(
    "main",
    null,
    createElement(Button, { onClick: () => setOpen(true) }, "Abrir"),
    open &&
      createElement(
        Dialog,
        {
          title: "Editar nota",
          busy,
          onClose: () => setOpen(false),
          actions: [
            createElement(Button, { key: "cancel", disabled: busy, onClick: () => setOpen(false) }, "Cancelar"),
            createElement(Button, { key: "save", variant: "primary", disabled: busy, onClick: () => void save() }, "Guardar"),
          ],
        },
        createElement(Field, { label: "Nota", defaultValue: "", ...({ "data-autofocus": true } as object) }),
      ),
  );
}

function open() {
  const opener = screen.getByRole("button", { name: "Abrir" });
  opener.focus();
  fireEvent.click(opener);
  return { opener, dialog: screen.getByRole("dialog", { name: "Editar nota" }) };
}

const backdrop = (dialog: HTMLElement) => {
  fireEvent.mouseDown(dialog);
  fireEvent.click(dialog);
};

test("the_shared_dialog_handles_focus_and_closing", async () => {
  let finish!: () => void;
  const action = vi.fn(() => new Promise<void>((resolve) => (finish = resolve)));
  render(createElement(Screen, { action }));

  // Opened from the button: a modal dialog element named by its title, focus inside.
  let { opener, dialog } = open();
  expect(HTMLDialogElement.prototype.showModal).toBeUndefined();
  expect(dialog.tagName).toBe("DIALOG");
  expect(dialog.hasAttribute("open")).toBe(true);
  expect(dialog.getAttribute("aria-modal")).toBe("true");
  const field = screen.getByLabelText("Nota");
  expect(document.activeElement).toBe(field);

  // Tab stays inside: from the last control to the first and back.
  const save = screen.getByRole("button", { name: "Guardar" });
  save.focus();
  fireEvent.keyDown(save, { key: "Tab" });
  expect(document.activeElement).toBe(field);
  fireEvent.keyDown(field, { key: "Tab", shiftKey: true });
  expect(document.activeElement).toBe(save);

  // Escape closes it and focus returns to the button.
  fireEvent.keyDown(save, { key: "Escape" });
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(document.activeElement).toBe(opener);

  // The backdrop closes it; a press inside the surface does not.
  ({ opener, dialog } = open());
  fireEvent.mouseDown(screen.getByRole("heading", { name: "Editar nota" }));
  fireEvent.click(screen.getByRole("heading", { name: "Editar nota" }));
  expect(screen.getByRole("dialog", { name: "Editar nota" })).toBe(dialog);
  fireEvent.mouseDown(screen.getByLabelText("Nota"));
  fireEvent.click(dialog);
  expect(screen.getByRole("dialog", { name: "Editar nota" })).toBe(dialog);
  backdrop(dialog);
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(document.activeElement).toBe(opener);

  // While its action runs, neither Escape nor the backdrop closes it.
  ({ opener, dialog } = open());
  fireEvent.click(screen.getByRole("button", { name: "Guardar" }));
  expect(action).toHaveBeenCalledTimes(1);
  expect(dialog.getAttribute("aria-busy")).toBe("true");
  fireEvent.keyDown(dialog, { key: "Escape" });
  backdrop(dialog);
  expect(screen.getByRole("dialog", { name: "Editar nota" })).toBe(dialog);
  await act(async () => finish());
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(document.activeElement).toBe(opener);
  cleanup();

  // In a browser: showModal opens it, Tab is left to the browser, cancel and close are handled.
  const showModal = vi.fn(function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
  });
  const close = vi.fn(function (this: HTMLDialogElement) {
    this.removeAttribute("open");
  });
  Object.defineProperty(HTMLDialogElement.prototype, "showModal", { value: showModal, configurable: true });
  Object.defineProperty(HTMLDialogElement.prototype, "close", { value: close, configurable: true });
  try {
    render(createElement(Screen, { action }));
    ({ opener, dialog } = open());
    expect(showModal).toHaveBeenCalledTimes(1);
    expect(document.activeElement).toBe(screen.getByLabelText("Nota"));
    const last = screen.getByRole("button", { name: "Guardar" });
    last.focus();
    fireEvent.keyDown(last, { key: "Tab" });
    expect(document.activeElement).toBe(last);
    const cancel = new Event("cancel", { cancelable: true });
    fireEvent(dialog, cancel);
    expect(cancel.defaultPrevented).toBe(true);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(close).toHaveBeenCalledTimes(1);
    expect(document.activeElement).toBe(opener);
    ({ dialog } = open());
    fireEvent.click(screen.getByRole("button", { name: "Guardar" }));
    const busyCancel = new Event("cancel", { cancelable: true });
    fireEvent(dialog, busyCancel);
    expect(busyCancel.defaultPrevented).toBe(true);
    expect(screen.getByRole("dialog", { name: "Editar nota" })).toBe(dialog);
    await act(async () => finish());
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(close).toHaveBeenCalledTimes(2);
  } finally {
    for (const name of ["showModal", "close"]) delete (HTMLDialogElement.prototype as unknown as Record<string, unknown>)[name];
  }
});

test("every_dialog_is_a_bottom_sheet_below_768_and_centered_above", () => {
  const css = readCss("app/ui/ui.css");
  const mobile = "(max-width: 767px)";
  const desktop = "(min-width: 768px)";
  // Raised surface over the scrim; the title in Fraunces at the H2 size.
  expect(css.rules(".ui-dialog::backdrop")).toContainEqual(expect.objectContaining({ background: "var(--scrim)" }));
  expect(css.rules(".ui-dialog-surface", { media: null })).toContainEqual(expect.objectContaining({ background: "var(--surface-raised)", "box-shadow": "var(--shadow-raised)", "overflow-y": "auto" }));
  expect(css.rules(".ui-dialog-title")).toContainEqual(expect.objectContaining({ "font-family": "var(--font-display)", "font-size": "var(--text-h2)", "overflow-wrap": "anywhere" }));
  // No z-index: the top layer paints it.
  expect(css.declarations.filter((declaration) => declaration.prop === "z-index" && declaration.selectors.some((selector) => selector.includes("ui-dialog")))).toEqual([]);
  // Below 768 px: a full-width bottom sheet with the 2xl top corners, the grab handle and the
  // actions in a full-width stack with the primary first.
  expect(css.rules(".ui-dialog", { media: mobile })).toContainEqual(expect.objectContaining({ position: "fixed", inset: "auto 0 0 0", width: "100%", margin: "0" }));
  expect(css.rules(".ui-dialog-surface", { media: mobile })).toContainEqual(expect.objectContaining({ "border-radius": "var(--radius-2xl) var(--radius-2xl) 0 0" }));
  expect(css.rules(".ui-dialog-handle", { media: mobile })).toContainEqual(expect.objectContaining({ display: "block" }));
  expect(css.rules(".ui-dialog-handle", { media: null })).toContainEqual(expect.objectContaining({ display: "none" }));
  expect(css.rules(".ui-dialog-actions", { media: mobile })).toContainEqual(expect.objectContaining({ "flex-direction": "column-reverse" }));
  expect(css.rules(".ui-dialog-actions > .ui-button", { media: mobile })).toContainEqual(expect.objectContaining({ width: "100%" }));
  // From 768 px: centered, radius xl, the actions in a row ending with the primary.
  expect(css.rules(".ui-dialog", { media: desktop })).toContainEqual(expect.objectContaining({ margin: "auto" }));
  expect(css.rules(".ui-dialog-surface", { media: desktop })).toContainEqual(expect.objectContaining({ "border-radius": "var(--radius-xl)" }));
  expect(css.rules(".ui-dialog-actions", { media: desktop })).toContainEqual(expect.objectContaining({ "flex-direction": "row", "justify-content": "flex-end" }));
  // The entry motion runs only without reduced motion, on motion tokens.
  const entry = css.declarations.filter((declaration) => declaration.prop.startsWith("animation") && declaration.selectors.some((selector) => selector.includes("ui-dialog")));
  expect(entry.length).toBeGreaterThan(0);
  for (const declaration of entry) expect(declaration.media.some((media) => media.includes("prefers-reduced-motion: no-preference")), declaration.selectors.join()).toBe(true);
  expect(entry.some((declaration) => declaration.value.includes("var(--duration-medium)") && declaration.value.includes("var(--ease-out)"))).toBe(true);
});
