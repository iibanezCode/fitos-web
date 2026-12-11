"use client";
import Link from 'next/link';
import {useEffect, useId, useState} from 'react';
import {routines} from '../routines/api';
import type {Exercise} from '../routines/types';
import {formatDuration, formatKm, NO_RECORD} from '../exercises/format';
import {sessions, SessionError} from './api';
import {buildCardioBody, formatPace, formatWhen, historyRoute, serverCardioErrors, UNAVAILABLE_MESSAGE, validateCardio, type CardioErrors, type CardioField, type CardioValues} from './cardio-form';
import type {CardioResult} from './types';
const initial = (): CardioValues => ({name: '', exerciseId: '', hours: '0', minutes: '', distance: '', hr: '', notes: '', when: '', whenEdited: false});
const UNAVAILABLE = ['unknown_exercise', 'exercise_archived', 'wrong_kind'];
export function CardioManualForm() {
 const id = useId();
 const [values, setValues] = useState<CardioValues>(initial), [catalog, setCatalog] = useState<Exercise[] | null | undefined>(undefined);
 const [attempted, setAttempted] = useState(false), [status, setStatus] = useState<'idle' | 'saving' | 'error' | 'saved'>('idle');
 const [serverErrors, setServerErrors] = useState<CardioErrors>({}), [notice, setNotice] = useState(''), [result, setResult] = useState<CardioResult | null>(null), [pulse, setPulse] = useState<number | null>(null);
 function loadCatalog() {
  setCatalog(undefined);
  routines.exercises('', 'cardio').then(list => {
   setCatalog(list);
   setValues(v => v.exerciseId || !list.length ? v : {...v, exerciseId: list[0].id});
  }, () => setCatalog(null));
 }
 useEffect(() => {
  loadCatalog();
  setValues(v => v.whenEdited ? v : {...v, when: formatWhen(new Date())});
 }, []);
 const set = (patch: Partial<CardioValues>) => {setValues(v => ({...v, ...patch})); setServerErrors({}); if (status === 'error') setStatus('idle');};
 const local = attempted ? validateCardio(values, Date.now()) : {}, errors: CardioErrors = {...serverErrors, ...local};
 async function save() {
  setAttempted(true); setNotice('');
  if (status === 'saving' || !values.exerciseId) return;
  if (Object.keys(validateCardio(values, Date.now())).length) return;
  setStatus('saving'); setServerErrors({});
  try {
   const done = await sessions.logCardio(buildCardioBody(values));
   setPulse(values.hr.trim() ? Number(values.hr.trim()) : null); setResult(done); setStatus('saved');
  } catch (e) {
   const code = e instanceof SessionError ? e.code : '', details = e instanceof SessionError ? e.details as {fields?: {field?: string}[]} : {};
   const fields = serverCardioErrors(code, details);
   if (fields) {setServerErrors(fields); setStatus('idle');}
   else if (UNAVAILABLE.includes(code)) {setNotice(UNAVAILABLE_MESSAGE); setStatus('idle'); loadCatalog();}
   else setStatus('error');
  }
 }
 function reset() {setValues({...initial(), when: formatWhen(new Date()), exerciseId: catalog?.[0]?.id ?? ''}); setAttempted(false); setServerErrors({}); setNotice(''); setResult(null); setStatus('idle');}
 const err = (field: CardioField) => errors[field] ? <p className="cardio-error" role="alert" id={id + field}>{errors[field]}</p> : null;
 const bad = (field: CardioField) => ({'aria-invalid': errors[field] ? true : undefined, 'aria-describedby': errors[field] ? id + field : undefined});
 if (status === 'saved' && result) {
  const s = result.summary, name = result.session.name || result.session.routine_name || '';
  return <section className="cardio-saved" aria-label="Cardio guardado"><h2>Cardio guardado</h2>
   {name && <p>{name}</p>}
   <dl className="cardio-stats"><div><dt>Duración</dt><dd>{formatDuration(s.duration_s)}</dd></div><div><dt>Distancia</dt><dd>{s.distance_km === null ? NO_RECORD : formatKm(s.distance_km)}</dd></div><div><dt>Ritmo medio</dt><dd>{formatPace(s.pace_s_per_km) ?? NO_RECORD}</dd></div>{pulse !== null && <div><dt>Pulsaciones medias</dt><dd>{pulse} ppm</dd></div>}</dl>
   <div className="cardio-actions"><Link className="cardio-link" href={historyRoute}>Ver en Historial</Link><button type="button" onClick={reset}>Registrar otro</button></div>
  </section>;
 }
 const saving = status === 'saving';
 return <form className="cardio-form" noValidate onSubmit={e => {e.preventDefault(); void save();}}>
  <h2>Registrar cardio</h2>
  <p className="cardio-muted">Este formulario guarda una sesión terminada y no toca tu borrador: puedes usarlo aunque tengas una sesión de fuerza en curso.</p>
  {saving && <div role="status" aria-label="Guardando el cardio"><p>Guardando tu cardio…</p><div className="cardio-skeleton"/></div>}
  <label>Nombre de la sesión<input type="text" value={values.name} placeholder={'Cardio ' + new Date().getDate() + ' ' + ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'][new Date().getMonth()]} disabled={saving} onChange={e => set({name: e.target.value})} {...bad('name')}/></label>{err('name')}
  <label>Actividad{catalog === undefined ? <select disabled><option>Cargando…</option></select> : <select value={values.exerciseId} disabled={saving || !catalog?.length} onChange={e => set({exerciseId: e.target.value})}>{(catalog ?? []).map(x => <option key={x.id} value={x.id}>{x.name}</option>)}</select>}</label>
  {catalog === null && <div role="alert"><p>No se han podido cargar las actividades.</p><button type="button" onClick={loadCatalog}>Reintentar</button></div>}
  {catalog && !catalog.length && <p role="alert">No hay ejercicios de cardio disponibles.</p>}
  {notice && <p className="cardio-error" role="alert">{notice}</p>}
  <div className="cardio-pair" role="group" aria-label="Duración (horas y minutos)">
   <label>Duración, horas<input type="text" inputMode="numeric" autoComplete="off" value={values.hours} disabled={saving} onChange={e => set({hours: e.target.value})} {...bad('duration')}/></label>
   <label>Duración, minutos<input type="text" inputMode="numeric" autoComplete="off" value={values.minutes} disabled={saving} onChange={e => set({minutes: e.target.value})} {...bad('duration')}/></label>
  </div>{err('duration')}
  <label>Distancia (km)<input type="text" inputMode="decimal" autoComplete="off" value={values.distance} disabled={saving} onChange={e => set({distance: e.target.value})} {...bad('distance')}/></label>{err('distance')}
  <label>Pulsaciones medias (ppm)<input type="text" inputMode="numeric" autoComplete="off" value={values.hr} disabled={saving} onChange={e => set({hr: e.target.value})} {...bad('hr')}/></label>{err('hr')}
  <label>Notas<textarea rows={3} value={values.notes} disabled={saving} onChange={e => set({notes: e.target.value})} {...bad('notes')}/></label>{err('notes')}
  <label>Fecha y hora<input type="text" inputMode="numeric" autoComplete="off" value={values.when} disabled={saving} onChange={e => set({when: e.target.value, whenEdited: true})} {...bad('when')}/></label>{err('when')}
  {status === 'error' && <div role="alert"><p>No se ha podido guardar</p><p>Hubo un problema de conexión. Tus datos siguen aquí.</p><button type="button" onClick={() => void save()}>Reintentar</button></div>}
  <div className="cardio-actions"><button type="submit" className="cardio-save" disabled={saving}>{saving ? 'Guardando' : 'Guardar cardio'}</button><Link className="cardio-link" href="/app/entreno">Cancelar</Link></div>
 </form>;
}
