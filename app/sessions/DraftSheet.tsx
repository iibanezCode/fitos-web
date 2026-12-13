"use client";
import {useState} from 'react';
import {Button, Callout, Dialog} from '../ui';
import type {Draft} from './types';
export function DraftSheet({draft, restoreFocusTo, busy, error, onContinue, onDiscard, onClose}: {
 draft: Draft | null; restoreFocusTo: HTMLButtonElement | null; busy: boolean; error: string; onContinue: () => void; onDiscard: () => void; onClose: () => void;
}) {
 const [confirm, setConfirm] = useState(false);
 return <Dialog title="Ya tienes una sesión en curso" busy={busy} opener={restoreFocusTo} onClose={onClose}>
  <p>{draft?.routine_name || 'Sesión en curso'}</p>
  {draft?.kind === 'cardio' ? <p>Sesión de cardio en curso</p> : <p>{draft?.exercises.reduce((n, e) => n + e.sets.filter(s => s.completed).length, 0) ?? 0} series completadas</p>}
  {error && <Callout tone="error" alert title={error}/>}
  {confirm ? <><p>Se perderán las series de la sesión en curso</p><Button variant="danger" wide disabled={busy} onClick={onDiscard}>Confirmar descarte y empezar</Button><Button wide disabled={busy} onClick={() => setConfirm(false)}>Volver</Button></> :
   <><Button variant="primary" wide data-autofocus disabled={busy} onClick={onContinue}>Continuar</Button><Button wide disabled={busy} onClick={() => setConfirm(true)}>Descartar y empezar</Button></>}
  <Button variant="tertiary" wide disabled={busy} onClick={onClose}>Cancelar</Button>
 </Dialog>;
}
