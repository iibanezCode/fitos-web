import type {Unit} from './api';
const LB=0.45359237;
export function toKg(value:number,unit:Unit){return unit==='lb'?Math.round(value*LB*1000)/1000:value;}
export function fromKg(kg:number,unit:Unit){return unit==='lb'?kg/LB:kg;}
const spanish=new Intl.NumberFormat('es-ES',{maximumFractionDigits:1});
/** Spanish presentation of a number: decimal comma, at most one decimal, thousands dot from five digits. */
export const formatNumber=(value:number)=>spanish.format(value);
export function formatWeight(kg:number,unit:Unit){return `${formatNumber(fromKg(kg,unit))} ${unit}`;}
