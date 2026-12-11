import {MUSCLE_GROUPS,EQUIPMENT} from '../routines/ExerciseSheet';
export const NO_RECORD='Sin registro';
export function formatDate(value:string|null|undefined):string {
 if(!value)return NO_RECORD;
 const plain=/^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
 if(plain)return plain[3]+'/'+plain[2]+'/'+plain[1];
 const date=new Date(value);
 return Number.isNaN(date.getTime())?NO_RECORD:date.toLocaleDateString('es-ES');
}
export function formatSet(weight:number,reps:number):string {return weight.toLocaleString('es-ES',{maximumFractionDigits:2})+' kg × '+reps;}
export function groupLabel(value?:string|null){return MUSCLE_GROUPS.find(([v])=>v===value)?.[1];}
export function equipmentLabel(value?:string|null){return EQUIPMENT.find(([v])=>v===value)?.[1];}
export function traits(exercise:{muscle_group?:string|null;equipment?:string|null}):string {return [groupLabel(exercise.muscle_group),equipmentLabel(exercise.equipment)].filter(Boolean).join(' · ');}
export const LIBRARY_PATH='/app/entreno/ejercicios';
