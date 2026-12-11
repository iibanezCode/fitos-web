"use client";
import Link from 'next/link';
import {useRouter} from 'next/navigation';
import {useEffect,useRef,useState} from 'react';
import {routines,routineMessage,RoutineError} from '../routines/api';
import {ExerciseSheet} from '../routines/ExerciseSheet';
import type {CardioSummary,ExerciseDetailData,ExerciseSummary,LibraryExercise} from '../routines/types';
import {ExerciseDeleteDialog} from './ExerciseDeleteDialog';
import {LIBRARY_PATH,NO_RECORD,formatDate,formatDuration,formatKm,formatSet,traits,kindLabel} from './format';
import '../routines/routines.css';
import './exercises.css';
const count=(n:number)=>n>0?String(n):NO_RECORD;
export function ExerciseDetail({id}:{id:string}){
 const router=useRouter();
 const [detail,setDetail]=useState<ExerciseDetailData|null>(null),[error,setError]=useState<unknown>(null),[attempt,setAttempt]=useState(0);
 const [editing,setEditing]=useState(false),[deleting,setDeleting]=useState(false),[busy,setBusy]=useState(false),[failed,setFailed]=useState(false),[restoreFailed,setRestoreFailed]=useState(false),[notice,setNotice]=useState('');
 const trigger=useRef<HTMLElement|null>(null);
 useEffect(()=>{let active=true;setDetail(null);setError(null);routines.exerciseDetail(id).then(d=>{if(active)setDetail(d);},e=>{if(active)setError(e);});return()=>{active=false;};},[id,attempt]);
 const merge=(exercise:LibraryExercise|null)=>exercise&&setDetail(d=>d&&{...d,...exercise,used:d.used,routines:d.routines,summary:d.summary} as ExerciseDetailData);
 async function confirmDelete(){
  setBusy(true);setFailed(false);
  try{
   const result=await routines.deleteExercise(id);
   setBusy(false);setDeleting(false);
   if(result.outcome==='deleted'){router.push(LIBRARY_PATH);return;}
   merge(result.exercise);setNotice('Ejercicio archivado. Puedes restaurarlo cuando quieras.');
  }catch{setBusy(false);setFailed(true);}
 }
 async function restore(){
  setRestoreFailed(false);
  try{merge(await routines.restoreExercise(id));setNotice('');}catch{setRestoreFailed(true);}
 }
 function open(set:(v:boolean)=>void){return(e:React.MouseEvent<HTMLElement>)=>{trigger.current=e.currentTarget;set(true);};}
 const crumbs=<p><Link className="routine-back" href="/app/entreno">Entreno</Link> / <Link className="routine-back" href={LIBRARY_PATH}>Biblioteca de ejercicios</Link></p>;
 if(error){
  const missing=error instanceof RoutineError&&error.status===404;
  return <section className="routines exercise-detail">{crumbs}{missing?<div role="alert" className="routine-alert"><h2>Ejercicio no encontrado</h2><p>Este ejercicio no existe o no está disponible. Vuelve a la biblioteca para elegir otro.</p><Link href={LIBRARY_PATH}>Biblioteca de ejercicios</Link></div>
   :<div role="alert" className="routine-alert"><h2>No se ha podido cargar el ejercicio</h2><p>{routineMessage(error)}</p><button type="button" onClick={()=>setAttempt(n=>n+1)}>Reintentar</button></div>}</section>;
 }
 if(!detail)return <section className="routines exercise-detail">{crumbs}<p role="status">Cargando el ejercicio y su resumen de historial…</p></section>;
 const cardio=detail.kind==='cardio',summary=detail.summary as ExerciseSummary,cardioSummary=detail.summary as CardioSummary,own=!!detail.custom,label=detail.archived?'Archivado':own?'Propio':'Catálogo';
 return <section className="routines exercise-detail" aria-labelledby="exercise-title">
  <div inert={editing||deleting}>
  {crumbs}
  <header><h1 id="exercise-title">{detail.name}</h1><span className="routine-badge">{label}</span></header>
  <p>{[traits(detail),kindLabel(detail.kind)].filter(Boolean).join(' · ')}</p>
  {detail.archived&&<p className="routine-notice">Archivado: no sale en el selector y no se puede editar hasta restaurarlo. Sigue en las rutinas y sesiones que ya lo usan.</p>}
  {notice&&<p role="status">{notice}</p>}
  {restoreFailed&&<div role="alert" className="routine-alert"><h2>Restaurar ha fallado</h2><p>No se ha restaurado «{detail.name}». Sigue archivado. Inténtalo de nuevo.</p></div>}
  {cardio?<><dl className="exercise-figures">
   <div><dt>Rutinas que lo usan</dt><dd>{count(detail.routines)}</dd></div>
   <div><dt>Sesiones</dt><dd>{count(cardioSummary.sessions)}</dd></div>
   <div><dt>Duración total</dt><dd>{formatDuration(cardioSummary.duration_s)}</dd></div>
   <div><dt>Distancia total</dt><dd>{formatKm(cardioSummary.distance_km)}</dd></div>
   <div><dt>Última vez</dt><dd>{cardioSummary.last?formatDate(cardioSummary.last.performed_at):NO_RECORD}</dd></div>
  </dl>
  <div className="routine-card"><h2>Última sesión</h2><p>{cardioSummary.last?[formatDuration(cardioSummary.last.duration_s),formatKm(cardioSummary.last.distance_km)].join(' · '):NO_RECORD}</p></div>
  {cardioSummary.sessions===0&&<p>Todavía no has registrado ninguna sesión de cardio con este ejercicio. Las sesiones sin terminar no cuentan.</p>}</>:<>
  <dl className="exercise-figures">
   <div><dt>Rutinas que lo usan</dt><dd>{count(detail.routines)}</dd></div>
   <div><dt>Sesiones</dt><dd>{count(summary.sessions)}</dd></div>
   <div><dt>Series completadas</dt><dd>{count(summary.sets)}</dd></div>
   <div><dt>Última vez</dt><dd>{summary.last?formatDate(summary.last.performed_at):NO_RECORD}</dd></div>
  </dl>
  <div className="routine-card"><h2>Última sesión</h2><p>{summary.last?summary.last.sets.map(s=>formatSet(s.weight_kg,s.reps)).join(' · '):NO_RECORD}</p></div>
  <div className="routine-card"><h2>Mejor serie</h2>{summary.best?<p>{formatSet(summary.best.weight_kg,summary.best.reps)} · {formatDate(summary.best.date)} <Link href={'/app/entreno/sesiones/'+encodeURIComponent(summary.best.session_id)}>Ver sesión</Link></p>:<p>{NO_RECORD}</p>}</div>
  {summary.sessions===0&&<p>Todavía no has completado ninguna serie de este ejercicio. Las sesiones sin terminar no cuentan.</p>}
  </>}
  {own&&(detail.archived?<div className="routine-actions"><button type="button" className="routine-primary" onClick={()=>void restore()}>Restaurar</button></div>
   :<div className="routine-actions"><button type="button" onClick={open(setEditing)}>Editar</button><button type="button" className="routine-danger" onClick={open(setDeleting)}>Eliminar</button></div>)}
  </div>
  {editing&&<ExerciseSheet initialName={detail.name} exercise={detail} onClose={()=>{setEditing(false);trigger.current?.focus();}} onSaved={saved=>{merge(saved);setEditing(false);trigger.current?.focus();}}/>}
  {deleting&&<ExerciseDeleteDialog name={detail.name} used={detail.used} routines={detail.routines} sessions={summary.sessions} failed={failed} busy={busy} restoreFocusTo={trigger.current} onConfirm={()=>void confirmDelete()} onCancel={()=>{setDeleting(false);setFailed(false);}}/>}
 </section>;
}
