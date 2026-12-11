import {formatWeight} from '../account/units';
import type {Unit} from '../account/api';
import {formatKm,formatDuration as formatCardioDuration,NO_RECORD} from '../exercises/format';
import {formatPace} from '../sessions/cardio-form';
import type {CardioEntryDetail,SessionDetailData,SessionSummaryItem} from './types';
export const routineName=(name?:string|null)=>name?.trim()||'Sesión de fuerza';
export function formatDuration(seconds:number){const value=Math.max(0,Math.floor(seconds||0));return value>=3600?`${Math.floor(value/3600)} h ${String(Math.floor(value%3600/60)).padStart(2,'0')} min`:`${Math.floor(value/60)}:${String(value%60).padStart(2,'0')}`;}
export const formatVolume=(kg:number,unit:Unit)=>formatWeight(kg||0,unit);
export function formatDate(iso:string,timeZone:string){return new Intl.DateTimeFormat('es-ES',{day:'numeric',month:'short',year:'numeric',timeZone}).format(new Date(iso));}
export const setCount=(item:SessionSummaryItem|SessionDetailData)=>item.sets??('exercises' in item?item.exercises.reduce((n,e)=>n+e.sets.length,0):0);
export const totalVolume=(item:SessionSummaryItem|SessionDetailData)=>item.volume_kg??('exercises' in item?item.exercises.reduce((n,e)=>n+(e.volume_kg??e.sets.reduce((sum,s)=>sum+(s.weight_kg||0)*(s.reps||0),0)),0):0);
export const isCardio=(item:{kind?:string})=>item.kind==='cardio';
export const sessionName=(item:{kind?:string;routine_name?:string|null})=>item.routine_name?.trim()||(isCardio(item)?'Sesión de cardio':'Sesión de fuerza');
export const hasDistance=(km?:number|null)=>typeof km==='number'&&km>0;
/** Duration, then distance and pace only when there is distance; a missing figure is left out, never zero. */
export function cardioFigures(item:{duration_s:number;distance_km?:number|null;pace_s_per_km?:number|null}):string[]{
 const figures=[formatCardioDuration(item.duration_s)];
 if(hasDistance(item.distance_km)){figures.push(formatKm(item.distance_km));const pace=formatPace(item.pace_s_per_km);if(pace)figures.push(pace);}
 return figures;
}
export function entryFigures(entry:CardioEntryDetail):string[]{
 return [formatCardioDuration(entry.duration_s),hasDistance(entry.distance_km)?formatKm(entry.distance_km):NO_RECORD,formatPace(entry.pace_s_per_km)??NO_RECORD,typeof entry.avg_hr==='number'?`${entry.avg_hr} ppm`:NO_RECORD];
}
export function formatDateTime(iso:string,timeZone:string){return new Intl.DateTimeFormat('es-ES',{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit',timeZone}).format(new Date(iso)).replace(',',' ·');}
