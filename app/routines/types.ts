export type Exercise = {id:string; slug?:string|null; name:string; custom?:boolean; archived?:boolean};
export type ExerciseInput = {name:string; muscle_group?:string; equipment?:string};
export type RoutineItem = {exercise_id:string; name?:string; target_sets:number; target_reps:number; notes?:string};
export type RoutineInput = {name:string; notes?:string; exercises:RoutineItem[]};
export type Routine = RoutineInput & {id?:string; archived?:boolean};
export type RoutineSummary = {id:string; name:string; exercise_count:number; last_performed_at:string|null};
