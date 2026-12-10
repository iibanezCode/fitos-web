'use client';
import {useEffect,useId,useRef,useState} from 'react';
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
 const dialog=useRef<HTMLDialogElement>(null),weight=useRef<HTMLInputElement>(null),title=useId(),ids={date:useId(),weight:useId(),waist:useId(),note:useId()};
 useEffect(()=>{const previous=document.activeElement as HTMLElement|null,modal=dialog.current;if(modal?.showModal)modal.showModal();else modal?.setAttribute('open','');weight.current?.focus();return()=>{modal?.close?.();previous?.focus();};},[]);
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
 const field=(key:'date'|'weight'|'waist'|'note')=>({id:ids[key],'aria-invalid':errors[key]?true:undefined,'aria-describedby':errors[key]?ids[key]+'-err':undefined});
 const err=(key:'date'|'weight'|'waist'|'note')=>errors[key]&&<span id={ids[key]+'-err'} role="alert" className="body-field-error">{errors[key]}</span>;
 return <dialog ref={dialog} className="body-dialog body-sheet" aria-modal="true" aria-labelledby={title} onCancel={e=>{e.preventDefault();if(!busy)onClose();}} onKeyDown={e=>{if(e.key==='Escape'){e.preventDefault();if(!busy)onClose();}if(e.key==='Tab'){const nodes=dialog.current?.querySelectorAll<HTMLElement>('button:not(:disabled),input:not(:disabled)');if(!nodes?.length)return;const a=nodes[0],z=nodes[nodes.length-1];if(e.shiftKey&&document.activeElement===a){e.preventDefault();z.focus();}else if(!e.shiftKey&&document.activeElement===z){e.preventDefault();a.focus();}}}}>
  <form onSubmit={submit} noValidate><h2 id={title}>{initial?'Editar registro':'Añadir peso'}</h2>
   <label htmlFor={ids.weight}>Peso ({unit})</label><input {...field('weight')} ref={weight} type="text" inputMode="decimal" autoComplete="off" value={f.weight} onChange={set('weight')}/>{err('weight')}
   <label htmlFor={ids.waist}>Cintura (cm), opcional</label><input {...field('waist')} type="text" inputMode="decimal" autoComplete="off" value={f.waist} onChange={set('waist')}/>{err('waist')}
   <label htmlFor={ids.date}>Fecha</label><input {...field('date')} type="date" max={today} value={f.date} onChange={set('date')}/>{err('date')}
   <label htmlFor={ids.note}>Nota, opcional</label><input {...field('note')} type="text" maxLength={200} value={f.note} onChange={set('note')}/>{err('note')}
   {errors.form&&<p role="alert" className="body-field-error">{errors.form}</p>}
   <div className="body-dialog-actions"><button type="button" disabled={busy} onClick={onClose}>Cancelar</button><button type="submit" className="body-primary" disabled={busy}>{busy?'Guardando…':'Guardar'}</button></div>
  </form>
 </dialog>;
}
