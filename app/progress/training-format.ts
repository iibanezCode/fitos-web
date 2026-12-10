import {useCallback,useEffect,useRef,useState} from 'react';
import type {Unit} from '../account/api';
import {formatWeight} from '../account/units';
import {formatDay,formatShort} from './body-format';
import type {ExercisePoint,VolumeWeek} from './types';

export const formatSet=(kg:number,reps:number,unit:Unit)=>`${formatWeight(kg,unit)} × ${reps} ${reps===1?'repetición':'repeticiones'}`;
export const formatCount=(value:number)=>new Intl.NumberFormat('es-ES',{maximumFractionDigits:1}).format(value);
export const weeksLabel=(n:number)=>`${n} ${n===1?'semana':'semanas'}`;
export const sessionsText=(n:number)=>`${n} ${n===1?'sesión':'sesiones'}`;
/** Heaviest set of a progression; a tie goes to more reps, then to the earlier date. */
export function bestPoint(points:ExercisePoint[]):ExercisePoint|null{
 return points.reduce<ExercisePoint|null>((best,p)=>!best||p.top_weight_kg>best.top_weight_kg||(p.top_weight_kg===best.top_weight_kg&&(p.top_reps>best.top_reps||(p.top_reps===best.top_reps&&p.date<best.date)))?p:best,null);
}
export function progressionSummary(points:ExercisePoint[],unit:Unit):string{
 if(points.length===0)return 'Sin sesiones de este ejercicio en las últimas 12 semanas.';
 const ordered=[...points].sort((a,b)=>a.date<b.date?-1:1),best=bestPoint(ordered)!;
 return `${sessionsText(points.length)} del ${formatDay(ordered[0].date)} al ${formatDay(ordered[ordered.length-1].date)}. Mejor serie: ${formatSet(best.top_weight_kg,best.top_reps,unit)}, el ${formatDay(best.date)}.`;
}
export const weeksWithSessions=(weeks:VolumeWeek[])=>weeks.filter(w=>w.sessions>0);
export function volumeSummary(weeks:VolumeWeek[],unit:Unit):string{
 const active=weeksWithSessions(weeks);
 if(active.length===0)return 'Sin sesiones en las últimas 12 semanas.';
 const top=active.reduce((a,w)=>w.volume_kg>a.volume_kg?w:a);
 return `${active.length} de ${weeks.length} semanas con sesiones. Semana con más volumen: la del ${formatShort(top.week_start)}, con ${formatWeight(top.volume_kg,unit)}.`;
}
export type Remote<T>={data:T|null;error:unknown;loading:boolean;retry:()=>void};
/** Loads once `enabled` and again on `retry` or when `key` changes; a late answer to an older request is dropped. */
export function useRemote<T>(load:()=>Promise<T>,enabled:boolean,key:string):Remote<T>{
 const [state,setState]=useState<{data:T|null;error:unknown;loading:boolean}>({data:null,error:null,loading:true}),[attempt,setAttempt]=useState(0);
 const generation=useRef(0),loader=useRef(load);loader.current=load;
 useEffect(()=>{
  if(!enabled)return;
  const id=++generation.current;setState({data:null,error:null,loading:true});
  loader.current().then(data=>{if(id===generation.current)setState({data,error:null,loading:false});},error=>{if(id===generation.current)setState({data:null,error,loading:false});});
  return()=>{generation.current++;};
 },[enabled,key,attempt]);
 const retry=useCallback(()=>setAttempt(n=>n+1),[]);
 return {...state,loading:state.loading||!enabled,retry};
}
