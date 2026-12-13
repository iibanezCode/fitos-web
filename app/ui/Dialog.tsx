"use client";

import { useId, useLayoutEffect, useRef, type FormEvent, type KeyboardEvent, type MouseEvent, type ReactNode, type SyntheticEvent } from "react";
import { Button } from "./Button";
import { Callout } from "./Callout";
import { cx } from "./classes";
import "./ui.css";
import type { ConfirmTone } from "./variants";

const FOCUSABLE = 'a[href],button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled),[tabindex]:not([tabindex="-1"])';

/** The controls of this dialog that take focus: not inert, not inside a dialog nested in it. */
function focusables(dialog: HTMLDialogElement, selector = FOCUSABLE): HTMLElement[] {
  return [...dialog.querySelectorAll<HTMLElement>(selector)].filter((element) => !element.closest("[inert]") && element.closest("dialog") === dialog);
}

export type DialogProps = {
  /** The heading; it names the dialog unless label is given. */
  title: ReactNode;
  /** An accessible name that differs from the visible title. */
  label?: string;
  /** A paragraph under the title, linked with aria-describedby. */
  description?: ReactNode;
  children?: ReactNode;
  /** The footer buttons, the primary one last. */
  actions?: ReactNode;
  /** While an action runs, Escape and the backdrop do not close it. */
  busy?: boolean;
  /** The control that gets focus back; by default the one focused when it opened. */
  opener?: HTMLElement | null;
  /** Escape, the backdrop or the header button asks to close it. */
  onClose: () => void;
  /** role="alertdialog", for a confirmation that interrupts. */
  alert?: boolean;
  /** A tertiary button in the header that closes it (pickers). */
  closeLabel?: string;
};

type FrameProps = DialogProps & { classes: string; onSubmit?: (event: FormEvent<HTMLFormElement>) => void };

/**
 * The one dialog (DESIGN.md «Dialogs and sheets»): a native <dialog> opened with showModal, or with
 * the open attribute where the browser lacks it (jsdom). It is mounted while shown: focus moves
 * inside on opening (the control marked data-autofocus, else the first one) and back to the opener
 * when it closes. Escape and the backdrop close it unless busy. Without showModal, Tab wraps
 * inside it in place of the modality the browser gives.
 */
function DialogFrame({ classes, title, label, description, children, actions, busy = false, opener, onClose, alert, closeLabel, onSubmit }: FrameProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descriptionId = useId();
  const state = useRef({ busy, onClose, native: false, closing: false, escaped: false, down: null as boolean | null });
  state.current.busy = busy;
  state.current.onClose = onClose;

  useLayoutEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    const current = state.current;
    const back = opener ?? (document.activeElement instanceof HTMLElement && document.activeElement !== document.body ? document.activeElement : null);
    current.closing = false;
    if (typeof dialog.showModal === "function") {
      if (!dialog.open) dialog.showModal();
      current.native = true;
    } else {
      dialog.setAttribute("open", "");
    }
    (focusables(dialog, "[data-autofocus]")[0] ?? focusables(dialog)[0] ?? dialog).focus();
    return () => {
      current.closing = true;
      const active = document.activeElement;
      const inside = active === null || active === document.body || dialog.contains(active);
      if (current.native && typeof dialog.close === "function") {
        if (dialog.open) dialog.close();
      } else {
        dialog.removeAttribute("open");
      }
      if (inside && back?.isConnected) back.focus();
    };
    // The dialog opens once per mount; the opener is read on opening.
  }, []);

  function close() {
    if (!state.current.busy) state.current.onClose();
  }

  function keyDown(event: KeyboardEvent<HTMLDialogElement>) {
    const dialog = ref.current;
    if (!dialog) return;
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      state.current.escaped = true;
      setTimeout(() => {
        state.current.escaped = false;
      }, 0);
      close();
      return;
    }
    if (event.key !== "Tab" || state.current.native) return;
    // Fallback only (no showModal, as in jsdom): stand in for the browser's modality and move
    // focus to the next or previous control of this dialog, wrapping at either end.
    event.stopPropagation();
    event.preventDefault();
    const items = focusables(dialog);
    if (!items.length) return;
    const index = items.indexOf(document.activeElement as HTMLElement);
    const next = index < 0 ? (event.shiftKey ? items.length - 1 : 0) : (index + (event.shiftKey ? -1 : 1) + items.length) % items.length;
    items[next].focus();
  }

  function cancel(event: SyntheticEvent<HTMLDialogElement>) {
    event.preventDefault();
    if (state.current.escaped) return;
    close();
  }

  function closed() {
    // The browser closed the modal without us (for example after repeated Escape).
    const dialog = ref.current;
    if (!dialog || state.current.closing || dialog.open) return;
    if (state.current.busy) dialog.showModal();
    else state.current.onClose();
  }

  function mouseDown(event: MouseEvent<HTMLDialogElement>) {
    state.current.down = event.target === event.currentTarget;
  }

  function click(event: MouseEvent<HTMLDialogElement>) {
    const down = state.current.down;
    state.current.down = null;
    // A press on the dialog element itself is a press on its backdrop: the surface fills it.
    if (event.target === event.currentTarget && down !== false) close();
  }

  const body = (
    <>
      <span className="ui-dialog-handle" aria-hidden="true" />
      <div className="ui-dialog-header">
        <h2 className="ui-dialog-title" id={titleId}>{title}</h2>
        {closeLabel && (
          <Button variant="tertiary" disabled={busy} onClick={() => onClose()}>
            {closeLabel}
          </Button>
        )}
      </div>
      {description && <p className="ui-dialog-description" id={descriptionId}>{description}</p>}
      {children}
      {actions && <div className="ui-dialog-actions">{actions}</div>}
    </>
  );

  return (
    <dialog
      ref={ref}
      className={cx("ui-dialog", classes)}
      role={alert ? "alertdialog" : undefined}
      aria-modal="true"
      aria-label={label}
      aria-labelledby={label ? undefined : titleId}
      aria-describedby={description ? descriptionId : undefined}
      aria-busy={busy || undefined}
      tabIndex={-1}
      onKeyDown={keyDown}
      onCancel={cancel}
      onClose={closed}
      onMouseDown={mouseDown}
      onClick={click}
    >
      {onSubmit ? (
        <form className="ui-dialog-surface" noValidate onSubmit={onSubmit}>
          {body}
        </form>
      ) : (
        <div className="ui-dialog-surface">{body}</div>
      )}
    </dialog>
  );
}

/** A dialog for information or a choice of several actions. */
export function Dialog(props: DialogProps) {
  return <DialogFrame {...props} classes="" />;
}

/** A sheet for forms and pickers; with onSubmit the body and actions are a form. */
export function Sheet(props: DialogProps & { onSubmit?: (event: FormEvent<HTMLFormElement>) => void }) {
  return <DialogFrame {...props} classes="ui-sheet" />;
}

export type ConfirmDialogProps = {
  title: ReactNode;
  /** The consequence, in one sentence. */
  children?: ReactNode;
  confirmLabel: ReactNode;
  onConfirm: () => void;
  /** danger when destructive, primary otherwise. */
  tone?: ConfirmTone;
  cancelLabel?: ReactNode;
  onCancel: () => void;
  /** Both buttons wait and the dialog stays open. */
  busy?: boolean;
  /** Shown as an error callout above the actions. */
  error?: ReactNode;
  /** false hides the confirming button (for example when the session expired). */
  canConfirm?: boolean;
  /** Which button has focus on opening. */
  focus?: "cancel" | "confirm";
  alert?: boolean;
  opener?: HTMLElement | null;
};

/** Title, consequence, the confirming action and Cancelar; replaces every window.confirm. */
export function ConfirmDialog({ title, children, confirmLabel, onConfirm, tone = "danger", cancelLabel = "Cancelar", onCancel, busy = false, error, canConfirm = true, focus = "cancel", alert, opener }: ConfirmDialogProps) {
  const focusCancel = focus === "cancel" || !canConfirm;
  return (
    <DialogFrame
      classes={cx("ui-confirm-dialog", `ui-confirm-dialog--${tone}`)}
      title={title}
      description={children}
      busy={busy}
      opener={opener}
      onClose={onCancel}
      alert={alert}
      actions={
        <>
          <Button disabled={busy} data-autofocus={focusCancel || undefined} onClick={onCancel}>
            {cancelLabel}
          </Button>
          {canConfirm && (
            <Button variant={tone} disabled={busy} data-autofocus={!focusCancel || undefined} onClick={onConfirm}>
              {confirmLabel}
            </Button>
          )}
        </>
      }
    >
      {error != null && error !== false && error !== "" && <Callout tone="error" alert title={error} />}
    </DialogFrame>
  );
}
