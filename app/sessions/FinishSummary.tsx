"use client";
import {useRef, useState} from 'react';
import {routines, RoutineError} from '../routines/api';
import {Button, ButtonLink, Callout, Card, Field, ListRow, Stat} from '../ui';
import {formatWeight} from '../account/units';
import type {FinishResult} from './types';
import './sessions.css';
function saveMessage(e: unknown): string {
 if (e instanceof RoutineError) {
  if (e.status === 401) return 'Tu sesión ha caducado';
  if (e.code === 'invalid_name') return 'El nombre debe tener de 1 a 255 caracteres.';
  if (e.code === 'csrf_failed') return 'No se ha podido validar la solicitud. Recarga la página e inténtalo de nuevo.';
  if (e.code === 'network_error') return 'Comprueba tu conexión e inténtalo de nuevo.';
 }
 return 'No se ha podido guardar la rutina. Tu sesión sigue guardada y puedes volver a intentarlo.';
}
export function FinishSummary({finished, free, sessionName, draftId}: {finished: FinishResult; free: boolean; sessionName: string; draftId?: string}) {
 const {summary} = finished, session = finished.session as {id?: string} | null, sessionId = session?.id || draftId;
 const [name, setName] = useState(sessionName), [saving, setSaving] = useState(false), [error, setError] = useState(''), [saved, setSaved] = useState<{id?: string; name: string} | null>(null);
 const pending = useRef(false), trimmed = name.trim(), valid = trimmed.length >= 1 && trimmed.length <= 255;
 async function save() {
  if (pending.current || saved || !sessionId || !valid) return;
  pending.current = true; setSaving(true); setError('');
  try {
   const routine = await routines.fromSession(sessionId, trimmed === sessionName.trim() ? undefined : trimmed);
   setSaved({id: routine.id, name: routine.name || trimmed});
  } catch (e) {setError(saveMessage(e));}
  finally {pending.current = false; setSaving(false);}
 }
 const records = summary.new_records ?? [];
 return <>
  <div className="session-summary" aria-label="Resumen de la sesión">
   <div className="session-stats"><Stat label="Duración" value={`${Math.floor(summary.duration_s / 60)} min ${summary.duration_s % 60} s`}/><Stat label="Series completadas" value={String(summary.sets)}/><Stat label="Volumen" value={formatWeight(summary.volume_kg, 'kg')}/></div>
   {records.length > 0 && <section aria-labelledby="session-records-title"><h2 id="session-records-title">Récords batidos</h2><Card as="ul" aria-labelledby="session-records-title">{records.map(record => <ListRow key={record.exercise_id} title={`${record.name}: ${formatWeight(record.weight_kg, 'kg')} × ${record.reps} ${record.reps === 1 ? 'repetición' : 'repeticiones'}`}/>)}</Card></section>}
  </div>
  {free && !!sessionId && <section className="session-save-routine" aria-labelledby="save-routine-title">
   <h2 id="save-routine-title">Guardar como rutina</h2>
   {saved ? <><p role="status">Rutina guardada</p>{saved.id && <div className="session-actions"><ButtonLink href={'/app/entreno/rutinas/' + encodeURIComponent(saved.id)}>Ver rutina «{saved.name}»</ButtonLink></div>}<p>Una sola vez: repetir crearía otra rutina.</p></> : <>
    <p>Crea una rutina con los ejercicios de esta sesión, sus series completadas y las repeticiones de la primera serie.</p>
    <Field label="Nombre de la rutina" value={name} disabled={saving} aria-invalid={!valid} error={valid ? undefined : 'El nombre debe tener de 1 a 255 caracteres.'} onChange={e => setName(e.target.value)}/>
    {error && <Callout tone="error" alert title={error}/>}
    <div className="session-actions"><Button variant="primary" disabled={saving || !valid} onClick={() => void save()}>{saving ? 'Guardando…' : error ? 'Reintentar' : 'Guardar como rutina'}</Button></div>
   </>}
  </section>}
 </>;
}
