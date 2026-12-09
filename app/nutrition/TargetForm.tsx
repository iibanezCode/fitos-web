'use client';
import {useState} from 'react';
import {NutritionError,targetMessage} from './api';
import type {Target,TargetInput} from './types';

const required=['kcal','protein','carbs','fat'] as const;
const labels={kcal:'kcal',protein:'Proteína',carbs:'Carbohidratos',fat:'Grasa',fiber:'Fibra (opcional)'};
const initial=(target:Target|null)=>({kcal:target?String(target.kcal):'',protein:target?String(target.protein):'',carbs:target?String(target.carbs):'',fat:target?String(target.fat):'',fiber:target&&target.fiber!==null?String(target.fiber):''});

export function TargetForm({target,onSaved}:{target:Target|null;onSaved:(input:TargetInput)=>Promise<void>}){
 const[values,setValues]=useState(initial(target)),[fields,setFields]=useState<string[]>([]),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 const change=(key:string,value:string)=>setValues(old=>({...old,[key]:value}));
 async function submit(event:React.FormEvent){
  event.preventDefault();setFields([]);setError('');
  const invalid:string[]=[];
  for(const key of required)if(values[key].trim()===''||!Number.isFinite(Number(values[key])))invalid.push(key);
  if(!invalid.includes('kcal')&&Number(values.kcal)<=0)invalid.push('kcal');
  for(const key of['protein','carbs','fat']as const)if(!invalid.includes(key)&&Number(values[key])<0)invalid.push(key);
  if(values.fiber.trim()!==''&&(!Number.isFinite(Number(values.fiber))||Number(values.fiber)<0))invalid.push('fiber');
  if(invalid.length){setFields(invalid);return;}
  setBusy(true);
  try{
   await onSaved({kcal:Number(values.kcal),protein:Number(values.protein),carbs:Number(values.carbs),fat:Number(values.fat),...(values.fiber.trim()===''?{}:{fiber:Number(values.fiber)})});
  }catch(cause){
   if(cause instanceof NutritionError&&cause.status===422&&cause.fields.length)setFields(cause.fields);
   else if(cause instanceof NutritionError&&cause.status===422)setError('Revisa los valores del objetivo. No se ha guardado nada.');
   else setError(targetMessage(cause));
  }finally{setBusy(false);}
 }
 return <form className="nutrition-target-form" onSubmit={submit} aria-label="Editar objetivo"><h2>Tu objetivo</h2>
  {(['kcal','protein','carbs','fat','fiber']as const).map(key=><div className="nutrition-target-field" key={key}><label>{labels[key]}<input type="number" step="any" value={values[key]} onChange={event=>change(key,event.target.value)} aria-invalid={fields.includes(key)}/></label>{fields.includes(key)&&<span role="alert">Revisa este valor</span>}</div>)}
  {error&&<p role="alert">{error}</p>}
  <button disabled={busy}>Guardar objetivo</button>
 </form>;
}
