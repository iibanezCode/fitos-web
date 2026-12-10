import type {Unit} from '../account/api';
const LB=0.45359237;
const one=new Intl.NumberFormat('es-ES',{minimumFractionDigits:1,maximumFractionDigits:1});
const round1=(value:number)=>Math.round(value*10)/10;
export const fromKg=(kg:number,unit:Unit)=>unit==='lb'?kg/LB:kg;
export const toKgRounded=(value:number,unit:Unit)=>round1(unit==='lb'?value*LB:value);
export const formatWeight=(kg:number,unit:Unit)=>`${one.format(round1(fromKg(kg,unit)))} ${unit}`;
export const formatWaist=(cm:number)=>`${one.format(cm)} cm`;
export const formatChange=(kg:number,unit:Unit)=>{const value=round1(fromKg(kg,unit));return `${value>0?'+':value<0?'−':''}${one.format(Math.abs(value))} ${unit}`;};
export const inputWeight=(kg:number,unit:Unit)=>one.format(round1(fromKg(kg,unit)));
export const inputWaist=(cm:number)=>one.format(cm);
/** Parses a decimal typed with comma or dot; returns null when it is not a plain number. */
export function parseDecimal(text:string):number|null{const clean=text.trim().replace(',','.');return /^\d+(\.\d+)?$/.test(clean)?Number(clean):null;}
export const decimals=(text:string)=>(text.trim().replace(',','.').split('.')[1]||'').length;
const day=new Intl.DateTimeFormat('es-ES',{day:'numeric',month:'short',timeZone:'UTC'});
const dayYear=new Intl.DateTimeFormat('es-ES',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});
export const formatDay=(value:string)=>dayYear.format(new Date(value+'T12:00:00Z'));
export const formatShort=(value:string)=>day.format(new Date(value+'T12:00:00Z'));
