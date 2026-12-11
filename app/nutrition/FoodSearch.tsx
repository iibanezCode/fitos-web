'use client';
import{useEffect,useState}from'react';import{nutrition,NutritionError,nutritionMessage}from'./api';import type{Food}from'./types';import{FoodDetail}from'./FoodDetail';

export function FoodSearch({onChoose}:{onChoose:(food:Food)=>void}){
 const[q,setQ]=useState(''),[foods,setFoods]=useState<Food[]>([]),[loading,setLoading]=useState(true),[error,setError]=useState(''),[retry,setRetry]=useState(0);
 const[confirm,setConfirm]=useState<string|null>(null),[actionError,setActionError]=useState(''),[deleting,setDeleting]=useState(false),[detail,setDetail]=useState<Food|null>(null);
 useEffect(()=>{let active=true;setLoading(true);setError('');const timer=setTimeout(()=>{nutrition.foods(q).then(items=>{if(active){setFoods(items);setLoading(false);}},cause=>{if(active){setError(nutritionMessage(cause));setLoading(false);}});},250);return()=>{active=false;clearTimeout(timer);};},[q,retry]);
 async function remove(food:Food){
  setDeleting(true);setActionError('');
  try{await nutrition.deleteFood(food.id);setFoods(items=>items.filter(item=>item.id!==food.id));setConfirm(null);}
  catch(cause){if(cause instanceof NutritionError&&cause.status===409&&cause.code==='food_in_recipe'&&cause.recipes.length)setActionError(`No puedes eliminar ${food.name}: lo usan las recetas ${cause.recipes.join(' y ')}.`);else setActionError(`No se ha podido eliminar ${food.name}. Inténtalo de nuevo.`);}
  finally{setDeleting(false);}
 }
 if(detail)return <FoodDetail food={detail} onBack={()=>setDetail(null)} onChoose={onChoose}/>;
 return <section><label>Buscar alimento<input type="search" value={q} onChange={event=>setQ(event.target.value)} placeholder="Buscar por nombre"/></label>{actionError&&<p role="alert">{actionError}</p>}{loading?<p role="status">Buscando alimentos…</p>:error?<div role="alert"><p>{error}</p><button onClick={()=>setRetry(n=>n+1)}>Reintentar búsqueda</button></div>:foods.length===0?<p>No hay resultados todavía</p>:<ul className="nutrition-food-results">{foods.map(food=><li key={food.id}><div><strong>{food.name}</strong><span>{food.kcal} kcal / 100 {food.basis}</span></div><div className="nutrition-food-actions"><button onClick={()=>onChoose(food)}>Elegir alimento</button><button onClick={()=>setDetail(food)} aria-label={`Ver detalle de ${food.name}`}>Ver detalle</button>{confirm===food.id?<><span>¿Eliminar {food.name}?</span><button disabled={deleting} onClick={()=>void remove(food)}>Confirmar eliminación</button><button disabled={deleting} onClick={()=>setConfirm(null)}>Cancelar</button></>:<button onClick={()=>setConfirm(food.id)}>Eliminar</button>}</div></li>)}</ul>}</section>;
}
