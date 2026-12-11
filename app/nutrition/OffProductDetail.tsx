'use client';
import{useState}from'react';import{kcal,macro,fiber}from'./format';import{off,OffError,servingText}from'./off';import type{OffProduct}from'./off';import{FoodAttribution}from'./FoodAttribution';import{nutritionMessage}from'./api';import type{Food}from'./types';
const names={kcal:'kcal',protein:'proteína',carbs:'carbohidratos',fat:'grasa'};
const value=(item:number|null,format:(n:number)=>string,unit='')=>item===null?'Sin dato':`${format(item)}${unit}`;
export function OffProductDetail({product,onBack,onLog,onCorrect,onViewCopy}:{product:OffProduct;onBack:()=>void;onLog:(food:Food)=>void;onCorrect:()=>void;onViewCopy:(id:string)=>void}){
 const base=product.basis,[busy,setBusy]=useState(false),[error,setError]=useState('');
 async function saveAndLog(){
  setBusy(true);setError('');
  try{onLog(await off.saveCopy(product.code));}
  catch(cause){
   if(cause instanceof OffError&&cause.status===409&&cause.code==='food_exists'&&cause.id)onViewCopy(cause.id);
   else if(cause instanceof OffError&&cause.status===422&&cause.code==='invalid_food')onCorrect();
   else if(cause instanceof OffError&&cause.status===503)setError('Open Food Facts no está disponible ahora. Inténtalo de nuevo en unos segundos.');
   else if(cause instanceof OffError&&cause.status===404)setError('No hemos encontrado ese producto');
   else setError(cause instanceof OffError?'No se ha podido guardar el producto. Inténtalo de nuevo.':nutritionMessage(cause));
  }finally{setBusy(false);}
 }
 return <section className="nutrition-off-detail" aria-label="Detalle del producto"><button type="button" onClick={onBack}>Volver</button><h2>{product.name}</h2>{product.brand&&<p>{product.brand}</p>}
  {!product.complete&&<p className="nutrition-off-flag">Datos incompletos: falta {product.missing.map(key=>names[key]).join(', ')}</p>}
  {product.coherence_warning&&<p className="nutrition-off-flag">Los datos no cuadran</p>}
  <dl><dt>Energía por 100 {base}</dt><dd>{value(product.kcal,kcal,' kcal')}</dd><dt>Proteína por 100 {base}</dt><dd>{value(product.protein,macro,' g')}</dd><dt>Carbohidratos por 100 {base}</dt><dd>{value(product.carbs,macro,' g')}</dd><dt>Grasa por 100 {base}</dt><dd>{value(product.fat,macro,' g')}</dd><dt>Fibra por 100 {base}</dt><dd>{product.fiber===null?'Sin dato':fiber(product.fiber)}</dd>{product.serving_size!==null&&<><dt>Ración</dt><dd>{servingText(product.serving_size)} {base}</dd></>}</dl>
  <FoodAttribution href={product.source_url}/>
  {error&&<p role="alert" className="nutrition-off-error">{error}</p>}
  <div className="nutrition-food-actions">
   {product.saved_food_id!==null?<button type="button" onClick={()=>onViewCopy(product.saved_food_id as string)}>Ver mi copia</button>:product.complete?<><button type="button" disabled={busy} onClick={()=>void saveAndLog()}>Guardar y añadir al día</button><button type="button" disabled={busy} onClick={onCorrect}>Corregir y guardar</button></>:<button type="button" onClick={onCorrect}>Completar y guardar</button>}
  </div>
 </section>;
}
