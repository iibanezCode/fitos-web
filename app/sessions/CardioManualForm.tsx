"use client";
import {useEffect, useId, useState} from 'react';
import {routines} from '../routines/api';
import {Button, ButtonLink, Callout, Card, Field, Figure, Select, Textarea} from '../ui';
import type {Exercise} from '../routines/types';
import {formatDuration, formatKm, NO_RECORD} from '../exercises/format';
import {sessions, SessionError} from './api';
import {buildCardioBody, formatPace, formatWhen, historyRoute, serverCardioErrors, UNAVAILABLE_MESSAGE, validateCardio, type CardioErrors, type CardioValues} from './cardio-form';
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
 const duration = id + '-duration';
 if (status === 'saved' && result) {
  const s = result.summary, name = result.session.name || result.session.routine_name || '';
  return <Card as="section" aria-label="Cardio guardado"><h2>Cardio guardado</h2>
   {name && <p>{name}</p>}
   <dl className="cardio-stats"><Figure label="Duración" value={formatDuration(s.duration_s)}/><Figure label="Distancia" value={s.distance_km === null ? null : formatKm(s.distance_km)} missing={NO_RECORD}/><Figure label="Ritmo medio" value={formatPace(s.pace_s_per_km)} missing={NO_RECORD}/>{pulse !== null && <Figure label="Pulsaciones medias" value={pulse + ' ppm'}/>}</dl>
   <div className="cardio-actions"><ButtonLink variant="primary" href={historyRoute}>Ver en Historial</ButtonLink><Button onClick={reset}>Registrar otro</Button></div>
  </Card>;
 }
 const saving = status === 'saving';
 return <form className="cardio-form" noValidate onSubmit={e => {e.preventDefault(); void save();}}>
  <p className="cardio-muted">Este formulario guarda una sesión terminada y no toca tu borrador: puedes usarlo aunque tengas una sesión de fuerza en curso.</p>
  {saving && <div role="status" aria-label="Guardando el cardio"><p>Guardando tu cardio…</p><div className="cardio-skeleton"/></div>}
  <Field label="Nombre de la sesión" value={values.name} placeholder={'Cardio ' + new Date().getDate() + ' ' + ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'][new Date().getMonth()]} disabled={saving} error={errors.name} onChange={e => set({name: e.target.value})}/>
  {catalog === undefined ? <Select label="Actividad" disabled><option>Cargando…</option></Select> : <Select label="Actividad" value={values.exerciseId} disabled={saving || !catalog?.length} onChange={e => set({exerciseId: e.target.value})}>{(catalog ?? []).map(x => <option key={x.id} value={x.id}>{x.name}</option>)}</Select>}
  {catalog === null && <Callout tone="error" alert title="No se han podido cargar las actividades." actions={<Button onClick={loadCatalog}>Reintentar</Button>}/>}
  {catalog && !catalog.length && <Callout tone="caution" alert title="No hay ejercicios de cardio disponibles."/>}
  {notice && <Callout tone="error" alert title={notice}/>}
  <div className="cardio-pair" role="group" aria-label="Duración (horas y minutos)">
   <Field label="Duración, horas" inputMode="numeric" autoComplete="off" value={values.hours} disabled={saving} error={errors.duration} errorId={duration} onChange={e => set({hours: e.target.value})}/>
   <Field label="Duración, minutos" inputMode="numeric" autoComplete="off" value={values.minutes} disabled={saving} aria-invalid={errors.duration ? true : undefined} aria-describedby={errors.duration ? duration : undefined} onChange={e => set({minutes: e.target.value})}/>
  </div>
  <Field label="Distancia (km)" inputMode="decimal" autoComplete="off" value={values.distance} disabled={saving} error={errors.distance} onChange={e => set({distance: e.target.value})}/>
  <Field label="Pulsaciones medias (ppm)" inputMode="numeric" autoComplete="off" value={values.hr} disabled={saving} error={errors.hr} onChange={e => set({hr: e.target.value})}/>
  <Textarea label="Notas" rows={3} value={values.notes} disabled={saving} error={errors.notes} onChange={e => set({notes: e.target.value})}/>
  <Field label="Fecha y hora" inputMode="numeric" autoComplete="off" value={values.when} disabled={saving} error={errors.when} onChange={e => set({when: e.target.value, whenEdited: true})}/>
  {status === 'error' && <Callout tone="error" alert title="No se ha podido guardar" actions={<Button onClick={() => void save()}>Reintentar</Button>}>Hubo un problema de conexión. Tus datos siguen aquí.</Callout>}
  <div className="cardio-actions"><Button type="submit" variant="primary" disabled={saving}>{saving ? 'Guardando' : 'Guardar cardio'}</Button><ButtonLink variant="tertiary" href="/app/entreno">Cancelar</ButtonLink></div>
 </form>;
}
