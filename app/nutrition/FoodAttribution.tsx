'use client';
export const OFF_ATTRIBUTION='Datos de Open Food Facts (ODbL)';
export const offUrl=(code?:string|null)=>code?`https://world.openfoodfacts.org/product/${encodeURIComponent(code)}`:'https://world.openfoodfacts.org';
export function FoodAttribution({href}:{href:string}){
 return <p className="nutrition-attribution"><span>{OFF_ATTRIBUTION}</span> <a href={href} target="_blank" rel="noreferrer">Ver en Open Food Facts</a></p>;
}
