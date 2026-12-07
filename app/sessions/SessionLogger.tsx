"use client";
import Link from 'next/link';
import {useEffect, useRef, useState} from 'react';
import {sessions, resolveDraftNames, sessionMessage, SessionConflictError} from './api';
import type {Draft} from './types';
import {useDraftSave} from './useDraftSave';
import {UnsavedChanges} from './UnsavedChanges';
import './sessions.css';
export function SessionLogger() {
 const [draft, setDraft] = useState<Draft | null>(null), [loading, setLoading] = useState(true), [error, setError] = useState<unknown>(null), [attempt, setAttempt] = useState(0);
 useEffect(() => {
  let active = true; setLoading(true); setError(null);
  sessions.draft().then(d => d ? resolveDraftNames(d) : null).then(d => {if (active) {setDraft(d); setLoading(false);}}, e => {if (active) {setError(e); setLoading(false);}});
  return () => {active = false;};
 }, [attempt]);
 if (loading) return <p role="status">Recuperando tu sesión</p>;
 if (error) return <section role="alert"><p>{sessionMessage(error)}</p><button onClick={() => setAttempt(n => n + 1)}>Volver a cargar</button></section>;
 if (!draft) return <section><h1>No tienes una sesión en curso</h1><Link href="/app/entreno">Volver a Entreno</Link></section>;
 return <DraftEditor initial={draft}/>;
}
function DraftEditor({initial}: {initial: Draft}) {
 const {state, dispatch, saving, dirty, error, retry, load} = useDraftSave(initial);
 const [busy, setBusy] = useState(false), [actionError, setActionError] = useState(''), [ended, setEnded] = useState(false), [finished, setFinished] = useState(false);
 const pending = useRef(false);
 async function latest() {
  if (pending.current) return;
  pending.current = true; setBusy(true); setActionError('');
  try {const draft = await sessions.draft(); if (draft) load(await resolveDraftNames(draft)); else setEnded(true);}
  catch (e) {setActionError(sessionMessage(e));}
  finally {pending.current = false; setBusy(false);}
 }
 async function finish() {
  if (pending.current || state.conflict || saving || dirty || error) return;
  pending.current = true; setBusy(true); setActionError('');
  try {await sessions.finish(state.saved.version); setFinished(true);}
  catch (e) {if (e instanceof SessionConflictError) dispatch({type: 'conflict'}); else setActionError(sessionMessage(e));}
  finally {pending.current = false; setBusy(false);}
 }
 if (ended || finished) return <section className="sessions"><h1>{finished ? 'Sesión guardada' : 'Esta sesión ya no está en curso'}</h1><Link href="/app/entreno">Volver a Entreno</Link><UnsavedChanges items={state.unsaved} onDiscard={() => dispatch({type: 'discardList'})}/></section>;
 return <section className="sessions session-logger"><header><Link href="/app/entreno">Volver a Entreno</Link><h1>Registrar sesión</h1><p>{state.local.routine_name || 'Sesión en curso'}</p></header>
  {state.conflict ? <div role="alert" className="session-conflict"><h2>Esta sesión cambió en otro dispositivo</h2><p>Tus cambios no se han guardado. Carga la última versión para continuar.</p><button disabled={busy} onClick={() => void latest()}>Cargar la última versión</button></div> :
   error ? <div role="alert"><p>No se ha guardado todavía</p><p>{sessionMessage(error)}</p><button onClick={retry}>Volver a guardar</button></div> : <p role="status">{dirty || saving ? 'Guardando tus cambios…' : 'Guardado'}</p>}
  {actionError && <p role="alert">{actionError}</p>}
  {state.local.exercises.map((exercise, i) => <fieldset className="session-card" key={i} disabled={state.conflict || busy}><legend>{exercise.name}</legend>{exercise.notes && <p>{exercise.notes}</p>}
   {exercise.sets.map((set, j) => <div className="session-set" key={j} role="group" aria-label={'Serie ' + (j + 1) + ' de ' + exercise.name}><span>Serie {j + 1}</span>
    <label>Peso, kg<input type="number" step="any" inputMode="decimal" value={set.weight_kg ?? ''} onChange={e => dispatch({type: 'edit', exercise: i, set: j, patch: {weight_kg: e.target.value === '' ? null : Number(e.target.value)}})}/></label>
    <label>Repeticiones<input type="number" step="1" inputMode="numeric" value={set.reps ?? ''} onChange={e => dispatch({type: 'edit', exercise: i, set: j, patch: {reps: e.target.value === '' ? null : Number(e.target.value)}})}/></label>
    <label><input type="checkbox" aria-label={'Marcar serie ' + (j + 1) + ' como completada'} checked={set.completed} onChange={e => dispatch({type: 'edit', exercise: i, set: j, patch: {completed: e.target.checked}})}/>Completada</label>
   </div>)}
  </fieldset>)}
  <UnsavedChanges items={state.unsaved} onDiscard={() => dispatch({type: 'discardList'})}/>
  <footer className="session-finish"><button disabled={state.conflict || saving || dirty || !!error || busy} onClick={() => void finish()}>Terminar sesión</button>
   {state.conflict ? <p>Carga la última versión para poder terminar.</p> : error ? <p>Vuelve a guardar para poder terminar.</p> : (dirty || saving) && <p>Guardando tus cambios…</p>}
  </footer>
 </section>;
}
