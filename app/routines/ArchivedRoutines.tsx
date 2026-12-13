"use client";
import { Dumbbell } from 'lucide-react';
import {exerciseCount} from '../shared/plural';
import {useEffect,useState} from 'react';
import {Badge,Button,ButtonLink,Callout,Card, PageHeader, Skeleton, EmptyState} from '../ui';
import {routines,routineMessage,RoutineError} from './api';
import type {RoutineSummary} from './types';
import {kindLabel} from '../exercises/format';
import './routines.css';
export function ArchivedRoutines(){
 const [items,setItems]=useState<RoutineSummary[]|null>(null),[error,setError]=useState<unknown>(null),[attempt,setAttempt]=useState(0);
 useEffect(()=>{let active=true;setItems(null);setError(null);routines.list(true).then(data=>{if(active)setItems(data);},e=>{if(active)setError(e);});return()=>{active=false;};},[attempt]);
 return <section className="routines" aria-labelledby="archived-title"><header><PageHeader title="Rutinas archivadas" id="archived-title" /></header><p>Solo lectura. Restaura una rutina para volver a editarla o empezarla.</p>
 {error?<Callout tone="error" alert level={2} title="No se han podido cargar tus rutinas" actions={error instanceof RoutineError&&error.status===401?<ButtonLink href="/login">Iniciar sesión</ButtonLink>:<Button onClick={()=>setAttempt(n=>n+1)}>Volver a cargar</Button>}>{routineMessage(error)}</Callout>
  :items===null?<Skeleton variant="list" label="Cargando tus rutinas archivadas…"/>
  :items.length===0?<Card><EmptyState icon={Dumbbell} title="No tienes rutinas archivadas" level={2}>Cuando archives una rutina aparecerá aquí, en solo lectura. Podrás restaurarla, duplicarla o eliminarla.</EmptyState></Card>
  :<Card as="ul" aria-labelledby="archived-title">{items.map(item=><li className="routine-row" key={item.id}><h2>{item.name}</h2><span className="routine-badge"><Badge>Archivada</Badge></span><span className="routine-badge"><Badge>{kindLabel(item.kind)}</Badge></span><p>{exerciseCount(item.exercise_count)} · {item.last_performed_at?'Última sesión '+new Date(item.last_performed_at).toLocaleDateString('es-ES'):'Sin realizar'}</p><div className="routine-actions"><ButtonLink href={'/app/entreno/rutinas/'+encodeURIComponent(item.id)} aria-label={'Ver rutina '+item.name}>Ver rutina</ButtonLink></div></li>)}</Card>}
 </section>;
}
