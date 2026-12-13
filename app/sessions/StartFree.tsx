"use client";
import {useRef, useState} from 'react';
import {useRouter} from 'next/navigation';
import {Button, Callout} from '../ui';
import {sessions, sessionMessage, SessionConflictError} from './api';
import {DraftSheet} from './DraftSheet';
import {draftRoute, loggerRoute} from './StartRoutine';
import type {Draft} from './types';
import './sessions.css';
export function StartFree({primary = false}: {primary?: boolean}) {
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
   await sessions.startFree(); router.push(loggerRoute);
  } catch (e) {
   if (e instanceof SessionConflictError && e.code === 'draft_exists') {setDraft(e.draft); setSheet(true);}
   else setError(sessionMessage(e));
  } finally {pending.current = false; setBusy(false);}
 }
 return <>
  <Button ref={trigger} variant={primary ? 'primary' : 'secondary'} disabled={busy} onClick={() => void run()}>{busy && !sheet ? 'Empezando…' : 'Entreno libre'}</Button>
  {!sheet && error && <div className="session-start-error"><Callout tone="error" alert title={error} actions={<Button onClick={() => void run()}>Reintentar</Button>}/></div>}
  {sheet && <DraftSheet draft={draft} restoreFocusTo={trigger.current} busy={busy} error={error} onContinue={() => router.push(draftRoute(draft))} onDiscard={() => void run(true)} onClose={() => {setSheet(false); setError('');}}/>}
 </>;
}
