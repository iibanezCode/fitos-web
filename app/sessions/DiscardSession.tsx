"use client";
import {useLayoutEffect, useId, useRef, useState} from 'react';
import {useRouter} from 'next/navigation';
import {sessions, sessionMessage} from './api';
import './sessions.css';
export function DiscardSession({completedSets, disabled, lost}: {completedSets: number; disabled: boolean; lost?: string}) {
 const router = useRouter(), dialog = useRef<HTMLDialogElement>(null), trigger = useRef<HTMLButtonElement>(null), stay = useRef<HTMLButtonElement>(null), title = useId(), pending = useRef(false);
 const [open, setOpen] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState('');
 useLayoutEffect(() => {
  if (!open) return;
  const modal = dialog.current;
  if (modal?.showModal) modal.showModal(); else modal?.setAttribute('open', '');
  stay.current?.focus();
  return () => {modal?.close?.(); trigger.current?.focus();};
 }, [open]);
 async function confirm() {
  if (pending.current) return;
  pending.current = true; setBusy(true); setError('');
  try {await sessions.discard(); router.push('/app/entreno');}
  catch (e) {setError(sessionMessage(e));}
  finally {pending.current = false; setBusy(false);}
 }
 function close() {if (!busy) {setOpen(false); setError('');}}
 return <>
  <button ref={trigger} type="button" disabled={disabled} onClick={() => setOpen(true)}>Descartar sesión</button>
  {open && <dialog ref={dialog} className="sessions draft-sheet" aria-modal="true" aria-labelledby={title} onCancel={e => {e.preventDefault(); close();}} onKeyDown={e => {if (e.key === 'Escape') {e.preventDefault(); close();}}}>
   <h2 id={title}>¿Descartar esta sesión?</h2><p>{lost ?? `Se perderá el borrador: ${completedSets} ${completedSets === 1 ? 'serie completada' : 'series completadas'}. No se puede deshacer.`}</p>
   {error && <p role="alert">{error}</p>}
   <button disabled={busy} onClick={() => void confirm()}>Confirmar descarte</button><button ref={stay} disabled={busy} onClick={close}>Seguir registrando</button>
  </dialog>}
 </>;
}
