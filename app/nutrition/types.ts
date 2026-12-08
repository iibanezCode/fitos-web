export type Nutrients={kcal:number;protein:number;carbs:number;fat:number;fiber:number|null};
export type Entry=Nutrients&{id:string;name:string;source:string;quantity:number|null;unit:string|null};
export type Meal={meal_id:string;name:string;entries:Entry[]};
export type Totals=Nutrients&{fiber_partial:boolean};
export type NutritionDay={date:string;readonly:boolean;meals:Meal[];totals:Totals|null};
