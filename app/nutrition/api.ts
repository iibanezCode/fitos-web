import type{NutritionDay}from './types';
export class NutritionError extends Error{constructor(public code:string,public status=0){super(code);}}
const record=(value:unknown):value is Record<string,unknown>=>typeof value==='object'&&value!==null&&!Array.isArray(value);
const number=(value:unknown)=>typeof value==='number'&&Number.isFinite(value);
const nutrients=(value:unknown):value is Record<string,unknown>=>record(value)&&number(value.kcal)&&number(value.protein)&&number(value.carbs)&&number(value.fat)&&(number(value.fiber)||value.fiber===null);
const entry=(value:unknown)=>nutrients(value)&&typeof value.id==='string'&&typeof value.name==='string'&&typeof value.source==='string'&&((number(value.quantity)&&typeof value.unit==='string')||(value.quantity===null&&value.unit===null));
const meal=(value:unknown)=>record(value)&&typeof value.meal_id==='string'&&typeof value.name==='string'&&Array.isArray(value.entries)&&value.entries.every(entry);
function day(value:unknown):value is NutritionDay{return record(value)&&typeof value.date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(value.date)&&typeof value.readonly==='boolean'&&Array.isArray(value.meals)&&value.meals.every(meal)&&(value.totals===null||(nutrients(value.totals)&&typeof value.totals.fiber_partial==='boolean'));}
export const nutrition={day:async(date?:string):Promise<NutritionDay>=>{
 let response:Response;
 try{response=await fetch('/api/nutrition/day'+(date?'?date='+encodeURIComponent(date):''),{credentials:'same-origin',cache:'no-store'});}catch{throw new NutritionError('network_error');}
 let body:unknown;try{body=await response.json();}catch{throw new NutritionError('unexpected_error',response.status);}
 if(!response.ok){const value=body as {error?:{code?:string}|string;code?:string}|null;throw new NutritionError(typeof value?.error==='object'?value.error?.code||'unexpected_error':value?.code||value?.error||'unexpected_error',response.status);}
 if(!day(body))throw new NutritionError('unexpected_error',response.status);
 return body;
}};
export function nutritionMessage(error:unknown){if(error instanceof NutritionError){if(error.status===401)return 'Tu sesión ha caducado';if(error.code==='network_error')return 'Comprueba tu conexión e inténtalo de nuevo.';}return 'No se ha podido cargar el día. Inténtalo de nuevo.';}
