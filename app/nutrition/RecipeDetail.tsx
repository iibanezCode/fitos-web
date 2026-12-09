'use client';
import Link from 'next/link';
import {useRouter} from 'next/navigation';
import {useEffect,useState} from 'react';
import {nutrition,NutritionError,nutritionMessage} from './api';
import {kcal,macro} from './format';
import {RecipeLogSheet} from './RecipeLogSheet';
import type {RecipeDetail as Recipe,RecipeNutrients} from './types';
import './nutrition.css';

const unitLabel=(value:string,amount?:number|null)=>value==='serving'?(amount===1?'ración':'raciones'):value;

function Values({label,values}:{label:string;values:RecipeNutrients}){
 return <section className="nutrition-recipe-values" aria-label={label}>
  <h3>{label}</h3>
  <p><strong>{kcal(values.kcal)} kcal</strong> · P {macro(values.protein)} g · C {macro(values.carbs)} g · G {macro(values.fat)} g{values.fiber!==null&&<> · Fibra {macro(values.fiber)} g{values.fiber_partial&&<span className="nutrition-partial" aria-label="Fibra parcial: algunos ingredientes no incluyen fibra"> parcial</span>}</>}</p>
 </section>;
}

type State={recipe:Recipe|null;error:unknown;loading:boolean};

export function RecipeDetail({id}:{id:string}){
 const router=useRouter(),[state,setState]=useState<State>({recipe:null,error:null,loading:true}),[attempt,setAttempt]=useState(0);
 const[confirm,setConfirm]=useState(false),[busy,setBusy]=useState<'duplicate'|'delete'|null>(null),[actionError,setActionError]=useState(''),[logging,setLogging]=useState(false);
 useEffect(()=>{let active=true;setState({recipe:null,error:null,loading:true});nutrition.recipe(id).then(recipe=>{if(active)setState({recipe,error:null,loading:false});},error=>{if(active)setState({recipe:null,error,loading:false});});return()=>{active=false;};},[id,attempt]);
 const unauthorized=state.error instanceof NutritionError&&state.error.status===401;
 async function duplicate(){
  setBusy('duplicate');setActionError('');
  try{const copy=await nutrition.duplicateRecipe(id);router.push(`/app/nutricion/recetas/${copy.id}`);}
  catch(cause){setActionError(cause instanceof NutritionError&&cause.status===404?'Esa receta ya no existe':nutritionMessage(cause));}
  finally{setBusy(null);}
 }
 async function remove(){
  setBusy('delete');setActionError('');
  try{await nutrition.deleteRecipe(id);router.push('/app/nutricion/recetas');}
  catch(cause){setActionError(cause instanceof NutritionError&&cause.status===404?'Esa receta ya no existe':nutritionMessage(cause));}
  finally{setBusy(null);}
 }
 if(state.loading)return <section className="nutrition-recipe" aria-label="Receta"><p role="status">Cargando receta…</p></section>;
 if(state.error){
  return <section className="nutrition-recipe" aria-label="Receta"><div role="alert"><p>{nutritionMessage(state.error)}</p>{unauthorized?<Link href="/login">Iniciar sesión</Link>:<button onClick={()=>setAttempt(value=>value+1)}>Volver a cargar</button>}</div></section>;
 }
 const recipe=state.recipe!;
 return <section className="nutrition-recipe" aria-label={`Receta ${recipe.name}`}>
  <header className="nutrition-recipe-header"><div><h2>{recipe.name}</h2><p className="nutrition-muted">{macro(recipe.servings)} raciones · {recipe.ingredients.length} {recipe.ingredients.length===1?'ingrediente':'ingredientes'}</p></div><Link href="/app/nutricion/recetas">Volver a Recetas</Link></header>
  {actionError&&<p role="alert">{actionError}</p>}
  <Values label="Por ración" values={recipe.per_serving}/>
  <Values label="Lote completo" values={recipe.batch}/>
  <section className="nutrition-recipe-ingredients" aria-label="Ingredientes">
   <h3>Ingredientes</h3>
   <ul>{recipe.ingredients.map(ingredient=><li key={`${ingredient.food_id}-${ingredient.unit}`}><strong>{ingredient.name}</strong><span className="nutrition-muted">{macro(ingredient.quantity)} {unitLabel(ingredient.unit,ingredient.quantity)}</span><span>{kcal(ingredient.nutrients.kcal)} kcal · P {macro(ingredient.nutrients.protein)} g · C {macro(ingredient.nutrients.carbs)} g · G {macro(ingredient.nutrients.fat)} g</span></li>)}</ul>
  </section>
  <div className="nutrition-recipe-actions">
   <Link className="nutrition-primary" href={`/app/nutricion/recetas/${recipe.id}/editar`}>Editar</Link>
   <button disabled={busy!==null} onClick={()=>void duplicate()}>{busy==='duplicate'?'Duplicando…':'Duplicar'}</button>
   <button disabled={busy!==null} onClick={()=>setLogging(true)}>Registrar</button>
   {confirm?<><span>¿Eliminar la receta?</span><button disabled={busy!==null} onClick={()=>void remove()}>{busy==='delete'?'Eliminando…':'Confirmar eliminación'}</button><button disabled={busy!==null} onClick={()=>setConfirm(false)}>Cancelar</button></>:<button disabled={busy!==null} onClick={()=>setConfirm(true)}>Eliminar</button>}
  </div>
  {logging&&<RecipeLogSheet recipe={recipe} onClose={()=>setLogging(false)}/>}
 </section>;
}
