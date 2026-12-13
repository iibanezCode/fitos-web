"use client";
import { Dumbbell } from 'lucide-react';
import {exerciseCount} from '../shared/plural';
import {StartRoutine} from '../sessions/StartRoutine';
import {useEffect,useState} from 'react';
import {Badge,Button,ButtonLink,Callout,Card, Skeleton, EmptyState} from '../ui';
import {routines,routineMessage,RoutineError} from './api';
import type {RoutineSummary} from './types';
import {kindLabel} from '../exercises/format';
import './routines.css';
export function RoutineList(){
 const [items,setItems]=useState<RoutineSummary[]|null>(null),[error,setError]=useState<unknown>(null),[attempt,setAttempt]=useState(0);
 useEffect(()=>{let active=true;setItems(null);setError(null);routines.list().then(data=>{if(active)setItems(data);},e=>{if(active)setError(e);});return()=>{active=false;};},[attempt]);
 return <section className="routines" aria-labelledby="routine-list-title"><header><h2 id="routine-list-title">Tus rutinas</h2><div className="routine-actions"><ButtonLink href="/app/entreno/ejercicios">Biblioteca de ejercicios</ButtonLink>{!!items?.length&&<ButtonLink variant="primary" href="/app/entreno/rutinas/nueva">Crear rutina</ButtonLink>}</div></header>
 {error?<Callout tone="error" alert level={3} title="No se han podido cargar tus rutinas" actions={error instanceof RoutineError&&error.status===401?<ButtonLink href="/login">Iniciar sesión</ButtonLink>:<Button onClick={()=>setAttempt(n=>n+1)}>Volver a cargar</Button>}>{routineMessage(error)}</Callout>
  :items===null?<Skeleton variant="list" label="Cargando tus rutinas guardadas…"/>
  :items.length===0?<Card><EmptyState icon={Dumbbell} title="Crea tu primera rutina" level={3} action={<ButtonLink variant="primary" href="/app/entreno/rutinas/nueva">Crear rutina</ButtonLink>}>Reúne tus ejercicios en una rutina para poder empezar una sesión cuando quieras.</EmptyState></Card>
  :<Card as="ul" aria-labelledby="routine-list-title">{items.map(item=><li className="routine-row" key={item.id}><h3>{item.name}</h3><span className="routine-badge"><Badge>{kindLabel(item.kind)}</Badge></span><p>{exerciseCount(item.exercise_count)} · {item.last_performed_at?'Última sesión '+new Date(item.last_performed_at).toLocaleDateString('es-ES'):'Sin realizar'}</p><div className="routine-actions"><ButtonLink href={'/app/entreno/rutinas/'+encodeURIComponent(item.id)} aria-label={'Ver rutina '+item.name}>Ver rutina</ButtonLink><StartRoutine id={item.id} name={item.name} variant="secondary"/></div></li>)}</Card>}
 {!error&&items!==null&&<div className="routine-actions"><ButtonLink variant="tertiary" href="/app/entreno/rutinas/archivadas">Rutinas archivadas</ButtonLink></div>}
 </section>;
}
