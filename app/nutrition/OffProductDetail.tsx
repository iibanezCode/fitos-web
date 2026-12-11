'use client';
import{kcal,macro,fiber}from'./format';import{servingText}from'./off';import type{OffProduct}from'./off';
const names={kcal:'kcal',protein:'proteína',carbs:'carbohidratos',fat:'grasa'};
const value=(item:number|null,format:(n:number)=>string,unit='')=>item===null?'Sin dato':`${format(item)}${unit}`;
export function OffProductDetail({product,onBack}:{product:OffProduct;onBack:()=>void}){
 const base=product.basis;
 return <section className="nutrition-off-detail" aria-label="Detalle del producto"><button type="button" onClick={onBack}>Volver</button><h2>{product.name}</h2>{product.brand&&<p>{product.brand}</p>}
  {!product.complete&&<p className="nutrition-off-flag">Datos incompletos: falta {product.missing.map(key=>names[key]).join(', ')}</p>}
  <dl><dt>Energía por 100 {base}</dt><dd>{value(product.kcal,kcal,' kcal')}</dd><dt>Proteína por 100 {base}</dt><dd>{value(product.protein,macro,' g')}</dd><dt>Carbohidratos por 100 {base}</dt><dd>{value(product.carbs,macro,' g')}</dd><dt>Grasa por 100 {base}</dt><dd>{value(product.fat,macro,' g')}</dd><dt>Fibra por 100 {base}</dt><dd>{product.fiber===null?'Sin dato':fiber(product.fiber)}</dd>{product.serving_size!==null&&<><dt>Ración</dt><dd>{servingText(product.serving_size)} {base}</dd></>}</dl>
  <a href={product.source_url} target="_blank" rel="noreferrer">Ver en Open Food Facts</a>
 </section>;
}
