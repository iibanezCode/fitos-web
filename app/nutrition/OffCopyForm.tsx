'use client';
import{useState}from'react';import{off,OffError}from'./off';import type{OffProduct,OffOverrides}from'./off';import{nutritionMessage}from'./api';import type{Food}from'./types';import{DecimalInput}from'../shared/DecimalInput';import{parseDecimal,formatDecimal}from'../shared/decimal';
const NUM=['kcal','protein','carbs','fat','fiber','serving_size'] as const;
const LABEL={kcal:'kcal por 100',protein:'Proteína por 100',carbs:'Carbohidratos por 100',fat:'Grasa por 100',fiber:'Fibra por 100 (opcional)',serving_size:'Tamaño de ración (opcional)'};
const text=(n:number|null)=>n===null?'':formatDecimal(n,1);
export function OffCopyForm({product,onSaved,onExists,onBack}:{product:OffProduct;onSaved:(food:Food)=>void;onExists:(id:string)=>void;onBack:()=>void}){
 const[values,setValues]=useState<Record<string,string>>({name:product.name,basis:product.basis,...Object.fromEntries(NUM.map(key=>[key,text(product[key])]))});
 const[fields,setFields]=useState<string[]>([]),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 const change=(key:string,next:string)=>setValues(old=>({...old,[key]:next}));
 async function submit(event:React.FormEvent){
  event.preventDefault();setFields([]);setError('');
  const overrides:Record<string,unknown>={};
  if(values.name.trim()!==product.name)overrides.name=values.name;
  if(values.basis!==product.basis)overrides.basis=values.basis;
  const unreadable=NUM.filter(key=>values[key]!==''&&parseDecimal(values[key])===null);
  if(unreadable.length){setFields(unreadable);return;}
  for(const key of NUM){const parsed=values[key]===''?null:parseDecimal(values[key]);if(parsed!==null&&parsed!==product[key])overrides[key]=parsed;}
  setBusy(true);
  try{onSaved(await off.saveCopy(product.code,overrides as OffOverrides));}
  catch(cause){
   if(cause instanceof OffError&&cause.status===409&&cause.code==='food_exists'&&cause.id)onExists(cause.id);
   else if(cause instanceof OffError&&cause.status===422&&cause.fields.length)setFields(cause.fields);
   else if(cause instanceof OffError&&cause.status===503)setError('Open Food Facts no está disponible ahora. Inténtalo de nuevo en unos segundos.');
   else if(cause instanceof OffError&&cause.status===404)setError('No hemos encontrado ese producto');
   else setError(cause instanceof OffError?'No se ha podido guardar la copia. Inténtalo de nuevo.':nutritionMessage(cause));
  }finally{setBusy(false);}
 }
 const gap=(key:string)=>(product.missing as string[]).includes(key)&&values[key]==='';
 return <form onSubmit={submit} className="nutrition-form" aria-label="Copia del producto"><h2>{product.complete?'Corregir y guardar':'Completar y guardar'}</h2>
  <label>Nombre<input value={values.name} onChange={event=>change('name',event.target.value)} aria-invalid={fields.includes('name')}/>{fields.includes('name')&&<span role="alert">Revisa el nombre</span>}</label>
  <label>Base<select value={values.basis} onChange={event=>change('basis',event.target.value)}><option value="g">g</option><option value="ml">ml</option></select></label>
  {NUM.map(key=><label key={key}>{LABEL[key]}<DecimalInput value={values[key]} onChange={text=>change(key,text)} aria-invalid={gap(key)||fields.includes(key)}/>{fields.includes(key)&&parseDecimal(values[key])===null&&values[key]!==''?null:fields.includes(key)?<span role="alert">Revisa este valor</span>:gap(key)&&<span className="nutrition-off-flag">Falta este valor</span>}</label>)}
  {error&&<p role="alert">{error}</p>}
  <div className="nutrition-food-actions"><button type="submit" disabled={busy}>Guardar copia</button><button type="button" disabled={busy} onClick={onBack}>Volver</button></div>
 </form>;
}
