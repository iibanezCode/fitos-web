export type DraftSet = {weight_kg?: number | null; reps: number | null; completed: boolean; target_reps?: number | null};
export type DraftExercise = {exercise_id: string; name?: string; notes?: string | null; sets: DraftSet[]};
export type Draft = {id?: string; version: number; started_at: string; routine_id?: string | null; routine_name?: string; free?: boolean; exercises: DraftExercise[]};
export type FinishBody = {base_version: number};
export type NewRecord = {exercise_id: string; name: string; weight_kg: number; reps: number};
export type FinishResult = {session: {id?: string} | unknown; summary: {duration_s: number; sets: number; volume_kg: number; new_records?: NewRecord[]}};
export type LastTime = {sets: {weight_kg: number | null; reps: number}[]; performed_at: string};
