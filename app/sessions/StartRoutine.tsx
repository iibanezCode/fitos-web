"use client";
import {useRef, useState} from 'react';
import {useRouter} from 'next/navigation';
import {Button, Callout} from '../ui';
import {sessions, sessionMessage, SessionConflictError} from './api';
import {DraftSheet} from './DraftSheet';
import type {Draft} from './types';
import './sessions.css';
import {cardioRoute} from './cardio-form';
export const loggerRoute = '/app/entreno/sesiones/nueva';
export const draftRoute = (draft: Draft | null) => draft?.kind === 'cardio' ? cardioRoute : loggerRoute;
export function StartRoutine({id, name, disabled = false, variant = 'primary'}: {id: string; name: string; disabled?: boolean; variant?: 'primary' | 'secondary'}) {
 const router = useRouter(), pending = useRef(false), trigger = useRef<HTMLButtonElement>(null);
 const [busy, setBusy] = useState(false), [sheet, setSheet] = useState(false), [draft, setDraft] = useState<Draft | null>(null), [error, setError] = useState('');
 async function run(discard = false) {
  if (pending.current) return;
  pending.current = true; setBusy(true); setError('');
  try {
   if (discard) await sessions.discard();
   else {
    const current = await sessions.draft();
    if (current) {setDraft(current); setSheet(true); return;}
   }
   const started = await sessions.start(id); router.push(draftRoute(started));
  } catch (e) {
   if (e instanceof SessionConflictError && e.code !== 'routine_archived') {setDraft(e.draft); setSheet(true);}
   else {if (e instanceof SessionConflictError) setSheet(false); setError(sessionMessage(e));}
  } finally {pending.current = false; setBusy(false);}
 }
 return <><Button ref={trigger} variant={variant} aria-label={'Empezar rutina ' + name} disabled={busy || disabled} onClick={() => void run()}>Empezar</Button>
  {!sheet && error && <div className="session-start-error"><Callout tone="error" alert title={error}/></div>}
  {sheet && <DraftSheet draft={draft} restoreFocusTo={trigger.current} busy={busy} error={error} onContinue={() => router.push(draftRoute(draft))} onDiscard={() => void run(true)} onClose={() => {setSheet(false); setError('');}}/>}
 </>;
}
