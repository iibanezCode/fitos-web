"use client";
import { useId, useLayoutEffect, useRef } from 'react';

export function DeleteSheet({ busy, error, restoreFocusTo, onConfirm, onClose }: {
  busy: boolean; error: string; restoreFocusTo: HTMLButtonElement | null; onConfirm: () => void; onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null), cancel = useRef<HTMLButtonElement>(null), title = useId();
  useLayoutEffect(() => {
    const node = dialog.current;
    if (node?.showModal) node.showModal(); else node?.setAttribute('open', '');
    cancel.current?.focus();
    return () => { node?.close?.(); restoreFocusTo?.focus(); };
  }, [restoreFocusTo]);
  return <dialog ref={dialog} className="assistant-delete" aria-modal="true" aria-labelledby={title} onCancel={e => { e.preventDefault(); if (!busy) onClose(); }} onKeyDown={e => {
    if (e.key === 'Escape') { e.preventDefault(); if (!busy) onClose(); }
    if (e.key === 'Tab') {
      const buttons = dialog.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)');
      if (!buttons?.length) { e.preventDefault(); return; }
      const first = buttons[0], last = buttons[buttons.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  }}>
    <h2 id={title}>¿Eliminar conversación?</h2><p>Se eliminarán esta conversación y sus mensajes.</p>
    {error && <p role="alert">{error}</p>}
    <div><button ref={cancel} type="button" disabled={busy} onClick={onClose}>Cancelar</button><button type="button" disabled={busy} onClick={onConfirm}>Eliminar</button></div>
  </dialog>;
}
