import type{NutritionDay,Food,MealLabel,SavedEntry,Target,TargetInput,RecipeInput,RecipeDetail,RecipeSummary,RecipeIngredient,RecipeNutrients,RecipeUnit}from './types';
export class NutritionError extends Error{constructor(public code:string,public status=0,public fields:string[]=[],public recipes:string[]=[]){super(code);}}
const record=(value:unknown):value is Record<string,unknown>=>typeof value==='object'&&value!==null&&!Array.isArray(value);
const number=(value:unknown)=>typeof value==='number'&&Number.isFinite(value);
const nutrients=(value:unknown):value is Record<string,unknown>=>record(value)&&number(value.kcal)&&number(value.protein)&&number(value.carbs)&&number(value.fat)&&(number(value.fiber)||value.fiber===null);
const recipeId=(value:unknown)=>value===undefined||value===null||typeof value==='string';
const entry=(value:unknown)=>nutrients(value)&&typeof value.id==='string'&&typeof value.name==='string'&&typeof value.source==='string'&&((number(value.quantity)&&typeof value.unit==='string')||(value.quantity===null&&value.unit===null))&&recipeId(value.recipe_id);
const meal=(value:unknown)=>record(value)&&typeof value.meal_id==='string'&&typeof value.name==='string'&&Array.isArray(value.entries)&&value.entries.every(entry);
const target=(value:unknown):value is Target=>nutrients(value)&&typeof value.id==='string'&&typeof value.source==='string'&&typeof value.effective_from==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(value.effective_from)&&((typeof value.effective_to==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(value.effective_to))||value.effective_to===null)&&typeof value.coherence_warning==='boolean';
const remaining=(value:unknown)=>nutrients(value);
const targetBody=(value:unknown):value is {target:Target|null}=>record(value)&&(value.target===null||target(value.target));
const savedTarget=(value:unknown):value is {target:Target}=>record(value)&&target(value.target);
const targetList=(value:unknown):value is Target[]=>Array.isArray(value)&&value.every(target);
function day(value:unknown):value is NutritionDay{return record(value)&&typeof value.date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(value.date)&&typeof value.readonly==='boolean'&&Array.isArray(value.meals)&&value.meals.every(meal)&&(value.totals===null||(nutrients(value.totals)&&typeof value.totals.fiber_partial==='boolean'))&&(value.target===null||target(value.target))&&(value.remaining===null||remaining(value.remaining));}
const dayApi={day:async(date?:string):Promise<NutritionDay>=>{
 let response:Response;
 try{response=await fetch('/api/nutrition/day'+(date?'?date='+encodeURIComponent(date):''),{credentials:'same-origin',cache:'no-store'});}catch{throw new NutritionError('network_error');}
 let body:unknown;try{body=await response.json();}catch{throw new NutritionError('unexpected_error',response.status);}
 if(!response.ok){const value=body as {error?:{code?:string}|string;code?:string}|null;throw new NutritionError(typeof value?.error==='object'?value.error?.code||'unexpected_error':value?.code||value?.error||'unexpected_error',response.status);}
 if(!day(body))throw new NutritionError('unexpected_error',response.status);
 return body;
}};
export function nutritionMessage(error:unknown){if(error instanceof NutritionError){if(error.status===401)return 'Tu sesión ha caducado';if(error.code==='network_error')return 'Comprueba tu conexión e inténtalo de nuevo.';}return 'No se ha podido cargar el día. Inténtalo de nuevo.';}
export function targetMessage(error:unknown){if(error instanceof NutritionError){if(error.status===401)return 'Tu sesión ha caducado';if(error.code==='network_error')return 'Comprueba tu conexión e inténtalo de nuevo.';}return 'No se ha podido guardar el objetivo. Inténtalo de nuevo.';}
const food=(value:unknown):value is Food=>nutrients(value)&&typeof value.id==='string'&&typeof value.name==='string'&&(value.basis==='g'||value.basis==='ml')&&(number(value.serving_size)||value.serving_size===null)&&typeof value.source==='string'&&(value.brand===undefined||value.brand===null||typeof value.brand==='string')&&(value.barcode===undefined||value.barcode===null||typeof value.barcode==='string');
export const isFood=food;
const label=(value:unknown):value is MealLabel=>record(value)&&typeof value.id==='string'&&typeof value.name==='string'&&number(value.position);
const recipeUnit=(value:unknown):value is RecipeUnit=>value==='g'||value==='ml'||value==='serving';
const recipeNutrients=(value:unknown):value is RecipeNutrients=>nutrients(value)&&typeof value.fiber_partial==='boolean';
const recipeIngredient=(value:unknown):value is RecipeIngredient=>record(value)&&typeof value.food_id==='string'&&typeof value.name==='string'&&number(value.quantity)&&recipeUnit(value.unit)&&recipeNutrients(value.nutrients);
const recipeSummary=(value:unknown):value is RecipeSummary=>record(value)&&typeof value.id==='string'&&typeof value.name==='string'&&number(value.servings)&&number(value.ingredient_count)&&recipeNutrients(value.per_serving);
const recipeDetail=(value:unknown):value is RecipeDetail=>record(value)&&typeof value.id==='string'&&typeof value.name==='string'&&number(value.servings)&&Array.isArray(value.ingredients)&&value.ingredients.every(recipeIngredient)&&recipeNutrients(value.batch)&&recipeNutrients(value.per_serving);
const recipeList=(value:unknown):value is RecipeSummary[]=>Array.isArray(value)&&value.every(recipeSummary);
const saved=(value:unknown):value is SavedEntry=>record(value)&&entry(value)&&typeof value.date==='string'&&typeof value.meal_id==='string'&&(value.coherence_warning===undefined||typeof value.coherence_warning==='boolean');
const foodList=(value:unknown):value is Food[]=>Array.isArray(value)&&value.every(food);
const labelList=(value:unknown):value is MealLabel[]=>Array.isArray(value)&&value.every(label);
const empty=(value:unknown):value is void=>value===undefined;
async function call<T>(path:string,method:string,validate:(value:unknown)=>value is T,data?:unknown):Promise<T>{
 const csrf=typeof document==='undefined'?'':decodeURIComponent(document.cookie.split(';').map(part=>part.trim()).find(part=>part.startsWith('fitos_csrf='))?.slice(11)||'');
 let response:Response;try{response=await fetch('/api/nutrition'+path,{method,credentials:'same-origin',cache:'no-store',...(method==='GET'?{}:{headers:{'Content-Type':'application/json','X-CSRF-Token':csrf}}),...(data===undefined?{}:{body:JSON.stringify(data)})});}catch{throw new NutritionError('network_error');}
 if(response.ok&&response.status===204){if(!validate(undefined))throw new NutritionError('unexpected_error',204);return undefined as T;}
 let body:unknown;try{body=await response.json();}catch{throw new NutritionError('unexpected_error',response.status);}
 if(!response.ok){const outer=record(body)?body:{},inner=record(outer.error)?outer.error:{};const code=typeof inner.code==='string'?inner.code:typeof outer.code==='string'?outer.code:typeof outer.error==='string'?outer.error:'unexpected_error';const raw=Array.isArray(inner.fields)?inner.fields:outer.fields;const rawRecipes=Array.isArray(inner.recipes)?inner.recipes:outer.recipes;throw new NutritionError(code,response.status,Array.isArray(raw)?raw.filter((field):field is string=>typeof field==='string'):[],Array.isArray(rawRecipes)?rawRecipes.filter((name):name is string=>typeof name==='string'):[]);}
 if(!validate(body))throw new NutritionError('unexpected_error',response.status);return body;
}
const mutations={
 foods:(q='')=>call('/foods?q='+encodeURIComponent(q),'GET',foodList),
 createFood:(data:Omit<Food,'id'|'source'|'fiber'|'serving_size'>&{fiber?:number;serving_size?:number})=>call('/foods','POST',food,data),
 updateFood:(id:string,data:Partial<Omit<Food,'id'|'source'|'brand'|'barcode'>>)=>call('/foods/'+encodeURIComponent(id),'PATCH',food,data),
 deleteFood:(id:string)=>call('/foods/'+encodeURIComponent(id),'DELETE',empty),
 recipes:()=>call('/recipes','GET',recipeList),
 recipe:(id:string)=>call('/recipes/'+encodeURIComponent(id),'GET',recipeDetail),
 createRecipe:(data:RecipeInput)=>call('/recipes','POST',recipeDetail,data),
 updateRecipe:(id:string,data:RecipeInput)=>call('/recipes/'+encodeURIComponent(id),'PATCH',recipeDetail,data),
 duplicateRecipe:(id:string)=>call('/recipes/'+encodeURIComponent(id)+'/duplicate','POST',recipeDetail),
 deleteRecipe:(id:string)=>call('/recipes/'+encodeURIComponent(id),'DELETE',empty),
 logRecipe:(data:{date:string;meal_id:string;recipe_id:string;servings:number})=>call('/entries/recipe','POST',saved,data),
 meals:()=>call('/meals','GET',labelList),
 createMeal:(name:string)=>call('/meals','POST',label,{name}),
 updateMeal:(id:string,data:{name?:string;position?:number})=>call('/meals/'+encodeURIComponent(id),'PATCH',labelList,data),
 deleteMeal:(id:string)=>call('/meals/'+encodeURIComponent(id),'DELETE',empty),
 createEntry:(data:{date:string;meal_id:string;food_id:string;quantity:number;unit:string})=>call('/entries','POST',saved,data),
 createQuick:(data:{date:string;meal_id:string;label?:string;kcal:number;protein:number;carbs:number;fat:number;fiber?:number})=>call('/entries/quick','POST',saved,data),
 updateEntry:(id:string,data:{quantity?:number;meal_id?:string})=>call('/entries/'+encodeURIComponent(id),'PATCH',saved,data),
 deleteEntry:(id:string)=>call('/entries/'+encodeURIComponent(id),'DELETE',empty),
 target:()=>call('/target','GET',targetBody),
 setTarget:(data:TargetInput)=>call('/target','PUT',savedTarget,data),
 targets:()=>call('/targets','GET',targetList),
};
export const nutrition={...dayApi,...mutations};
