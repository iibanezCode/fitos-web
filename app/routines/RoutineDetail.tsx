"use client";
import {useRouter} from 'next/navigation';
import {StartRoutine} from '../sessions/StartRoutine';
import {useEffect,useRef,useState} from 'react';
import {Badge,Button,ButtonLink,Callout,Card, PageHeader, Skeleton} from '../ui';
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
 if(error)return <section className="routines" role="alert"><PageHeader title={routineMessage(error)} /><div className="routine-actions">{error instanceof RoutineError&&error.status===404?<ButtonLink href={home}>Volver a rutinas</ButtonLink>:error instanceof RoutineError&&error.status===401?<ButtonLink href="/login">Iniciar sesión</ButtonLink>:<Button onClick={()=>setAttempt(n=>n+1)}>Volver a cargar</Button>}</div></section>;
 if(!routine)return <Skeleton variant="card" label="Cargando rutina…"/>;
 const archived=!!routine.archived;
 return <section className="routines"><header className="routine-detail-header"><PageHeader title={routine.name} /><span className="routine-badge"><Badge>{kindLabel(routine.kind)}</Badge></span>{archived&&<span className="routine-badge"><Badge>Archivada</Badge></span>}</header>
 {notice?.kind==='status'&&<div className="routine-notice" role="status"><Callout tone="info" title={notice.text}/></div>}
 {notice?.kind==='error'&&<div className="routine-notice"><Callout tone="error" alert level={2} title={'No se ha podido '+verbs[notice.action]+' la rutina'} actions={<>{canRetry(notice.error)&&<Button disabled={busy} onClick={()=>void act(notice.action)}>Reintentar</Button>}<Button variant="tertiary" onClick={()=>setNotice(null)}>Cerrar</Button></>}>{routineMessage(notice.error)}</Callout></div>}
 <div className="routine-actions routine-detail-actions" role="group" aria-label={archived?'Acciones de la rutina archivada':'Acciones de la rutina'}>
  {archived?<Button variant="primary" disabled={busy} onClick={()=>void act('restore')}>Restaurar</Button>
   :<><StartRoutine id={id} name={routine.name} disabled={busy}/><Button disabled={busy} onClick={()=>router.push('/app/entreno/rutinas/'+encodeURIComponent(id)+'/editar')}>Editar</Button></>}
  <Button disabled={busy} onClick={()=>void act('duplicate')}>Duplicar</Button>
  {!archived&&<Button disabled={busy} onClick={()=>void act('archive')}>Archivar</Button>}
  <Button ref={deleteTrigger} variant="danger" disabled={busy} onClick={()=>setConfirming(true)}>Eliminar</Button>
 </div>
 <p>{archived?'Esta rutina está archivada y es de solo lectura. Para editarla o empezarla, restáurala primero.':'Archivar no pide confirmación: la rutina se mueve a «Rutinas archivadas» y puedes restaurarla cuando quieras.'}</p>
 {routine.notes&&<p>{routine.notes}</p>}<Card as="ol">{routine.exercises.map((item,i)=><li className="routine-row" key={i}><h2>{item.name}</h2><p>{routine.kind==='cardio'?formatTarget(item):item.target_sets+' series · '+item.target_reps+' repeticiones'}</p>{item.notes&&<p>{item.notes}</p>}</li>)}</Card>
 {confirming&&<RoutineDeleteDialog name={routine.name} restoreFocusTo={deleteTrigger.current} onCancel={()=>setConfirming(false)} onConfirm={()=>{setConfirming(false);void act('remove');}}/>}</section>;
}
