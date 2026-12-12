"use client";
import Link from 'next/link';
import {useRouter} from 'next/navigation';
import {StartRoutine} from '../sessions/StartRoutine';
import {useEffect,useRef,useState} from 'react';
import {routines,resolveNames,routineMessage,RoutineError} from './api';
import {RoutineDeleteDialog} from './RoutineDeleteDialog';
import type {Routine} from './types';
import {formatTarget,kindLabel} from '../exercises/format';
import './routines.css';
type Action='archive'|'restore'|'duplicate'|'remove';
type Notice={kind:'status';text:string}|{kind:'error';action:Action;error:unknown};
const verbs:Record<Action,string>={archive:'archivar',restore:'restaurar',duplicate:'duplicar',remove:'eliminar'};
const home='/app/entreno?segmento=rutinas';
const canRetry=(error:unknown)=>!(error instanceof RoutineError&&(error.status===401||error.status===404||error.status===409||error.code==='csrf_failed'));
export function RoutineDetail({id,duplicated=false}:{id:string;duplicated?:boolean}){
 const router=useRouter(),lock=useRef(false),deleteTrigger=useRef<HTMLButtonElement>(null);
 const [routine,setRoutine]=useState<Routine|null>(null),[error,setError]=useState<unknown>(null),[attempt,setAttempt]=useState(0);
 const [busy,setBusy]=useState(false),[notice,setNotice]=useState<Notice|null>(null),[confirming,setConfirming]=useState(false);
 useEffect(()=>{let active=true;setRoutine(null);setError(null);setNotice(null);setConfirming(false);setBusy(false);lock.current=false;
  routines.get(id).then(resolveNames).then(r=>{if(!active)return;setRoutine(r);if(duplicated)setNotice({kind:'status',text:'Rutina duplicada. Ahora estás viendo «'+r.name+'».'});},e=>{if(active)setError(e);});
  return()=>{active=false;};},[id,attempt]);
 async function act(action:Action){
  if(lock.current)return;
  lock.current=true;setBusy(true);setNotice(null);
  try{
   if(action==='duplicate'){const copy=await routines.duplicate(id);if(!copy.id)throw new RoutineError('missing_id');router.push('/app/entreno/rutinas/'+encodeURIComponent(copy.id)+'?duplicada=1');}
   else if(action==='remove'){await routines.remove(id);router.push(home);}
   else{await routines[action](id);setRoutine(current=>current&&{...current,archived:action==='archive'});setNotice({kind:'status',text:action==='archive'?'Rutina archivada':'Rutina restaurada'});}
  }catch(e){setNotice({kind:'error',action,error:e});}
  finally{lock.current=false;setBusy(false);}
 }
 if(error)return <section className="routines" role="alert"><h1>{routineMessage(error)}</h1>{error instanceof RoutineError&&error.status===404?<Link href={home}>Volver a rutinas</Link>:error instanceof RoutineError&&error.status===401?<Link href="/login">Iniciar sesión</Link>:<button onClick={()=>setAttempt(n=>n+1)}>Volver a cargar</button>}</section>;
 if(!routine)return <p role="status">Cargando rutina…</p>;
 const archived=!!routine.archived;
 return <section className="routines"><header className="routine-detail-header"><h1>{routine.name}</h1><span className="routine-badge">{kindLabel(routine.kind)}</span>{archived&&<span className="routine-badge">Archivada</span>}</header>
 {notice?.kind==='status'&&<p className="routine-notice" role="status">{notice.text}</p>}
 {notice?.kind==='error'&&<div className="routine-alert" role="alert"><h2>No se ha podido {verbs[notice.action]} la rutina</h2><p>{routineMessage(notice.error)}</p><div className="routine-actions">{canRetry(notice.error)&&<button disabled={busy} onClick={()=>void act(notice.action)}>Reintentar</button>}<button onClick={()=>setNotice(null)}>Cerrar</button></div></div>}
 <div className="routine-actions routine-detail-actions" role="group" aria-label={archived?'Acciones de la rutina archivada':'Acciones de la rutina'}>
  {archived?<button className="routine-primary" disabled={busy} onClick={()=>void act('restore')}>Restaurar</button>
   :<><StartRoutine id={id} name={routine.name} disabled={busy}/><button type="button" disabled={busy} onClick={()=>router.push('/app/entreno/rutinas/'+encodeURIComponent(id)+'/editar')}>Editar</button></>}
  <button disabled={busy} onClick={()=>void act('duplicate')}>Duplicar</button>
  {!archived&&<button disabled={busy} onClick={()=>void act('archive')}>Archivar</button>}
  <button ref={deleteTrigger} className="routine-danger" disabled={busy} onClick={()=>setConfirming(true)}>Eliminar</button>
 </div>
 <p>{archived?'Esta rutina está archivada y es de solo lectura. Para editarla o empezarla, restáurala primero.':'Archivar no pide confirmación: la rutina se mueve a «Rutinas archivadas» y puedes restaurarla cuando quieras.'}</p>
 {routine.notes&&<p>{routine.notes}</p>}<ol className="routine-list">{routine.exercises.map((item,i)=><li className="routine-card" key={i}><h2>{item.name}</h2><p>{routine.kind==='cardio'?formatTarget(item):item.target_sets+' series · '+item.target_reps+' repeticiones'}</p>{item.notes&&<p>{item.notes}</p>}</li>)}</ol>
 {confirming&&<RoutineDeleteDialog name={routine.name} restoreFocusTo={deleteTrigger.current} onCancel={()=>setConfirming(false)} onConfirm={()=>{setConfirming(false);void act('remove');}}/>}</section>;
}
