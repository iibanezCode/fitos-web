"use client";
import {exerciseCount} from '../shared/plural';
import Link from 'next/link';
import {StartRoutine} from '../sessions/StartRoutine';
import {useEffect,useState} from 'react';
import {routines,routineMessage,RoutineError} from './api';
import type {RoutineSummary} from './types';
import {kindLabel} from '../exercises/format';
import './routines.css';
export function RoutineList(){
 const [items,setItems]=useState<RoutineSummary[]|null>(null),[error,setError]=useState<unknown>(null),[attempt,setAttempt]=useState(0);
 useEffect(()=>{let active=true;setItems(null);setError(null);routines.list().then(data=>{if(active)setItems(data);},e=>{if(active)setError(e);});return()=>{active=false;};},[attempt]);
 return <section className="routines" aria-labelledby="routine-list-title"><header><h2 id="routine-list-title">Tus rutinas</h2><Link className="routine-library-link" href="/app/entreno/ejercicios">Biblioteca de ejercicios</Link>{!!items?.length&&<Link className="routine-primary" href="/app/entreno/rutinas/nueva">Crear rutina</Link>}</header>
 {error?<div role="alert"><h3>No se han podido cargar tus rutinas</h3><p>{routineMessage(error)}</p>{error instanceof RoutineError&&error.status===401?<Link href="/login">Iniciar sesión</Link>:<button onClick={()=>setAttempt(n=>n+1)}>Volver a cargar</button>}</div>:items===null?<p role="status">Cargando tus rutinas guardadas…</p>:items.length===0?<div className="routine-card"><h3>Crea tu primera rutina</h3><p>Reúne tus ejercicios en una rutina para poder empezar una sesión cuando quieras.</p><Link className="routine-primary" href="/app/entreno/rutinas/nueva">Crear rutina</Link></div>:<ul className="routine-list">{items.map(item=><li className="routine-card" key={item.id}><h3>{item.name}</h3><span className="routine-badge">{kindLabel(item.kind)}</span><p>{exerciseCount(item.exercise_count)} · {item.last_performed_at?'Última sesión '+new Date(item.last_performed_at).toLocaleDateString('es-ES'):'Sin realizar'}</p><Link href={'/app/entreno/rutinas/'+encodeURIComponent(item.id)} aria-label={'Ver rutina '+item.name}>Ver rutina</Link><StartRoutine id={item.id} name={item.name}/></li>)}</ul>}
 {!error&&items!==null&&<Link className="routine-archived-link" href="/app/entreno/rutinas/archivadas">Rutinas archivadas</Link>}
 </section>;
}
