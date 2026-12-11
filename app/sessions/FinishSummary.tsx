"use client";
import Link from 'next/link';
import {useRef, useState} from 'react';
import {routines, RoutineError} from '../routines/api';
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
  <div className="session-summary" aria-label="Resumen de la sesión"><p>Duración: {Math.floor(summary.duration_s / 60)} min {summary.duration_s % 60} s</p><p>Series completadas: {summary.sets}</p><p>Volumen: {formatWeight(summary.volume_kg, 'kg')}</p>{records.length > 0 && <section aria-labelledby="session-records-title"><h2 id="session-records-title">Récords batidos</h2><ul>{records.map(record => <li key={record.exercise_id}>{record.name}: {formatWeight(record.weight_kg, 'kg')} × {record.reps} {record.reps === 1 ? 'repetición' : 'repeticiones'}</li>)}</ul></section>}</div>
  {free && !!sessionId && <section className="session-summary session-save-routine" aria-labelledby="save-routine-title">
   <h2 id="save-routine-title">Guardar como rutina</h2>
   {saved ? <><p role="status">Rutina guardada</p>{saved.id && <Link href={'/app/entreno/rutinas/' + encodeURIComponent(saved.id)}>Ver rutina «{saved.name}»</Link>}<p>Una sola vez: repetir crearía otra rutina.</p></> : <>
    <p>Crea una rutina con los ejercicios de esta sesión, sus series completadas y las repeticiones de la primera serie.</p>
    <label>Nombre de la rutina<input value={name} disabled={saving} aria-invalid={!valid} onChange={e => setName(e.target.value)}/></label>
    {!valid && <p role="alert">El nombre debe tener de 1 a 255 caracteres.</p>}
    {error && <p role="alert">{error}</p>}
    <button type="button" disabled={saving || !valid} onClick={() => void save()}>{saving ? 'Guardando…' : error ? 'Reintentar' : 'Guardar como rutina'}</button>
   </>}
  </section>}
 </>;
}
