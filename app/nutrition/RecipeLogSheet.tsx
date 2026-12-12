'use client';
import {useRouter} from 'next/navigation';
import {useEffect,useRef,useState} from 'react';
import {useProfile} from '../account/ProfileProvider';
import {nutrition,NutritionError} from './api';
import {todayIn} from './date';
import {kcal,macro} from './format';
import type {MealLabel,RecipeDetail,RecipeNutrients} from './types';
import {DecimalInput} from '../shared/DecimalInput';
import {parseDecimal} from '../shared/decimal';
import './nutrition.css';

function scaled(values:RecipeNutrients,servings:number):RecipeNutrients{
 return {kcal:values.kcal*servings,protein:values.protein*servings,carbs:values.carbs*servings,fat:values.fat*servings,fiber:values.fiber===null?null:values.fiber*servings,fiber_partial:values.fiber_partial};
}

export function RecipeLogSheet({recipe,onClose}:{recipe:RecipeDetail;onClose:()=>void}){
 const profile=useProfile(),zone=profile.profile?.timezone||'Europe/Madrid',date=todayIn(zone),router=useRouter();
 const[meals,setMeals]=useState<MealLabel[]>([]),[meal,setMeal]=useState(''),[servings,setServings]=useState('1'),[loading,setLoading]=useState(true),[error,setError]=useState(''),[fieldError,setFieldError]=useState(false),[busy,setBusy]=useState(false);
 const dialog=useRef<HTMLDivElement>(null),close=useRef<HTMLButtonElement>(null);
 useEffect(()=>{let active=true;nutrition.meals().then(labels=>{if(!active)return;setMeals(labels);setMeal(labels[0]?.id||'');setLoading(false);},()=>{if(active){setError('No se han podido cargar las comidas. Vuelve a intentarlo.');setLoading(false);}});return()=>{active=false;};},[]);
 useEffect(()=>{const previous=document.activeElement as HTMLElement|null;close.current?.focus();function key(event:KeyboardEvent){if(event.key==='Escape')onClose();if(event.key==='Tab'){const nodes=Array.from(dialog.current?.querySelectorAll<HTMLElement>('button:not(:disabled),input,select')||[]);const first=nodes[0],last=nodes[nodes.length-1];if(event.shiftKey&&document.activeElement===first){event.preventDefault();last?.focus();}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus();}}}document.addEventListener('keydown',key);return()=>{document.removeEventListener('keydown',key);previous?.focus();};},[onClose]);
 const amount=parseDecimal(servings)??NaN,preview=Number.isFinite(amount)&&amount>0?scaled(recipe.per_serving,amount):null;
 async function save(){
  if(!meal||!preview){setFieldError(true);return;}
  setBusy(true);setError('');setFieldError(false);
  try{await nutrition.logRecipe({date,meal_id:meal,recipe_id:recipe.id,servings:amount});onClose();router.push(`/app/nutricion?fecha=${date}`);}
  catch(cause){if(cause instanceof NutritionError&&cause.code==='invalid_quantity')setFieldError(true);else if(cause instanceof NutritionError&&cause.status===404)setError('Esa receta o comida ya no existe. Vuelve a cargar la receta.');else if(cause instanceof NutritionError&&cause.code==='future_date')setError('Ese día ya no admite registros.');else setError('No se ha podido registrar la receta. Inténtalo de nuevo.');}
  finally{setBusy(false);}
 }
 return <div className="nutrition-dialog-backdrop"><div role="dialog" aria-modal="true" aria-label="Registrar receta" className="nutrition-dialog" ref={dialog}>
  <h2>Registrar {recipe.name}</h2>
  {loading?<p role="status">Cargando comidas…</p>:<>
   <p className="nutrition-muted">Fecha: {date}</p>
   <label>Raciones<DecimalInput value={servings} aria-invalid={fieldError} onChange={text=>{setServings(text);setFieldError(false);}}/>{fieldError&&<span role="alert">Introduce unas raciones mayores que cero</span>}</label>
   <label>Comida<select value={meal} onChange={event=>setMeal(event.target.value)}>{meals.map(item=><option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
   <p className="nutrition-recipe-preview" aria-label="Vista previa del registro">{preview?`${kcal(preview.kcal)} kcal · P ${macro(preview.protein)} g · C ${macro(preview.carbs)} g · G ${macro(preview.fat)} g`:'Introduce unas raciones válidas'}</p>
   {error&&<p role="alert">{error}</p>}
  </>}
  <div><button ref={close} onClick={onClose}>Cancelar</button><button disabled={busy||loading||!meal||!preview} onClick={()=>void save()}>{busy?'Registrando…':'Guardar en el día'}</button></div>
 </div></div>;
}
