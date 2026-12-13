'use client';
import {useState} from 'react';
import {Button,Callout,Field,Sheet} from '../ui';
import type {Unit} from '../account/api';
import {BodyError,bodyApi,bodyMessage} from './body-api';
import {decimals,inputWaist,inputWeight,parseDecimal,toKgRounded} from './body-format';
import type {Measurement,MeasurementInput} from './body-types';
type Errors={date?:string;weight?:string;waist?:string;note?:string;form?:string};
const CODE:Record<string,string>={required:'Obligatorio',range:'Fuera del rango permitido',decimals:'Usa como máximo un decimal',too_long:'Demasiado largo',future_date:'La fecha no puede ser futura'};
export function validate(f:{date:string;weight:string;waist:string;note:string},unit:Unit,today:string):{errors:Errors;input?:MeasurementInput}{
 const errors:Errors={};
 if(!/^\d{4}-\d{2}-\d{2}$/.test(f.date))errors.date='Elige una fecha';else if(f.date>today)errors.date=CODE.future_date;
 const w=parseDecimal(f.weight);let kg=0;
 if(f.weight.trim()==='')errors.weight=CODE.required;else if(w===null)errors.weight='Escribe un número';else if(decimals(f.weight)>1)errors.weight=CODE.decimals;else{kg=toKgRounded(w,unit);if(kg<20||kg>500)errors.weight=unit==='lb'?'Entre 44,1 y 1.102,3 lb':'Entre 20,0 y 500,0 kg';}
 let cm:number|null=null;
 if(f.waist.trim()!==''){const c=parseDecimal(f.waist);if(c===null)errors.waist='Escribe un número';else if(decimals(f.waist)>1)errors.waist=CODE.decimals;else if(c<30||c>300)errors.waist='Entre 30,0 y 300,0 cm';else cm=c;}
 if(f.note.length>200)errors.note=CODE.too_long;
 if(Object.keys(errors).length)return {errors};
 return {errors,input:{date:f.date,weight_kg:kg,waist_cm:cm,note:f.note.trim()===''?null:f.note.trim()}};
}
export function MeasurementSheet({unit,today,initial,onClose,onSaved,onMissing}:{unit:Unit;today:string;initial?:Measurement;onClose:()=>void;onSaved:()=>void;onMissing:()=>void}){
 const [f,setF]=useState({date:initial?.date??today,weight:initial?inputWeight(initial.weight_kg,unit):'',waist:initial&&initial.waist_cm!==null?inputWaist(initial.waist_cm):'',note:initial?.note??''});
 const [errors,setErrors]=useState<Errors>({}),[busy,setBusy]=useState(false);
 const set=(key:keyof typeof f)=>(e:{target:{value:string}})=>setF(v=>({...v,[key]:e.target.value}));
 async function submit(event:{preventDefault:()=>void}){
  event.preventDefault();if(busy)return;
  const result=validate(f,unit,today);setErrors(result.errors);if(!result.input)return;
  setBusy(true);
  try{if(initial)await bodyApi.update(initial.id,result.input);else await bodyApi.create(result.input);onSaved();}
  catch(error){
   if(error instanceof BodyError&&error.status===404&&initial){onMissing();return;}
   const next:Errors={};
   if(error instanceof BodyError&&error.code==='measurement_exists')next.date='Ya hay un registro en esa fecha';
   else if(error instanceof BodyError&&error.code==='invalid_measurement'&&error.fields.length){for(const issue of error.fields){const key=issue.field==='weight_kg'?'weight':issue.field==='waist_cm'?'waist':issue.field==='date'||issue.field==='note'?issue.field:'form';next[key]=CODE[issue.code]||'Valor no válido';}}
   else next.form=bodyMessage(error);
   setErrors(next);
  }finally{setBusy(false);}
 }
 return <Sheet title={initial?'Editar registro':'Añadir peso'} busy={busy} onClose={onClose} onSubmit={submit}
  actions={<><Button disabled={busy} onClick={onClose}>Cancelar</Button><Button type="submit" variant="primary" disabled={busy}>{busy?'Guardando…':'Guardar'}</Button></>}>
  <Field label={`Peso (${unit})`} data-autofocus inputMode="decimal" autoComplete="off" value={f.weight} error={errors.weight} onChange={set('weight')}/>
  <Field label="Cintura (cm), opcional" inputMode="decimal" autoComplete="off" value={f.waist} error={errors.waist} onChange={set('waist')}/>
  <Field label="Fecha" type="date" max={today} value={f.date} error={errors.date} onChange={set('date')}/>
  <Field label="Nota, opcional" maxLength={200} value={f.note} error={errors.note} onChange={set('note')}/>
  {errors.form&&<Callout tone="error" alert title={errors.form}/>}
 </Sheet>;
}
