import type {Unit} from './api';
const LB=0.45359237;
export function toKg(value:number,unit:Unit){return unit==='lb'?Math.round(value*LB*1000)/1000:value;}
export function fromKg(kg:number,unit:Unit){return unit==='lb'?kg/LB:kg;}
export function formatWeight(kg:number,unit:Unit){return `${Number(fromKg(kg,unit).toFixed(1))} ${unit}`;}
