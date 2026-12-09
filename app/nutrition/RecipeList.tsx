'use client';
import Link from 'next/link';
import {useEffect,useState} from 'react';
import {nutrition,NutritionError,nutritionMessage} from './api';
import {kcal,macro} from './format';
import type {RecipeSummary} from './types';
import './nutrition.css';

type State={recipes:RecipeSummary[]|null;error:unknown;loading:boolean};

export function RecipeList(){
 const[state,setState]=useState<State>({recipes:null,error:null,loading:true}),[attempt,setAttempt]=useState(0);
 useEffect(()=>{let active=true;setState({recipes:null,error:null,loading:true});nutrition.recipes().then(recipes=>{if(active)setState({recipes,error:null,loading:false});},error=>{if(active)setState({recipes:null,error,loading:false});});return()=>{active=false;};},[attempt]);
 const unauthorized=state.error instanceof NutritionError&&state.error.status===401;
 return <section className="nutrition-recipes" aria-label="Recetas">
  <header className="nutrition-recipes-header"><h2>Recetas</h2>{state.recipes&&state.recipes.length>0&&<Link className="nutrition-primary" href="/app/nutricion/recetas/nueva">Crear receta</Link>}</header>
  {state.loading?<p role="status">Cargando recetas…</p>:state.error?<div role="alert"><p>{nutritionMessage(state.error)}</p>{unauthorized?<Link href="/login">Iniciar sesión</Link>:<button onClick={()=>setAttempt(value=>value+1)}>Volver a cargar</button>}</div>:state.recipes&&state.recipes.length===0?<div className="nutrition-empty"><p>Aún no hay recetas</p><Link className="nutrition-primary" href="/app/nutricion/recetas/nueva">Crear receta</Link></div>:<ul className="nutrition-recipe-list">{state.recipes?.map(recipe=><li key={recipe.id}><div><Link href={`/app/nutricion/recetas/${recipe.id}`}><strong>{recipe.name}</strong></Link><span className="nutrition-muted">{macro(recipe.servings)} raciones · {recipe.ingredient_count} {recipe.ingredient_count===1?'ingrediente':'ingredientes'}</span></div><span className="nutrition-recipe-kcal">{kcal(recipe.per_serving.kcal)} kcal / ración</span></li>)}</ul>}
 </section>;
}
