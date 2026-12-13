import type {Unit} from '../account/api';
import {decimalPlaces} from '../shared/decimal';
const LB=0.45359237;
const one=new Intl.NumberFormat('es-ES',{minimumFractionDigits:1,maximumFractionDigits:1});
const round1=(value:number)=>Math.round(value*10)/10;
export const fromKg=(kg:number,unit:Unit)=>unit==='lb'?kg/LB:kg;
export const toKgRounded=(value:number,unit:Unit)=>round1(unit==='lb'?value*LB:value);
export {formatWeight} from '../account/units';
export const formatWaist=(cm:number)=>`${one.format(cm)} cm`;
export const formatChange=(kg:number,unit:Unit)=>{const value=round1(fromKg(kg,unit));return `${value>0?'+':value<0?'−':''}${one.format(Math.abs(value))} ${unit}`;};
/** A weight of the goal in the member's unit with one fixed decimal: «77,0 kg», «169,8 lb». */
export const formatGoalWeight=(kg:number,unit:Unit)=>`${one.format(round1(fromKg(kg,unit)))} ${unit}`;
export const inputWeight=(kg:number,unit:Unit)=>one.format(round1(fromKg(kg,unit)));
export const inputWaist=(cm:number)=>one.format(cm);
import {parseDecimal} from '../shared/decimal';
export {parseDecimal};
export const decimals=decimalPlaces;
const day=new Intl.DateTimeFormat('es-ES',{day:'numeric',month:'short',timeZone:'UTC'});
const dayYear=new Intl.DateTimeFormat('es-ES',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});
export const formatDay=(value:string)=>dayYear.format(new Date(value+'T12:00:00Z'));
export const formatShort=(value:string)=>day.format(new Date(value+'T12:00:00Z'));
/** The waist change over the window: «−1,8 cm», «+0,4 cm». */
export const formatWaistChange=(cm:number)=>{const value=round1(cm);return `${value>0?'+':value<0?'−':''}${one.format(Math.abs(value))} cm`;};
/** A typed weight in the member's unit as kg with one decimal, or the message of the measurement form (Obligatorio, a number, one decimal, 20,0–500,0 kg). */
export function parseWeightInput(text:string,unit:Unit):{kg:number;error?:undefined}|{kg?:undefined;error:string}{
 if(text.trim()==='')return {error:'Obligatorio'};
 const value=parseDecimal(text);
 if(value===null)return {error:'Escribe un número'};
 if(decimalPlaces(text)>1)return {error:'Usa como máximo un decimal'};
 const kg=toKgRounded(value,unit);
 if(kg<20||kg>500)return {error:unit==='lb'?'Entre 44,1 y 1.102,3 lb':'Entre 20,0 y 500,0 kg'};
 return {kg};
}
