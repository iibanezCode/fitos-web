'use client';
import{kcal,macro,fiber}from'./format';import{servingText}from'./off';import{FoodAttribution,offUrl}from'./FoodAttribution';import type{Food}from'./types';
export function FoodDetail({food,onBack,onChoose}:{food:Food;onBack:()=>void;onChoose:(food:Food)=>void}){
 const base=food.basis;
 return <section className="nutrition-off-detail" aria-label="Detalle del alimento"><button type="button" onClick={onBack}>Volver</button><h2>{food.name}</h2>{food.brand&&<p>{food.brand}</p>}
  <dl><dt>Energía por 100 {base}</dt><dd>{kcal(food.kcal)} kcal</dd><dt>Proteína por 100 {base}</dt><dd>{macro(food.protein)} g</dd><dt>Carbohidratos por 100 {base}</dt><dd>{macro(food.carbs)} g</dd><dt>Grasa por 100 {base}</dt><dd>{macro(food.fat)} g</dd><dt>Fibra por 100 {base}</dt><dd>{food.fiber===null?'Sin dato':fiber(food.fiber)}</dd>{food.serving_size!==null&&<><dt>Ración</dt><dd>{servingText(food.serving_size)} {base}</dd></>}</dl>
  {food.source==='off'&&<FoodAttribution href={offUrl(food.barcode)}/>}
  <button type="button" onClick={()=>onChoose(food)}>Elegir alimento</button>
 </section>;
}
