import type {Draft, DraftExercise, DraftSet} from './types';
export type UnsavedSet = {name: string; index: number; set: DraftSet};
export type LoggerState = {saved: Draft; local: Draft; conflict: boolean; unsaved: UnsavedSet[]};
export function sameInput(a: Draft, b: Draft): boolean {return JSON.stringify(a.exercises) === JSON.stringify(b.exercises) && (!a.free || a.routine_name === b.routine_name);}
export function changes(local: Draft, saved: Draft): UnsavedSet[] {
 return local.exercises.flatMap((e, i) => e.sets.flatMap((set, j) => {
  const previous = saved.exercises[i];
  return !previous || previous.exercise_id !== e.exercise_id || JSON.stringify(set) !== JSON.stringify(previous.sets[j])
   ? [{name: e.name || 'Ejercicio desconocido', index: j + 1, set: {...set}}] : [];
 }));
}
export type LoggerAction = {type: 'edit'; exercise: number; set: number; patch: Partial<DraftSet>} | {type: 'rename'; name: string} | {type: 'addSet'; exercise: number} | {type: 'moveExercise'; index: number; direction: -1 | 1} | {type: 'removeExercise'; index: number} | {type: 'addExercise'; exercise: DraftExercise} | {type: 'saved'; sent: Draft; draft: Draft} | {type: 'conflict'} | {type: 'load'; draft: Draft} | {type: 'discardList'};
export function loggerReducer(state: LoggerState, action: LoggerAction): LoggerState {
 switch (action.type) {
  case 'edit': return state.conflict ? state : {...state, local: {...state.local, exercises: state.local.exercises.map((e, i) => i !== action.exercise ? e : {...e, sets: e.sets.map((s, j) => j !== action.set ? s : {...s, ...action.patch})})}};
  case 'rename': return state.conflict || !state.local.free ? state : {...state, local: {...state.local, routine_name: action.name}};
  case 'addSet': return state.conflict ? state : {...state, local: {...state.local, exercises: state.local.exercises.map((e, i) => i !== action.exercise ? e : {...e, sets: [...e.sets, {...(e.sets.at(-1) || {weight_kg: null, reps: null}), completed: false}]})}};
  case 'moveExercise': {
   if (state.conflict) return state;
   const next = [...state.local.exercises], target = action.index + action.direction;
   if (action.index < 0 || target < 0 || target >= next.length) return state;
   [next[action.index], next[target]] = [next[target], next[action.index]];
   return {...state, local: {...state.local, exercises: next}};
  }
  case 'removeExercise': return state.conflict ? state : {...state, local: {...state.local, exercises: state.local.exercises.filter((_, i) => i !== action.index)}};
  case 'addExercise': return state.conflict ? state : {...state, local: {...state.local, exercises: [...state.local.exercises, action.exercise]}};
  case 'saved': return {...state, saved: action.draft, local: sameInput(state.local, action.sent) ? action.draft : state.local};
  case 'conflict': return {...state, conflict: true, unsaved: changes(state.local, state.saved)};
  case 'load': return {...state, saved: action.draft, local: action.draft, conflict: false};
  case 'discardList': return {...state, unsaved: []};
 }
}
