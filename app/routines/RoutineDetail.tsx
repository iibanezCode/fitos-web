"use client";
import Link from 'next/link';
import {StartRoutine} from '../sessions/StartRoutine';
import {useEffect,useState} from 'react';
import {routines,resolveNames,routineMessage,RoutineError} from './api';
import type {Routine} from './types';
import './routines.css';
export function RoutineDetail({id}:{id:string}){
 const [routine,setRoutine]=useState<Routine|null>(null),[error,setError]=useState<unknown>(null),[attempt,setAttempt]=useState(0);
 useEffect(()=>{let active=true;setRoutine(null);setError(null);routines.get(id).then(resolveNames).then(r=>{if(active)setRoutine(r);},e=>{if(active)setError(e);});return()=>{active=false;};},[id,attempt]);
 if(error)return <section className="routines" role="alert"><h1>{routineMessage(error)}</h1>{error instanceof RoutineError&&error.status===404?<Link href="/app/entreno?segmento=rutinas">Volver a rutinas</Link>:error instanceof RoutineError&&error.status===401?<Link href="/login">Iniciar sesión</Link>:<button onClick={()=>setAttempt(n=>n+1)}>Volver a cargar</button>}</section>;
 if(!routine)return <p role="status">Cargando rutina…</p>;
 return <section className="routines"><header><h1>{routine.name}</h1><Link className="routine-primary" href={'/app/entreno/rutinas/'+encodeURIComponent(id)+'/editar'}>Editar</Link><StartRoutine id={id} name={routine.name}/></header>{routine.notes&&<p>{routine.notes}</p>}<ol className="routine-list">{routine.exercises.map((item,i)=><li className="routine-card" key={i}><h2>{item.name}</h2><p>{item.target_sets} series · {item.target_reps} repeticiones</p>{item.notes&&<p>{item.notes}</p>}</li>)}</ol></section>;
}
