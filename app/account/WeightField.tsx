'use client';
import type {Unit} from './api';
import {fromKg,toKg} from './units';
export function WeightField({value,unit,onChange}:{value:number;unit:Unit;onChange:(kg:number)=>void}) {
 return <label>Peso ({unit})<input type="number" min="0" step="any" value={Number(fromKg(value,unit).toFixed(1))} onChange={e=>{if(e.target.value!=='')onChange(toKg(Number(e.target.value),unit));}}/></label>;
}
