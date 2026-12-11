"use client";
import Link from 'next/link';
import {useEffect,useState} from 'react';
import {routines,routineMessage,RoutineError} from './api';
import type {RoutineSummary} from './types';
import {kindLabel} from '../exercises/format';
import './routines.css';
export function ArchivedRoutines(){
 const [items,setItems]=useState<RoutineSummary[]|null>(null),[error,setError]=useState<unknown>(null),[attempt,setAttempt]=useState(0);
 useEffect(()=>{let active=true;setItems(null);setError(null);routines.list(true).then(data=>{if(active)setItems(data);},e=>{if(active)setError(e);});return()=>{active=false;};},[attempt]);
 return <section className="routines" aria-labelledby="archived-title"><Link className="routine-back" href="/app/entreno?segmento=rutinas">← Rutinas</Link><header><h1 id="archived-title">Rutinas archivadas</h1></header><p>Solo lectura. Restaura una rutina para volver a editarla o empezarla.</p>
 {error?<div role="alert"><h2>No se han podido cargar tus rutinas</h2><p>{routineMessage(error)}</p>{error instanceof RoutineError&&error.status===401?<Link href="/login">Iniciar sesión</Link>:<button onClick={()=>setAttempt(n=>n+1)}>Volver a cargar</button>}</div>:items===null?<p role="status">Cargando tus rutinas archivadas…</p>:items.length===0?<div className="routine-card"><h2>No tienes rutinas archivadas</h2><p>Cuando archives una rutina aparecerá aquí, en solo lectura. Podrás restaurarla, duplicarla o eliminarla.</p></div>:<ul className="routine-list">{items.map(item=><li className="routine-card" key={item.id}><h2>{item.name}</h2><span className="routine-badge">Archivada</span><span className="routine-badge">{kindLabel(item.kind)}</span><p>{item.exercise_count} ejercicios · {item.last_performed_at?'Última sesión '+new Date(item.last_performed_at).toLocaleDateString('es-ES'):'Sin realizar'}</p><Link href={'/app/entreno/rutinas/'+encodeURIComponent(item.id)} aria-label={'Ver rutina '+item.name}>Ver rutina</Link></li>)}</ul>}
 </section>;
}
