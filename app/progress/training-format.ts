import {useCallback,useEffect,useRef,useState} from 'react';
import type {Unit} from '../account/api';
import {formatNumber,formatWeight,fromKg} from '../account/units';
import {formatDay,formatShort} from './body-format';
import type {ExercisePoint,VolumeWeek} from './types';

export const formatSet=(kg:number,reps:number,unit:Unit)=>`${formatWeight(kg,unit)} × ${reps} ${reps===1?'repetición':'repeticiones'}`;
export const formatCount=formatNumber;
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
const day=(date:string)=>new Date(date+'T12:00:00Z').getTime();
/** The span from the first to the last point: under 7 days «N días» (at least «1 día»), then whole weeks rounded to the nearest («1 semana», «M semanas»). */
export function formatSpan(first:string,last:string):string{
 const days=Math.max(1,Math.round((day(last)-day(first))/86400000));
 if(days<7)return `${days} ${days===1?'día':'días'}`;
 const weeks=Math.round(days/7);
 return `${weeks} ${weeks===1?'semana':'semanas'}`;
}
const sign=(value:number)=>value>0?'+':value<0?'−':'';
/** The change of the top weight from the first to the last point, in the member's unit and over the real span: «+10 kg en 3 semanas»; null with fewer than two points. */
export function progressionChange(points:ExercisePoint[],unit:Unit):string|null{
 if(points.length<2)return null;
 const ordered=[...points].sort((a,b)=>a.date<b.date?-1:1),first=ordered[0],last=ordered[ordered.length-1];
 const delta=fromKg(last.top_weight_kg,unit)-fromKg(first.top_weight_kg,unit);
 return `${sign(Math.round(delta*10)/10)}${formatNumber(Math.abs(delta))} ${unit} en ${formatSpan(first.date,last.date)}`;
}
/** This week's volume against the previous week as an integer percent («+12 %», «−5 %», «0 %»); null when the previous week has no volume. */
export function volumeChange(weeks:VolumeWeek[]):string|null{
 if(weeks.length<2)return null;
 const current=weeks[weeks.length-1].volume_kg,previous=weeks[weeks.length-2].volume_kg;
 if(previous<=0)return null;
 const percent=Math.round((current-previous)/previous*100);
 return `${sign(percent)}${Math.abs(percent)} %`;
}
