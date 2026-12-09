import type {Food,RecipeNutrients,RecipeUnit} from './types';

export type DraftIngredient={food:Food;quantity:number;unit:RecipeUnit};

function baseAmount(food:Food,quantity:number,unit:RecipeUnit):number|null{
 if(!Number.isFinite(quantity)||quantity<=0)return null;
 if(unit==='serving')return food.serving_size===null||!Number.isFinite(food.serving_size)||food.serving_size<=0?null:quantity*food.serving_size;
 return unit===food.basis?quantity:null;
}

export function recipePreview(ingredients:DraftIngredient[],servings:number):{batch:RecipeNutrients;perServing:RecipeNutrients}|null{
 if(!Number.isFinite(servings)||servings<=0)return null;
 let kcal=0,protein=0,carbs=0,fat=0,fiber=0,hasFiber=false,missingFiber=false;
 for(const ingredient of ingredients){
  const amount=baseAmount(ingredient.food,ingredient.quantity,ingredient.unit);
  if(amount===null)return null;
  const factor=amount/100;
  kcal+=ingredient.food.kcal*factor;protein+=ingredient.food.protein*factor;carbs+=ingredient.food.carbs*factor;fat+=ingredient.food.fat*factor;
  if(ingredient.food.fiber===null||!Number.isFinite(ingredient.food.fiber))missingFiber=true;else{fiber+=ingredient.food.fiber*factor;hasFiber=true;}
 }
 const values=(factor:number):RecipeNutrients=>({kcal:kcal*factor,protein:protein*factor,carbs:carbs*factor,fat:fat*factor,fiber:hasFiber?fiber*factor:null,fiber_partial:hasFiber&&missingFiber});
 return {batch:values(1),perServing:values(1/servings)};
}

export function recipeProblems(name:string,servings:number,ingredients:DraftIngredient[]):string[]{
 const problems:string[]=[];
 if(!name.trim())problems.push('name');
 if(!Number.isFinite(servings)||servings<=0||servings>100)problems.push('servings');
 if(ingredients.length<1||ingredients.length>30)problems.push('ingredients');
 const seen=new Set<string>();
 for(const ingredient of ingredients){
  if(seen.has(ingredient.food.id))problems.push('ingredients');
  seen.add(ingredient.food.id);
  if(baseAmount(ingredient.food,ingredient.quantity,ingredient.unit)===null)problems.push(ingredient.unit==='serving'||ingredient.unit!==ingredient.food.basis?'unit':'quantity');
 }
 return [...new Set(problems)];
}

export function eligibleFood(food:Food){
 return food.source==='manual'&&Number.isFinite(food.kcal)&&Number.isFinite(food.protein)&&Number.isFinite(food.carbs)&&Number.isFinite(food.fat);
}
