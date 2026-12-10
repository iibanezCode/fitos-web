export type WeekProgress = {week_start:string;week_end:string;sessions:number;volume_kg:number};
export type TodaySession = {id:string;started_at:string;routine_name:string|null;duration_s:number};
export type TargetChange = {sessions_per_week:number;effective_from:string};
export type Target = {sessions_per_week:number;next:TargetChange|null};
export type Streak = {current_weeks:number;best_weeks:number};
export type TrainingProgress = {week_start:string;week_end:string;sessions:number;volume_kg:number;active_days:number;target:Target;streak:Streak};
