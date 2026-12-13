"use client";
import {useRef, useState} from 'react';
import {useRouter} from 'next/navigation';
import {Button, ConfirmDialog} from '../ui';
import {sessions, sessionMessage} from './api';
import './sessions.css';
export function DiscardSession({completedSets, disabled, lost}: {completedSets: number; disabled: boolean; lost?: string}) {
 const router = useRouter(), trigger = useRef<HTMLButtonElement>(null), pending = useRef(false);
 const [open, setOpen] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState('');
 async function confirm() {
  if (pending.current) return;
  pending.current = true; setBusy(true); setError('');
  try {await sessions.discard(); router.push('/app/entreno');}
  catch (e) {setError(sessionMessage(e));}
  finally {pending.current = false; setBusy(false);}
 }
 function close() {if (!busy) {setOpen(false); setError('');}}
 return <>
  <Button ref={trigger} variant="danger" disabled={disabled} onClick={() => setOpen(true)}>Descartar sesión</Button>
  {open && <ConfirmDialog title="¿Descartar esta sesión?" confirmLabel="Confirmar descarte" cancelLabel="Seguir registrando" busy={busy} error={error} opener={trigger.current} onConfirm={() => void confirm()} onCancel={close}>
   {lost ?? `Se perderá el borrador: ${completedSets} ${completedSets === 1 ? 'serie completada' : 'series completadas'}. No se puede deshacer.`}
  </ConfirmDialog>}
 </>;
}
