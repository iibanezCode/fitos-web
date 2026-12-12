'use client';
import type {Unit} from './api';
import {DecimalNumberInput} from '../shared/DecimalInput';
import {fromKg,toKg} from './units';
export function WeightField({value,unit,onChange}:{value:number;unit:Unit;onChange:(kg:number)=>void}) {
 return <label>Peso ({unit})<DecimalNumberInput value={Number(fromKg(value,unit).toFixed(1))} onValue={next=>{if(next!==null)onChange(toKg(next,unit));}}/></label>;
}
