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
export function formatDuration(seconds:number|null|undefined):string {
 if(typeof seconds!=='number'||!Number.isFinite(seconds))return NO_RECORD;
 const total=Math.round(seconds),h=Math.floor(total/3600),m=Math.floor((total%3600)/60),s=total%60;
 return [h?h+' h':'',m?m+' min':'',s?s+' s':''].filter(Boolean).join(' ')||'0 s';
}
export function formatKm(km:number|null|undefined):string {
 return typeof km==='number'&&Number.isFinite(km)?km.toLocaleString('es-ES',{minimumFractionDigits:2,maximumFractionDigits:2,useGrouping:false})+' km':NO_RECORD;
}
export function formatTarget(item:{target_duration_s?:number|null;target_distance_km?:number|null}):string {
 return [typeof item.target_duration_s==='number'?formatDuration(item.target_duration_s):'',typeof item.target_distance_km==='number'?formatKm(item.target_distance_km):''].filter(Boolean).join(' · ');
}
export const KIND_LABEL:Record<'strength'|'cardio',string>={strength:'Fuerza',cardio:'Cardio'};
export const kindLabel=(kind?:string|null)=>kind==='cardio'?KIND_LABEL.cardio:KIND_LABEL.strength;
