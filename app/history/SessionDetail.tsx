'use client';
import {useEffect,useState} from 'react';
import {useRouter} from 'next/navigation';
import {useProfile,useUnits} from '../account/ProfileProvider';
import {Button,ButtonLink,Card,Figure, PageHeader, Skeleton} from '../ui';
import {history,HistoryError,historyMessage} from './api';
import {formatKm,formatDuration as formatCardioDuration,NO_RECORD} from '../exercises/format';
import {formatPace} from '../sessions/cardio-form';
import {entryFigures,formatDate,formatDateTime,formatDuration,formatVolume,hasDistance,isCardio,routineName,sessionName,setCount,totalVolume} from './format';
import type {SessionDetailData} from './types';
import {ConfirmDelete} from './ConfirmDelete';
import './history.css';
export function SessionDetail({id}:{id:string}){
 const router=useRouter(),profile=useProfile(),unit=useUnits()||'kg',timeZone=profile.profile?.timezone||'Europe/Madrid';
 const [session,setSession]=useState<SessionDetailData|null>(null),[error,setError]=useState<unknown>(null),[attempt,setAttempt]=useState(0),[confirm,setConfirm]=useState(false),[busy,setBusy]=useState(false),[deleteError,setDeleteError]=useState<unknown>(null);
 useEffect(()=>{let active=true;setSession(null);setError(null);history.get(id).then(data=>{if(active)setSession(data);},e=>{if(active)setError(e);});return()=>{active=false;};},[id,attempt]);
 async function remove(){if(busy)return;setBusy(true);setDeleteError(null);try{await history.remove(id);router.replace('/app/entreno?segmento=sesiones');}catch(e){if(e instanceof HistoryError&&e.status===404)router.replace('/app/entreno?segmento=sesiones');else setDeleteError(e);}finally{setBusy(false);}}
 if(error)return <section className="history" role="alert"><PageHeader title={historyMessage(error)} /><div className="history-actions">{error instanceof HistoryError&&error.status===404?<ButtonLink href="/app/entreno?segmento=sesiones">Volver a sesiones</ButtonLink>:error instanceof HistoryError&&error.status===401?<ButtonLink href="/login">Iniciar sesión</ButtonLink>:<Button onClick={()=>setAttempt(n=>n+1)}>Volver a cargar</Button>}</div></section>;
 if(!session)return <Skeleton variant="card" label="Cargando sesión…"/>;
 const cardio=isCardio(session),name=sessionName(session);
 if(cardio)return <section className="history"><header><PageHeader title={name} /><p>{formatDateTime(session.started_at,timeZone)}</p></header>
 <Card><dl className="history-stats"><Figure label="Duración" value={formatCardioDuration(session.duration_s)}/><Figure label="Distancia" value={hasDistance(session.distance_km)?formatKm(session.distance_km):null} missing="Sin distancia"/><Figure label="Ritmo medio" value={formatPace(session.pace_s_per_km)} missing={NO_RECORD}/></dl></Card>
 <Card as="ol">{(session.entries??[]).map((entry,index)=><li className="history-row" key={entry.exercise_id+'-'+index}><h2>{index+1}. {entry.name||'Actividad desconocida'}</h2><p>{entryFigures(entry).join(' · ')}</p>{entry.notes&&<p>{entry.notes}</p>}</li>)}</Card>
 <div className="history-actions"><Button variant="danger" onClick={()=>{setDeleteError(null);setConfirm(true);}}>Eliminar sesión</Button></div>{confirm&&<ConfirmDelete name={name} cardio busy={busy} error={deleteError} onCancel={()=>setConfirm(false)} onConfirm={remove}/>}
 </section>;
 return <section className="history"><header><PageHeader title={routineName(session.routine_name)} /><p>{formatDate(session.started_at,timeZone)} · {formatDuration(session.duration_s)}</p><p>{setCount(session)} series · {formatVolume(totalVolume(session),unit)}</p></header>
 <Card as="ol">{session.exercises.map((exercise,index)=><li className="history-row" key={exercise.exercise_id+'-'+index}><h2>{exercise.name||'Ejercicio desconocido'}</h2><p>Volumen: {formatVolume(exercise.volume_kg??exercise.sets.reduce((sum,set)=>sum+(set.weight_kg||0)*(set.reps||0),0),unit)}</p>{exercise.notes&&<p>{exercise.notes}</p>}<ol className="history-sets">{exercise.sets.map((set,i)=><li key={i}>Serie {i+1}: {set.weight_kg==null?'Sin peso':formatVolume(set.weight_kg,unit)} · {set.reps??0} repeticiones</li>)}</ol></li>)}</Card>
 <div className="history-actions"><Button variant="danger" onClick={()=>{setDeleteError(null);setConfirm(true);}}>Eliminar sesión</Button></div>{confirm&&<ConfirmDelete name={routineName(session.routine_name)} busy={busy} error={deleteError} onCancel={()=>setConfirm(false)} onConfirm={remove}/>}
 </section>;
}
