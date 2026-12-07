export type SessionSummaryItem = {id:string; started_at:string; routine_name?:string|null; duration_s:number; sets:number; volume_kg:number};
export type SessionPage = {items:SessionSummaryItem[]; next_cursor:string|null};
export type SessionSet = {weight_kg?:number|null; reps?:number|null};
export type SessionExercise = {exercise_id:string; name:string; notes?:string|null; volume_kg?:number; sets:SessionSet[]};
export type SessionDetailData = {id:string; started_at:string; routine_name?:string|null; duration_s:number; sets?:number; volume_kg?:number; exercises:SessionExercise[]};
