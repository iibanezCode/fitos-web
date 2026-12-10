'use client';
import Link from 'next/link';
import {useState} from 'react';
import {useProfile,useUnits} from '../account/ProfileProvider';
import {formatWeight,fromKg} from '../account/units';
import {formatShort} from './body-format';
import {progress,ProgressError,progressMessage} from './api';
import {DataTable} from './DataTable';
import {LineChart} from './LineChart';
import {progressionSummary,formatCount,useRemote} from './training-format';
import './body.css';
import './training.css';

function Failure({error,retry}:{error:unknown;retry:()=>void}){
 const unauthorized=error instanceof ProgressError&&error.status===401;
 return <div role="alert"><p>{progressMessage(error)}</p>{unauthorized?<Link href="/login">Iniciar sesión</Link>:<button onClick={retry}>Reintentar</button>}</div>;
}
export function ExerciseProgression(){
 const profile=useProfile(),unit=useUnits()||'kg',ready=profile.status==='ready'||profile.status==='error';
 const [choice,setChoice]=useState<string|null>(null);
 const list=useRemote(()=>progress.exercises(),ready,'exercises');
 const selected=choice&&list.data?.some(item=>item.exercise_id===choice)?choice:list.data?.[0]?.exercise_id??null;
 const detail=useRemote(()=>progress.exercise(selected!),selected!==null,selected||'');
 const points=detail.data?[...detail.data.points].sort((a,b)=>a.date<b.date?-1:1):[];
 let content;
 if(list.loading)content=<p role="status">Cargando ejercicios…</p>;
 else if(list.error||!list.data)content=<Failure error={list.error} retry={list.retry}/>;
 else if(list.data.length===0)content=<p>Aún no hay ejercicios con series completadas en las últimas 12 semanas.</p>;
 else content=<>
  <label className="training-select">Ejercicio<select value={selected||''} onChange={event=>setChoice(event.target.value)}>{list.data.map(item=><option key={item.exercise_id} value={item.exercise_id}>{item.name}</option>)}</select></label>
  {detail.loading?<p role="status">Cargando progresión…</p>:detail.error||!detail.data?<Failure error={detail.error} retry={detail.retry}/>:<>
   <p id="training-progression-summary">{progressionSummary(points,unit)}</p>
   {points.length>=2?<LineChart points={points.map(p=>({date:p.date,value:fromKg(p.top_weight_kg,unit)}))} label={`Gráfica del peso máximo por sesión de ${detail.data.name} en ${unit}`} describedBy="training-progression-summary" format={v=>formatCount(v)} connect/>
    :<p className="training-explain">Aún no hay datos suficientes para dibujar la gráfica. Se necesitan al menos 2 sesiones de este ejercicio en las últimas 12 semanas; la tabla muestra lo registrado.</p>}
   <DataTable caption={`Datos de la progresión de ${detail.data.name}`} head={['Fecha','Peso máximo','Repeticiones','Volumen']} rows={[...points].reverse().map(p=>[formatShort(p.date),formatWeight(p.top_weight_kg,unit),String(p.top_reps),formatWeight(p.volume_kg,unit)])}/>
  </>}
 </>;
 return <section className="training-card" aria-labelledby="training-progression-title"><h3 id="training-progression-title">Progresión por ejercicio</h3>{content}</section>;
}
