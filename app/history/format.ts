import {formatWeight} from '../account/units';
import type {Unit} from '../account/api';
import type {SessionDetailData,SessionSummaryItem} from './types';
export const routineName=(name?:string|null)=>name?.trim()||'Sesión de fuerza';
export function formatDuration(seconds:number){const value=Math.max(0,Math.floor(seconds||0));return value>=3600?`${Math.floor(value/3600)} h ${String(Math.floor(value%3600/60)).padStart(2,'0')} min`:`${Math.floor(value/60)}:${String(value%60).padStart(2,'0')}`;}
export const formatVolume=(kg:number,unit:Unit)=>formatWeight(kg||0,unit);
export function formatDate(iso:string,timeZone:string){return new Intl.DateTimeFormat('es-ES',{day:'numeric',month:'short',year:'numeric',timeZone}).format(new Date(iso));}
export const setCount=(item:SessionSummaryItem|SessionDetailData)=>item.sets??('exercises' in item?item.exercises.reduce((n,e)=>n+e.sets.length,0):0);
export const totalVolume=(item:SessionSummaryItem|SessionDetailData)=>item.volume_kg??('exercises' in item?item.exercises.reduce((n,e)=>n+(e.volume_kg??e.sets.reduce((sum,s)=>sum+(s.weight_kg||0)*(s.reps||0),0)),0):0);
