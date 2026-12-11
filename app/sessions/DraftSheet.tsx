"use client";
import {useLayoutEffect, useId, useRef, useState} from 'react';
import type {Draft} from './types';
export function DraftSheet({draft, restoreFocusTo, busy, error, onContinue, onDiscard, onClose}: {
 draft: Draft | null; restoreFocusTo: HTMLButtonElement | null; busy: boolean; error: string; onContinue: () => void; onDiscard: () => void; onClose: () => void;
}) {
 const dialog = useRef<HTMLDialogElement>(null), first = useRef<HTMLButtonElement>(null), title = useId();
 const [confirm, setConfirm] = useState(false);
 useLayoutEffect(() => {
  const modal = dialog.current;
  if (modal?.showModal) modal.showModal(); else modal?.setAttribute('open', '');
  first.current?.focus();
  return () => {modal?.close?.(); restoreFocusTo?.focus();};
 }, [restoreFocusTo]);
 return <dialog ref={dialog} className="sessions draft-sheet" aria-modal="true" aria-labelledby={title}
  onCancel={e => {e.preventDefault(); if (!busy) onClose();}} onKeyDown={e => {
   if (e.key === 'Escape') {e.preventDefault(); if (!busy) onClose();}
   if (e.key === 'Tab') {
    const nodes = dialog.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)');
    if (!nodes?.length) {e.preventDefault(); return;}
    const first = nodes[0], last = nodes[nodes.length - 1];
    if (e.shiftKey && document.activeElement === first) {e.preventDefault(); last.focus();}
    else if (!e.shiftKey && document.activeElement === last) {e.preventDefault(); first.focus();}
   }
  }}>
  <h2 id={title}>Ya tienes una sesión en curso</h2><p>{draft?.routine_name || 'Sesión en curso'}</p>
  {draft?.kind === 'cardio' ? <p>Sesión de cardio en curso</p> : <p>{draft?.exercises.reduce((n, e) => n + e.sets.filter(s => s.completed).length, 0) ?? 0} series completadas</p>}
  {error && <p role="alert">{error}</p>}
  {confirm ? <><p>Se perderán las series de la sesión en curso</p><button disabled={busy} onClick={onDiscard}>Confirmar descarte y empezar</button><button disabled={busy} onClick={() => setConfirm(false)}>Volver</button></> :
   <><button ref={first} disabled={busy} onClick={onContinue}>Continuar</button><button disabled={busy} onClick={() => setConfirm(true)}>Descartar y empezar</button></>}
  <button disabled={busy} onClick={onClose}>Cancelar</button>
 </dialog>;
}
