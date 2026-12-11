'use client';
import Link from 'next/link';
import {useEffect,useState} from 'react';
import {useRouter} from 'next/navigation';
import {useProfile,useUnits} from '../account/ProfileProvider';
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
 if(error)return <section className="history" role="alert"><h1>{historyMessage(error)}</h1>{error instanceof HistoryError&&error.status===404?<Link href="/app/entreno?segmento=sesiones">Volver a sesiones</Link>:error instanceof HistoryError&&error.status===401?<Link href="/login">Iniciar sesión</Link>:<button onClick={()=>setAttempt(n=>n+1)}>Volver a cargar</button>}</section>;
 if(!session)return <p role="status">Cargando sesión…</p>;
 const cardio=isCardio(session),name=sessionName(session);
 if(cardio)return <section className="history"><Link href="/app/entreno?segmento=sesiones">Volver a sesiones</Link><header><h1>{name}</h1><p>{formatDateTime(session.started_at,timeZone)}</p></header>
 <dl className="history-stats"><div><dt>Duración</dt><dd>{formatCardioDuration(session.duration_s)}</dd></div><div><dt>Distancia</dt><dd>{hasDistance(session.distance_km)?formatKm(session.distance_km):'Sin distancia'}</dd></div><div><dt>Ritmo medio</dt><dd>{formatPace(session.pace_s_per_km)??NO_RECORD}</dd></div></dl>
 <ol className="history-list">{(session.entries??[]).map((entry,index)=><li className="history-card" key={entry.exercise_id+'-'+index}><h2>{index+1}. {entry.name||'Actividad desconocida'}</h2><p>{entryFigures(entry).join(' · ')}</p>{entry.notes&&<p>{entry.notes}</p>}</li>)}</ol>
 <button onClick={()=>{setDeleteError(null);setConfirm(true);}}>Eliminar sesión</button>{confirm&&<ConfirmDelete name={name} cardio busy={busy} error={deleteError} onCancel={()=>setConfirm(false)} onConfirm={remove}/>}
 </section>;
 return <section className="history"><Link href="/app/entreno?segmento=sesiones">Volver a sesiones</Link><header><h1>{routineName(session.routine_name)}</h1><p>{formatDate(session.started_at,timeZone)} · {formatDuration(session.duration_s)}</p><p>{setCount(session)} series · {formatVolume(totalVolume(session),unit)}</p></header>
 <ol className="history-list">{session.exercises.map((exercise,index)=><li className="history-card" key={exercise.exercise_id+'-'+index}><h2>{exercise.name||'Ejercicio desconocido'}</h2><p>Volumen: {formatVolume(exercise.volume_kg??exercise.sets.reduce((sum,set)=>sum+(set.weight_kg||0)*(set.reps||0),0),unit)}</p>{exercise.notes&&<p>{exercise.notes}</p>}<ol>{exercise.sets.map((set,i)=><li key={i}>Serie {i+1}: {set.weight_kg==null?'Sin peso':formatVolume(set.weight_kg,unit)} · {set.reps??0} repeticiones</li>)}</ol></li>)}</ol>
 <button onClick={()=>{setDeleteError(null);setConfirm(true);}}>Eliminar sesión</button>{confirm&&<ConfirmDelete name={routineName(session.routine_name)} busy={busy} error={deleteError} onCancel={()=>setConfirm(false)} onConfirm={remove}/>}
 </section>;
}
