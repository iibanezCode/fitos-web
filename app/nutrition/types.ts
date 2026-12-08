export type Nutrients={kcal:number;protein:number;carbs:number;fat:number;fiber:number|null};
export type Entry=Nutrients&{id:string;name:string;source:string;quantity:number|null;unit:string|null};
export type Meal={meal_id:string;name:string;entries:Entry[]};
export type Totals=Nutrients&{fiber_partial:boolean};
export type NutritionDay={date:string;readonly:boolean;meals:Meal[];totals:Totals|null};
export type Food=Nutrients&{id:string;name:string;basis:'g'|'ml';serving_size:number|null;source:string};
export type MealLabel={id:string;name:string;position:number};
export type SavedEntry=Entry&{date:string;meal_id:string;coherence_warning?:boolean};
