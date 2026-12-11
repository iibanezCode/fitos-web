export type SessionKind = 'strength' | 'cardio';
export type SessionSummaryItem = {id:string; started_at:string; routine_name?:string|null; kind?:SessionKind; duration_s:number; sets:number|null; volume_kg:number|null; distance_km?:number|null; pace_s_per_km?:number|null};
export type SessionPage = {items:SessionSummaryItem[]; next_cursor:string|null};
export type SessionSet = {weight_kg?:number|null; reps?:number|null};
export type SessionExercise = {exercise_id:string; name:string; notes?:string|null; volume_kg?:number; sets:SessionSet[]};
export type CardioEntryDetail = {exercise_id:string; name:string; duration_s:number|null; distance_km:number|null; avg_hr:number|null; notes:string|null; pace_s_per_km:number|null};
export type SessionDetailData = {id:string; kind?:SessionKind; started_at:string; routine_name?:string|null; duration_s:number; sets?:number|null; volume_kg?:number|null; distance_km?:number|null; pace_s_per_km?:number|null; exercises:SessionExercise[]; entries?:CardioEntryDetail[]};
