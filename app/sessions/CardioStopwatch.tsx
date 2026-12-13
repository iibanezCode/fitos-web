"use client";
import {useEffect, useRef, useState} from 'react';
import {useRouter} from 'next/navigation';
import {ActionBar, Button, ButtonLink, Callout, Card, Field} from '../ui';
import {ExercisePicker} from '../routines/ExercisePicker';
import type {Exercise} from '../routines/types';
import {formatDuration, formatKm, NO_RECORD} from '../exercises/format';
import {FocusedFlow} from '../shell/FocusedFlow';
import {sessions, sessionMessage, SessionConflictError} from './api';
import {CardioEntryCard} from './CardioEntry';
import {CardioReview, CardioSaved} from './CardioFinish';
import {entriesOf, entrySeconds, formatClock, runningIndex} from './cardio-state';
import {DiscardSession} from './DiscardSession';
import {DraftSheet} from './DraftSheet';
import {loggerRoute} from './StartRoutine';
import type {CardioEntry, CardioFinishResult, Draft, TimerAction} from './types';
import {useCardioDraft} from './useCardioDraft';
import './sessions.css';
const newEntry = (exercise: Exercise): CardioEntry => ({exercise_id: exercise.id, name: exercise.name, duration_s: null, distance_km: null, avg_hr: null, notes: null, target_duration_s: null, target_distance_km: null, running_since: null});
// While active (Cronómetro shown) the editor is the focused view; in Manual it stays mounted, unfocused (CAR-R07).
export function CardioStopwatch({active = true}: {active?: boolean}) {
 const [draft, setDraft] = useState<Draft | null | undefined>(undefined), [first, setFirst] = useState<Exercise | null>(null), [error, setError] = useState<unknown>(null), [attempt, setAttempt] = useState(0);
 useEffect(() => {
  let active = true; setDraft(undefined); setError(null);
  sessions.draft().then(d => {if (active) setDraft(d && d.kind === 'cardio' ? d : null);}, e => {if (active) {setError(e); setDraft(null);}});
  return () => {active = false;};
 }, [attempt]);
 if (draft === undefined) return <p role="status">Recuperando tu sesión</p>;
 if (error) return <Callout tone="error" alert title={sessionMessage(error)} actions={<Button onClick={() => setAttempt(n => n + 1)}>Volver a cargar</Button>}/>;
 if (draft) return <CardioEditor initial={draft} first={first} active={active}/>;
 return <CardioStart onStarted={(started, exercise) => {setFirst(exercise); setDraft(started);}}/>;
}
function CardioStart({onStarted}: {onStarted: (draft: Draft, exercise: Exercise | null) => void}) {
 const router = useRouter(), pending = useRef(false), trigger = useRef<HTMLButtonElement>(null), chosen = useRef<Exercise | null>(null);
 const [picker, setPicker] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState(''), [sheet, setSheet] = useState<Draft | null | false>(false);
 async function begin(discard: boolean) {
  const exercise = chosen.current;
  if (pending.current || !exercise) return;
  pending.current = true; setBusy(true); setError('');
  try {
   if (discard) await sessions.discard();
   const started = await sessions.startCardio();
   setSheet(false); onStarted(started, exercise);
  } catch (e) {
   if (e instanceof SessionConflictError && e.code === 'draft_exists') setSheet(e.draft);
   else {setSheet(false); setError(sessionMessage(e));}
  } finally {pending.current = false; setBusy(false);}
 }
 return <section className="cardio-start" aria-label="Cronómetro de cardio">
  <h2>Elige tu primera actividad</h2>
  <p className="cardio-muted">Todavía no hay borrador: se crea cuando eliges la actividad. Puedes cambiar a Manual si ya terminaste.</p>
  {error && <Callout tone="error" alert title={error} actions={<Button onClick={() => void begin(false)}>Reintentar</Button>}/>}
  <div className="cardio-actions"><Button ref={trigger} variant="primary" disabled={busy} onClick={() => setPicker(true)}>Elegir actividad</Button></div>
  {picker && <ExercisePicker kind="cardio" onClose={() => {setPicker(false); trigger.current?.focus();}} onSelect={exercise => {setPicker(false); chosen.current = exercise; void begin(false);}}/>}
  {sheet !== false && <DraftSheet draft={sheet} restoreFocusTo={trigger.current} busy={busy} error={error}
   onContinue={() => {if (sheet && sheet.kind === 'cardio') onStarted(sheet, null); else router.push(loggerRoute);}}
   onDiscard={() => void begin(true)} onClose={() => {setSheet(false); setError('');}}/>}
 </section>;
}
function useNow(active: boolean) {
 const [now, setNow] = useState(() => Date.now());
 useEffect(() => {
  if (!active) return;
  setNow(Date.now());
  const timer = setInterval(() => setNow(Date.now()), 1000);
  return () => clearInterval(timer);
 }, [active]);
 return now;
}
function CardioEditor({initial, first, active}: {initial: Draft; first: Exercise | null; active: boolean}) {
 const h = useCardioDraft(initial), {state} = h, draft = state.local, entries = entriesOf(draft);
 const now = useNow(entries.some(e => e.running_since));
 const [picker, setPicker] = useState<'first' | 'next' | null>(null), [review, setReview] = useState(false), [finished, setFinished] = useState<CardioFinishResult | null>(null), [ended, setEnded] = useState(false), [loadingLatest, setLoadingLatest] = useState(false);
 const [nameText, setNameText] = useState(initial.routine_name || '');
 const nameTrimmed = nameText.trim(), nameValid = nameTrimmed.length >= 1 && nameTrimmed.length <= 80;
 const seeded = useRef(false), addButton = useRef<HTMLButtonElement>(null), lock = h.busy || state.conflict;
 useEffect(() => {
  if (seeded.current || !first || entriesOf(initial).length) return;
  seeded.current = true; h.addEntry(newEntry(first));
 // eslint-disable-next-line react-hooks/exhaustive-deps
 }, []);
 const hasTime = entries.some(e => e.running_since || (e.duration_s ?? 0) > 0);
 const timer = (index: number, action: TimerAction) => void h.exclusive(saved => sessions.timer(saved.version, action, index), d => d);
 async function nextEntry(exercise: Exercise) {
  setPicker(null);
  await h.exclusive(async saved => {
   const running = runningIndex(saved);
   let current = saved;
   if (running >= 0) current = await sessions.timer(current.version, 'pause', running);
   const list = [...entriesOf(current), newEntry(exercise)];
   current = await sessions.saveCardio(current.version, list, current.free && current.routine_name ? current.routine_name : undefined);
   return sessions.timer(current.version, 'start', list.length - 1);
  }, d => d);
  addButton.current?.focus();
 }
 async function startReview() {
  const ok = await h.exclusive(async saved => {const running = runningIndex(saved); return running >= 0 ? sessions.timer(saved.version, 'pause', running) : saved;}, d => d);
  if (ok) setReview(true);
 }
 async function saveSession(durations: (number | null)[]) {
  const result = await h.exclusive(async saved => {
   const before = entriesOf(saved), list = before.map((e, i) => ({...e, duration_s: durations[i]})).filter(e => e.duration_s !== null);
   let current = saved;
   if (list.length !== before.length || list.some((e, i) => e.duration_s !== before.filter(b => b.duration_s !== null)[i].duration_s)) current = await sessions.saveCardio(saved.version, list, saved.free && saved.routine_name ? saved.routine_name : undefined);
   return sessions.finishCardio(current.version);
  });
  if (result) setFinished(result);
 }
 async function latest() {
  setLoadingLatest(true); h.setActionError('');
  try {const d = await sessions.draft(); if (d && d.kind === 'cardio') h.load(d); else setEnded(true);}
  catch (e) {h.setActionError(sessionMessage(e));}
  finally {setLoadingLatest(false);}
 }
 if (finished) return <CardioSaved result={finished}/>;
 if (ended) return <Card as="section"><h2>Esta sesión ya no está en curso</h2><div className="cardio-actions"><ButtonLink variant="primary" href="/app/entreno">Volver a Entreno</ButtonLink></div></Card>;
 const totalS = entries.reduce((n, e) => n + entrySeconds(e, draft.server_now, state.syncedAt, now), 0);
 return <section className="cardio-editor" aria-label="Cronómetro de cardio">
  {active && <FocusedFlow/>}
  <header>
   {draft.free ? <Field label="Nombre de la sesión" value={nameText} disabled={lock} aria-invalid={!nameValid} error={nameValid ? undefined : 'El nombre debe tener entre 1 y 80 caracteres.'} onChange={e => {setNameText(e.target.value); const t = e.target.value.trim(); if (t.length >= 1 && t.length <= 80) h.rename(t);}}/> : <p>{draft.routine_name || 'Sesión en curso'}</p>}
  </header>
  {state.conflict ? <Callout tone="caution" alert level={3} title="Esta sesión cambió en otro dispositivo" actions={<Button disabled={loadingLatest} onClick={() => void latest()}>Cargar la última versión</Button>}>Tus cambios no se han guardado. Carga la última versión para continuar; el cronómetro seguirá donde está en el servidor.</Callout>
   : h.error ? <Callout tone="error" alert level={3} title="No guardado" actions={<Button onClick={h.retry}>Reintentar</Button>}><p>No se ha podido guardar</p><p>Hubo un problema de conexión. Lo que has escrito sigue aquí.</p></Callout>
   : <p role="status" className="cardio-muted">{h.dirty || h.saving ? 'Guardando tus cambios…' : 'Guardado'}</p>}
  {h.actionError && <Callout tone="error" alert title={h.actionError}/>}
  {state.unsaved.length > 0 && <Card as="section" aria-label="Tu entrada sin guardar"><h3>Tu entrada sin guardar</h3><p className="cardio-muted">Solo lectura · No se ha aplicado a la sesión</p>
   <ul className="cardio-unsaved">{state.unsaved.map((u, i) => <li key={i}>{u.name}{u.duration_s !== null && ' · ' + formatDuration(u.duration_s)}<br/>Distancia: {u.distance_km === null ? NO_RECORD : formatKm(u.distance_km)} · Pulsaciones medias: {u.avg_hr === null ? NO_RECORD : u.avg_hr + ' ppm'}{u.notes && <><br/>Notas: {u.notes}</>}</li>)}</ul>
   <div className="cardio-actions"><Button onClick={h.discardList}>Descartar lista</Button></div></Card>}
  {review ? <CardioReview entries={entries} busy={lock} onBack={() => setReview(false)} onSave={durations => void saveSession(durations)}/> : <>
   {!entries.length && <Card><h2>Elige tu primera actividad</h2><p className="cardio-muted">Terminar se activa cuando hay una actividad con tiempo.</p><div className="cardio-actions"><Button disabled={lock} onClick={() => setPicker('first')}>Elegir actividad</Button></div></Card>}
   {entries.map((entry, i) => <CardioEntryCard key={i} entry={entry} serverNow={draft.server_now} syncedAt={state.syncedAt} now={now} disabled={lock} onTimer={action => timer(i, action)} onEdit={patch => h.edit(i, patch)}/>)}
   {entries.length > 0 && <div className="cardio-actions"><Button ref={addButton} disabled={lock} onClick={() => setPicker('next')}>Siguiente entrada</Button></div>}
   {entries.length > 1 && <p className="cardio-muted">Tiempo total: {formatClock(totalS)}</p>}
   <p className="cardio-muted">El tiempo se cuenta desde la marca del servidor: sigue corriendo si cierras la pestaña o cambias de dispositivo.</p>
   {state.conflict && <p className="session-finish-hint">Carga la última versión para poder terminar.</p>}
   <ActionBar>
    <Button variant="primary" disabled={lock || h.saving || !!h.error || !hasTime} onClick={() => void startReview()}>Terminar sesión</Button>
    <DiscardSession completedSets={0} disabled={h.saving || h.busy} lost={`Se perderá el borrador y su tiempo: ${formatDuration(totalS)}. No se puede deshacer.`}/>
   </ActionBar></>}
  {picker && <ExercisePicker kind="cardio" onClose={() => setPicker(null)} onSelect={exercise => {if (picker === 'first') {setPicker(null); h.addEntry(newEntry(exercise));} else void nextEntry(exercise);}}/>}
 </section>;
}
