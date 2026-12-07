import type {Draft, DraftSet} from './types';
export type UnsavedSet = {name: string; index: number; set: DraftSet};
export type LoggerState = {saved: Draft; local: Draft; conflict: boolean; unsaved: UnsavedSet[]};
export function sameInput(a: Draft, b: Draft): boolean {return JSON.stringify(a.exercises) === JSON.stringify(b.exercises);}
export function changes(local: Draft, saved: Draft): UnsavedSet[] {
 return local.exercises.flatMap((e, i) => e.sets.flatMap((set, j) => JSON.stringify(set) !== JSON.stringify(saved.exercises[i]?.sets[j]) ? [{name: e.name || 'Ejercicio desconocido', index: j + 1, set: {...set}}] : []));
}
export type LoggerAction = {type: 'edit'; exercise: number; set: number; patch: Partial<DraftSet>} | {type: 'saved'; sent: Draft; draft: Draft} | {type: 'conflict'} | {type: 'load'; draft: Draft} | {type: 'discardList'};
export function loggerReducer(state: LoggerState, action: LoggerAction): LoggerState {
 switch (action.type) {
  case 'edit': return state.conflict ? state : {...state, local: {...state.local, exercises: state.local.exercises.map((e, i) => i !== action.exercise ? e : {...e, sets: e.sets.map((s, j) => j !== action.set ? s : {...s, ...action.patch})})}};
  case 'saved': return {...state, saved: action.draft, local: sameInput(state.local, action.sent) ? action.draft : state.local};
  case 'conflict': return {...state, conflict: true, unsaved: changes(state.local, state.saved)};
  case 'load': return {...state, saved: action.draft, local: action.draft, conflict: false};
  case 'discardList': return {...state, unsaved: []};
 }
}
