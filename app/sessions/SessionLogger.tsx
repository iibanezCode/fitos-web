"use client";
import {useCallback, useEffect, useRef, useState} from 'react';
import {ChevronDown, ChevronUp} from 'lucide-react';
import {ActionBar, Badge, Button, ButtonLink, Callout, Card, Checkbox, Field, IconButton, NumberField, PageHeader, Skeleton} from '../ui';
import {sessions, resolveDraftNames, sessionMessage, SessionConflictError, SessionError} from './api';
import type {Draft, FinishResult, LastTime} from './types';
import {useDraftSave} from './useDraftSave';
import {UnsavedChanges} from './UnsavedChanges';
import {ExercisePicker} from '../routines/ExercisePicker';
import {formatWeight} from '../account/units';
import {FinishSummary} from './FinishSummary';
import {DiscardSession} from './DiscardSession';
import './sessions.css';
export function SessionLogger() {
 const [draft, setDraft] = useState<Draft | null>(null), [loading, setLoading] = useState(true), [error, setError] = useState<unknown>(null), [attempt, setAttempt] = useState(0);
 useEffect(() => {
  let active = true; setLoading(true); setError(null);
  sessions.draft().then(d => d ? resolveDraftNames(d) : null).then(d => {if (active) {setDraft(d); setLoading(false);}}, e => {if (active) {setError(e); setLoading(false);}});
  return () => {active = false;};
 }, [attempt]);
 if (loading) return <p role="status">Recuperando tu sesión</p>;
 if (error) return <Callout tone="error" alert title={sessionMessage(error)} actions={<Button onClick={() => setAttempt(n => n + 1)}>Volver a cargar</Button>}/>;
 if (!draft) return <section className="sessions"><PageHeader title="No tienes una sesión en curso" /><div className="session-actions"><ButtonLink variant="primary" href="/app/entreno">Volver a Entreno</ButtonLink></div></section>;
 return <DraftEditor initial={draft}/>;
}
function DraftEditor({initial}: {initial: Draft}) {
 const {state, dispatch, saving, dirty, error, retry, load} = useDraftSave(initial);
 const [busy, setBusy] = useState(false), [actionError, setActionError] = useState(''), [ended, setEnded] = useState(false), [finished, setFinished] = useState<FinishResult | null>(null), [picker, setPicker] = useState(false);
 const [lastTime, setLastTime] = useState<Record<string, {value?: LastTime | null; error?: boolean}>>({});
 const [lastAttempt, setLastAttempt] = useState(0);
 const [invalidWeights, setInvalidWeights] = useState<ReadonlySet<string>>(new Set());
 const markInvalid = useCallback((id: string, invalid: boolean) => setInvalidWeights(old => {if (old.has(id) === invalid) return old; const next = new Set(old); if (invalid) next.add(id); else next.delete(id); return next;}), []);
 const requested = useRef(new Set<string>()), generation = useRef(0), visibleIds = useRef(new Set<string>()), requests = useRef(new Map<string, number>());
 const keys = useRef(state.local.exercises.map((_, i) => i));
 const nextKey = useRef(keys.current.length);
 const addButton = useRef<HTMLButtonElement>(null);
 const [nameText, setNameText] = useState(initial.routine_name || '');
 const nameTrimmed = nameText.trim(), nameValid = nameTrimmed.length >= 1 && nameTrimmed.length <= 80;
 const free = !!state.local.free, completedSets = state.local.exercises.reduce((n, e) => n + e.sets.filter(s => s.completed).length, 0);
 const pending = useRef(false);
 const ids = [...new Set(state.local.exercises.map(e => e.exercise_id))].join('\u0000');
 visibleIds.current = new Set(state.local.exercises.map(e => e.exercise_id));
 useEffect(() => {
  const token = generation.current;
  for (const id of ids ? ids.split('\u0000') : []) {
   if (requested.current.has(id)) continue;
   requested.current.add(id);
   const sequence = (requests.current.get(id) || 0) + 1; requests.current.set(id, sequence);
   sessions.lastTime(id).then(value => {
    if (generation.current === token && requests.current.get(id) === sequence && visibleIds.current.has(id)) setLastTime(old => ({...old, [id]: {value}}));
   }, () => {
    if (generation.current === token && requests.current.get(id) === sequence && visibleIds.current.has(id)) setLastTime(old => ({...old, [id]: {error: true}}));
   });
  }
 }, [ids, lastAttempt]);
 function retryLastTime(id: string) {requested.current.delete(id); setLastTime(old => {const next = {...old}; delete next[id]; return next;}); setLastAttempt(n => n + 1);}
 function actionMessage(e: unknown): string {
  if (e instanceof SessionError && e.status === 422) {
   if (e.code === 'no_completed_set') return 'Completa al menos una serie antes de terminar.';
   if (e.code === 'invalid_set' && (typeof e.details.exercise_index === 'number' || typeof e.details.set_index === 'number' || e.details.reason)) {
    const exercise = typeof e.details.exercise_index === 'number' ? state.local.exercises[e.details.exercise_index] : undefined;
    const place = exercise ? ` en ${exercise.name || 'ejercicio ' + (e.details.exercise_index! + 1)}` : '';
    const series = typeof e.details.set_index === 'number' ? `, serie ${e.details.set_index + 1}` : '';
    const field = e.details.reason === 'reps' ? 'repeticiones' : e.details.reason === 'load' ? 'peso' : 'datos';
    return `Revisa ${field}${place}${series}.`;
   }
  }
  return sessionMessage(e);
 }
 async function latest() {
  if (pending.current) return;
  pending.current = true; setBusy(true); setActionError('');
  try {const draft = await sessions.draft(); if (draft) {const resolved = await resolveDraftNames(draft); generation.current++; requested.current.clear(); setLastTime({}); keys.current = resolved.exercises.map(() => nextKey.current++); setNameText(resolved.routine_name || ''); load(resolved);} else setEnded(true);}
  catch (e) {setActionError(sessionMessage(e));}
  finally {pending.current = false; setBusy(false);}
 }
 async function finish() {
  if (pending.current || state.conflict || saving || dirty || error) return;
  pending.current = true; setBusy(true); setActionError('');
  try {const result = await sessions.finish(state.saved.version); generation.current++; setFinished(result);}
  catch (e) {if (e instanceof SessionConflictError) dispatch({type: 'conflict'}); else setActionError(actionMessage(e));}
  finally {pending.current = false; setBusy(false);}
 }
 if (ended || finished) return <section className="sessions"><PageHeader title={finished ? 'Sesión guardada' : 'Esta sesión ya no está en curso'} />{finished && <FinishSummary finished={finished} free={free} sessionName={state.local.routine_name || ''} draftId={state.saved.id}/>}<div className="session-actions"><ButtonLink variant={finished ? 'secondary' : 'primary'} href="/app/entreno">Volver a Entreno</ButtonLink></div><UnsavedChanges items={state.unsaved} onDiscard={() => dispatch({type: 'discardList'})}/></section>;
 return <section className="sessions session-logger"><header className="session-header"><div className="session-actions"><ButtonLink variant="tertiary" href="/app/entreno">Volver a Entreno</ButtonLink></div><PageHeader title="Registrar sesión" />{free ? <Field label="Nombre de la sesión" value={nameText} disabled={state.conflict || busy} aria-invalid={!nameValid} error={nameValid ? undefined : 'El nombre debe tener de 1 a 80 caracteres.'} onChange={e => {setNameText(e.target.value); const t = e.target.value.trim(); if (t.length >= 1 && t.length <= 80) dispatch({type: 'rename', name: t});}}/> : <p>{state.local.routine_name || 'Sesión en curso'}</p>}</header>
  {state.conflict ? <Callout tone="caution" alert level={2} title="Esta sesión cambió en otro dispositivo" actions={<Button disabled={busy} onClick={() => void latest()}>Cargar la última versión</Button>}>Tus cambios no se han guardado. Carga la última versión para continuar.</Callout> :
   error ? <Callout tone="error" alert title="No se ha guardado todavía" actions={<Button onClick={retry}>Volver a guardar</Button>}>{sessionMessage(error)}</Callout> : <p role="status" className="session-save-state">{dirty || saving ? 'Guardando tus cambios…' : 'Guardado'}</p>}
  {actionError && <Callout tone="error" alert title={actionError}/>}
  {state.local.exercises.map((exercise, i) => <fieldset className="session-exercise" key={keys.current[i]} disabled={state.conflict || busy}><legend>{exercise.name}{state.local.exercises.filter(other => other.exercise_id === exercise.exercise_id).length > 1 && <> <Badge tone="caution">Repetido</Badge></>}</legend>{exercise.notes && <p>{exercise.notes}</p>}
   <div className="session-exercise-actions"><IconButton variant="quiet" label={'Subir ejercicio ' + exercise.name} icon={<ChevronUp/>} disabled={i === 0} onClick={() => { [keys.current[i - 1], keys.current[i]] = [keys.current[i], keys.current[i - 1]]; dispatch({type: 'moveExercise', index: i, direction: -1});}}/><IconButton variant="quiet" label={'Bajar ejercicio ' + exercise.name} icon={<ChevronDown/>} disabled={i === state.local.exercises.length - 1} onClick={() => { [keys.current[i], keys.current[i + 1]] = [keys.current[i + 1], keys.current[i]]; dispatch({type: 'moveExercise', index: i, direction: 1});}}/><Button variant="tertiary" aria-label={'Quitar ejercicio ' + exercise.name} onClick={() => {keys.current.splice(i, 1); if (!state.local.exercises.some((e, n) => n !== i && e.exercise_id === exercise.exercise_id)) {requested.current.delete(exercise.exercise_id); requests.current.set(exercise.exercise_id, (requests.current.get(exercise.exercise_id) || 0) + 1); setLastTime(old => {const next = {...old}; delete next[exercise.exercise_id]; return next;});} dispatch({type: 'removeExercise', index: i});}}>Quitar</Button></div>
   <div className="session-last-time">{lastTime[exercise.exercise_id]?.error ? <p>Última vez no disponible. <Button variant="tertiary" onClick={() => retryLastTime(exercise.exercise_id)}>Reintentar última vez</Button></p> : lastTime[exercise.exercise_id] && 'value' in lastTime[exercise.exercise_id] ? lastTime[exercise.exercise_id].value ? <p>Última vez: {new Intl.DateTimeFormat('es-ES', {dateStyle: 'medium'}).format(new Date(lastTime[exercise.exercise_id].value!.performed_at))} · {lastTime[exercise.exercise_id].value!.sets.map(s => `${formatWeight(s.weight_kg ?? 0, 'kg')} × ${s.reps}`).join(', ')}</p> : <p>Aún no hay una sesión anterior.</p> : <Skeleton variant="lines" label="Cargando última vez…"/>}</div>
   {exercise.sets.map((set, j) => <div className="session-set" key={j} role="group" aria-label={'Serie ' + (j + 1) + ' de ' + exercise.name}><span>Serie {j + 1}</span>
    <NumberField label="Peso, kg" value={set.weight_kg ?? null} onInvalid={markInvalid} onValue={value => dispatch({type: 'edit', exercise: i, set: j, patch: {weight_kg: value}})}/>
    <Field label="Repeticiones" inputMode="numeric" pattern="[0-9]*" autoComplete="off" value={set.reps ?? ''} onChange={e => {const digits = e.target.value.replace(/\D/g, ''); dispatch({type: 'edit', exercise: i, set: j, patch: {reps: digits === '' ? null : Number(digits)}});}}/>
    <Checkbox label="Completada" aria-label={'Marcar serie ' + (j + 1) + ' como completada'} checked={set.completed} onChange={e => dispatch({type: 'edit', exercise: i, set: j, patch: {completed: e.target.checked}})}/>
   </div>)}
   <div className="session-actions"><Button onClick={() => dispatch({type: 'addSet', exercise: i})}>Añadir serie</Button></div>
  </fieldset>)}
  {free && !state.local.exercises.length && <Card><h2>Añade tu primer ejercicio</h2><p>Elige un ejercicio del catálogo o crea uno propio. Terminar se activa cuando completes una serie.</p></Card>}
  <div className="session-actions"><Button ref={addButton} disabled={state.conflict || busy} onClick={() => setPicker(true)}>Añadir ejercicio</Button></div>
  {picker && <ExercisePicker onClose={() => {setPicker(false); addButton.current?.focus();}} onSelect={exercise => {keys.current.push(nextKey.current++); dispatch({type: 'addExercise', exercise: {exercise_id: exercise.id, name: exercise.name, sets: [{weight_kg: null, reps: null, completed: false}]}}); setPicker(false); addButton.current?.focus();}}/>}
  <UnsavedChanges items={state.unsaved} onDiscard={() => dispatch({type: 'discardList'})}/>
  {state.conflict ? <p className="session-finish-hint">Carga la última versión para poder terminar.</p> : error ? <p className="session-finish-hint">Vuelve a guardar para poder terminar.</p> : (dirty || saving) && <p className="session-finish-hint">Guardando tus cambios…</p>}
  <ActionBar><Button variant="primary" disabled={state.conflict || saving || dirty || !!error || busy || invalidWeights.size > 0 || (free && !state.local.exercises.length)} onClick={() => void finish()}>Terminar sesión</Button>{free && <DiscardSession completedSets={completedSets} disabled={saving || busy}/>}
  </ActionBar>
 </section>;
}
