import type {Food,Nutrients} from './types';
export function previewEntry(food:Food,quantity:number,unit:string):Nutrients|null{
 if(!Number.isFinite(quantity)||quantity<=0)return null;
 const amount=unit==='serving'?(food.serving_size===null||food.serving_size<=0?null:quantity*food.serving_size):unit===food.basis?quantity:null;
 if(amount===null)return null;
 const factor=amount/100;
 return{kcal:food.kcal*factor,protein:food.protein*factor,carbs:food.carbs*factor,fat:food.fat*factor,fiber:food.fiber===null?null:food.fiber*factor};
}
