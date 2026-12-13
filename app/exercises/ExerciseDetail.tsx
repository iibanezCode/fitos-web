"use client";
import Link from 'next/link';
import {useRouter} from 'next/navigation';
import {useEffect,useRef,useState} from 'react';
import {routines,routineMessage,RoutineError} from '../routines/api';
import {Badge,Button,ButtonLink,Callout,Card,Figure, PageHeader, Skeleton} from '../ui';
import {ExerciseSheet} from '../routines/ExerciseSheet';
import type {CardioSummary,ExerciseDetailData,ExerciseSummary,LibraryExercise} from '../routines/types';
import {ExerciseDeleteDialog} from './ExerciseDeleteDialog';
import {LIBRARY_PATH,NO_RECORD,formatDate,formatDuration,formatKm,formatSet,traits,kindLabel} from './format';
import '../routines/routines.css';
import './exercises.css';
const count=(n:number)=>n>0?String(n):null;
const known=(text:string)=>text===NO_RECORD?null:text;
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
 if(error){
  const missing=error instanceof RoutineError&&error.status===404;
  return <section className="routines exercise-detail">{missing?<Callout tone="error" alert level={2} title="Ejercicio no encontrado" actions={<ButtonLink href={LIBRARY_PATH}>Biblioteca de ejercicios</ButtonLink>}>Este ejercicio no existe o no está disponible. Vuelve a la biblioteca para elegir otro.</Callout>
   :<Callout tone="error" alert level={2} title="No se ha podido cargar el ejercicio" actions={<Button onClick={()=>setAttempt(n=>n+1)}>Reintentar</Button>}>{routineMessage(error)}</Callout>}</section>;
 }
 if(!detail)return <section className="routines exercise-detail"><Skeleton variant="card" label="Cargando el ejercicio y su resumen de historial…"/></section>;
 const cardio=detail.kind==='cardio',summary=detail.summary as ExerciseSummary,cardioSummary=detail.summary as CardioSummary,own=!!detail.custom,label=detail.archived?'Archivado':own?'Propio':'Catálogo';
 return <section className="routines exercise-detail" aria-labelledby="exercise-title">
  <div className="exercise-body" inert={editing||deleting}>
  <header><PageHeader title={detail.name} id="exercise-title" /><span className="exercise-badge"><Badge>{label}</Badge></span></header>
  <p>{[traits(detail),kindLabel(detail.kind)].filter(Boolean).join(' · ')}</p>
  {detail.archived&&<Callout tone="info" title="Archivado: no sale en el selector y no se puede editar hasta restaurarlo. Sigue en las rutinas y sesiones que ya lo usan."/>}
  {notice&&<div role="status"><Callout tone="info" title={notice}/></div>}
  {restoreFailed&&<Callout tone="error" alert level={2} title="Restaurar ha fallado">No se ha restaurado «{detail.name}». Sigue archivado. Inténtalo de nuevo.</Callout>}
  {cardio?<><Card><dl className="exercise-figures">
   <Figure label="Rutinas que lo usan" value={count(detail.routines)} missing={NO_RECORD}/>
   <Figure label="Sesiones" value={count(cardioSummary.sessions)} missing={NO_RECORD}/>
   <Figure label="Duración total" value={known(formatDuration(cardioSummary.duration_s))} missing={NO_RECORD}/>
   <Figure label="Distancia total" value={known(formatKm(cardioSummary.distance_km))} missing={NO_RECORD}/>
   <Figure label="Última vez" value={cardioSummary.last?known(formatDate(cardioSummary.last.performed_at)):null} missing={NO_RECORD}/>
  </dl></Card>
  <Card><h2>Última sesión</h2><p>{cardioSummary.last?[formatDuration(cardioSummary.last.duration_s),formatKm(cardioSummary.last.distance_km)].join(' · '):NO_RECORD}</p></Card>
  {cardioSummary.sessions===0&&<p>Todavía no has registrado ninguna sesión de cardio con este ejercicio. Las sesiones sin terminar no cuentan.</p>}</>:<>
  <Card><dl className="exercise-figures">
   <Figure label="Rutinas que lo usan" value={count(detail.routines)} missing={NO_RECORD}/>
   <Figure label="Sesiones" value={count(summary.sessions)} missing={NO_RECORD}/>
   <Figure label="Series completadas" value={count(summary.sets)} missing={NO_RECORD}/>
   <Figure label="Última vez" value={summary.last?known(formatDate(summary.last.performed_at)):null} missing={NO_RECORD}/>
  </dl></Card>
  <Card><h2>Última sesión</h2><p>{summary.last?summary.last.sets.map(s=>formatSet(s.weight_kg,s.reps)).join(' · '):NO_RECORD}</p></Card>
  <Card><h2>Mejor serie</h2>{summary.best?<p className="exercise-best">{formatSet(summary.best.weight_kg,summary.best.reps)} · {formatDate(summary.best.date)} <Link href={'/app/entreno/sesiones/'+encodeURIComponent(summary.best.session_id)}>Ver sesión</Link></p>:<p>{NO_RECORD}</p>}</Card>
  {summary.sessions===0&&<p>Todavía no has completado ninguna serie de este ejercicio. Las sesiones sin terminar no cuentan.</p>}
  </>}
  {own&&(detail.archived?<div className="exercise-actions"><Button variant="primary" onClick={()=>void restore()}>Restaurar</Button></div>
   :<div className="exercise-actions"><Button onClick={open(setEditing)}>Editar</Button><Button variant="danger" onClick={open(setDeleting)}>Eliminar</Button></div>)}
  </div>
  {editing&&<ExerciseSheet initialName={detail.name} exercise={detail} onClose={()=>{setEditing(false);trigger.current?.focus();}} onSaved={saved=>{merge(saved);setEditing(false);trigger.current?.focus();}}/>}
  {deleting&&<ExerciseDeleteDialog name={detail.name} used={detail.used} routines={detail.routines} sessions={summary.sessions} failed={failed} busy={busy} restoreFocusTo={trigger.current} onConfirm={()=>void confirmDelete()} onCancel={()=>{setDeleting(false);setFailed(false);}}/>}
 </section>;
}