'use client';
import {useRouter} from 'next/navigation';
import {useEffect,useState} from 'react';
import {useProfile} from '../account/ProfileProvider';
import {nutrition,NutritionError} from './api';
import {todayIn} from './date';
import {kcal,macro} from './format';
import type {MealLabel,RecipeDetail,RecipeNutrients} from './types';
import {Button,Callout,NumberField,Select,Sheet, Skeleton} from '../ui';
import {parseDecimal} from '../shared/decimal';
import './nutrition.css';

function scaled(values:RecipeNutrients,servings:number):RecipeNutrients{
 return {kcal:values.kcal*servings,protein:values.protein*servings,carbs:values.carbs*servings,fat:values.fat*servings,fiber:values.fiber===null?null:values.fiber*servings,fiber_partial:values.fiber_partial};
}

export function RecipeLogSheet({recipe,onClose}:{recipe:RecipeDetail;onClose:()=>void}){
 const profile=useProfile(),zone=profile.profile?.timezone||'Europe/Madrid',date=todayIn(zone),router=useRouter();
 const[meals,setMeals]=useState<MealLabel[]>([]),[meal,setMeal]=useState(''),[servings,setServings]=useState('1'),[loading,setLoading]=useState(true),[error,setError]=useState(''),[fieldError,setFieldError]=useState(false),[busy,setBusy]=useState(false);
 useEffect(()=>{let active=true;nutrition.meals().then(labels=>{if(!active)return;setMeals(labels);setMeal(labels[0]?.id||'');setLoading(false);},()=>{if(active){setError('No se han podido cargar las comidas. Vuelve a intentarlo.');setLoading(false);}});return()=>{active=false;};},[]);
 const amount=parseDecimal(servings)??NaN,preview=Number.isFinite(amount)&&amount>0?scaled(recipe.per_serving,amount):null;
 async function save(){
  if(!meal||!preview){setFieldError(true);return;}
  setBusy(true);setError('');setFieldError(false);
  try{await nutrition.logRecipe({date,meal_id:meal,recipe_id:recipe.id,servings:amount});onClose();router.push(`/app/nutricion?fecha=${date}`);}
  catch(cause){if(cause instanceof NutritionError&&cause.code==='invalid_quantity')setFieldError(true);else if(cause instanceof NutritionError&&cause.status===404)setError('Esa receta o comida ya no existe. Vuelve a cargar la receta.');else if(cause instanceof NutritionError&&cause.code==='future_date')setError('Ese día ya no admite registros.');else setError('No se ha podido registrar la receta. Inténtalo de nuevo.');}
  finally{setBusy(false);}
 }
 return <Sheet title={`Registrar ${recipe.name}`} label="Registrar receta" busy={busy} onClose={onClose}
  actions={<><Button data-autofocus onClick={onClose}>Cancelar</Button><Button variant="primary" disabled={busy||loading||!meal||!preview} onClick={()=>void save()}>{busy?'Registrando…':'Guardar en el día'}</Button></>}>
  {loading?<Skeleton variant="list" label="Cargando comidas…"/>:<>
   <p className="nutrition-muted">Fecha: {date}</p>
   <NumberField label="Raciones" value={servings} error={fieldError?'Introduce unas raciones mayores que cero':undefined} onChange={text=>{setServings(text);setFieldError(false);}}/>
   <Select label="Comida" value={meal} onChange={event=>setMeal(event.target.value)}>{meals.map(item=><option key={item.id} value={item.id}>{item.name}</option>)}</Select>
   <p className="nutrition-recipe-preview" aria-label="Vista previa del registro">{preview?`${kcal(preview.kcal)} kcal · P ${macro(preview.protein)} g · C ${macro(preview.carbs)} g · G ${macro(preview.fat)} g`:'Introduce unas raciones válidas'}</p>
   {error&&<Callout tone="error" alert title={error}/>}
  </>}
 </Sheet>;
}
