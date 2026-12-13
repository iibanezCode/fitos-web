'use client';
import { ChartNoAxesColumn } from 'lucide-react';
import {useState} from 'react';
import {useProfile,useUnits} from '../account/ProfileProvider';
import {formatNumber,formatWeight,fromKg} from '../account/units';
import {Card,DataTable,LineChart,Select,Stat, Skeleton, EmptyState} from '../ui';
import {formatDay,formatShort} from './body-format';
import {progress,ProgressError,progressMessage} from './api';
import {LoadError} from './LoadError';
import {progressionChange,progressionSummary,formatCount,useRemote} from './training-format';
import './training.css';

function Failure({error,retry}:{error:unknown;retry:()=>void}){
 return <LoadError title={progressMessage(error)} expired={error instanceof ProgressError&&error.status===401} retryLabel="Reintentar" onRetry={retry}/>;
}
/** One exercise's top set per session over 12 weeks: the last one first, then the line, its summary and «Ver datos». */
export function ExerciseProgression(){
 const profile=useProfile(),unit=useUnits()||'kg',ready=profile.status==='ready'||profile.status==='error';
 const [choice,setChoice]=useState<string|null>(null);
 const list=useRemote(()=>progress.exercises(),ready,'exercises');
 const selected=choice&&list.data?.some(item=>item.exercise_id===choice)?choice:list.data?.[0]?.exercise_id??null;
 const detail=useRemote(()=>progress.exercise(selected!),selected!==null,selected||'');
 const points=detail.data?[...detail.data.points].sort((a,b)=>a.date<b.date?-1:1):[];
 const last=points[points.length-1];
 let content;
 if(list.loading)content=<Skeleton variant="list" label="Cargando ejercicios…"/>;
 else if(list.error||!list.data)content=<Failure error={list.error} retry={list.retry}/>;
 else if(list.data.length===0)content=<EmptyState icon={ChartNoAxesColumn} title="Aún no hay ejercicios con series completadas en las últimas 12 semanas." />;
 else content=<>
  <Select label="Ejercicio" value={selected||''} onChange={event=>setChoice(event.target.value)}>{list.data.map(item=><option key={item.exercise_id} value={item.exercise_id}>{item.name}</option>)}</Select>
  {detail.loading?<Skeleton variant="list" label="Cargando progresión…"/>:detail.error||!detail.data?<Failure error={detail.error} retry={detail.retry}/>:<>
   {last&&<Stat label={formatDay(last.date)} value={formatNumber(fromKg(last.top_weight_kg,unit))} unit={`${unit} × ${last.top_reps}`} change={progressionChange(points,unit)??undefined}/>}
   {points.length>=2?<LineChart points={points.map(p=>({date:p.date,value:fromKg(p.top_weight_kg,unit)}))} label={`Gráfica del peso máximo por sesión de ${detail.data.name} en ${unit}`} describedBy="training-progression-summary" format={v=>formatCount(v)} unit={unit} connect height={160}/>
    :<p className="training-explain">Aún no hay datos suficientes para dibujar la gráfica. Se necesitan al menos 2 sesiones de este ejercicio en las últimas 12 semanas; la tabla muestra lo registrado.</p>}
   <p id="training-progression-summary" className="training-muted">{progressionSummary(points,unit)}</p>
   <DataTable caption={`Datos de la progresión de ${detail.data.name}`} head={['Fecha','Peso máximo','Repeticiones','Volumen']} rows={[...points].reverse().map(p=>[formatShort(p.date),formatWeight(p.top_weight_kg,unit),String(p.top_reps),formatWeight(p.volume_kg,unit)])}/>
  </>}
 </>;
 return <Card as="section" aria-labelledby="training-progression-title"><h3 id="training-progression-title" className="training-eyebrow">Progresión por ejercicio</h3>{content}</Card>;
}
