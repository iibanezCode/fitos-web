'use client';
import { useLayoutEffect, useRef, type ReactNode } from 'react';

const FOCUSABLE = 'a[href],button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled),[tabindex]:not([tabindex="-1"])';

/** Modal sheet (initial focus: the control marked data-autofocus, else the first focusable one): native dialog with a focus trap, Escape to close and focus returned to the opener (explicit, because some browsers do not focus a button on click). */
export function Sheet({ label, busy = false, opener: from, onClose, children }: { label: string; busy?: boolean; opener?: HTMLElement | null; onClose: () => void; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  useLayoutEffect(() => {
    const modal = dialog.current;
    opener.current = from ?? (document.activeElement instanceof HTMLElement ? document.activeElement : null);
    if (modal?.showModal) modal.showModal(); else modal?.setAttribute('open', '');
    (modal?.querySelector<HTMLElement>('[data-autofocus]') ?? modal?.querySelector<HTMLElement>(FOCUSABLE) ?? modal)?.focus();
    return () => {
      modal?.close?.();
      if (opener.current?.isConnected) opener.current.focus();
    };
  }, []);
  return <dialog ref={dialog} className="community-sheet" aria-modal="true" aria-label={label} tabIndex={-1}
    onCancel={e => { e.preventDefault(); if (!busy) onClose(); }}
    onKeyDown={e => {
      if (e.key === 'Escape') { e.preventDefault(); if (!busy) onClose(); return; }
      if (e.key !== 'Tab') return;
      const nodes = dialog.current?.querySelectorAll<HTMLElement>(FOCUSABLE);
      if (!nodes?.length) return;
      const first = nodes[0], last = nodes[nodes.length - 1];
      if (e.shiftKey && (document.activeElement === first || document.activeElement === dialog.current)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }}>
    {children}
  </dialog>;
}
