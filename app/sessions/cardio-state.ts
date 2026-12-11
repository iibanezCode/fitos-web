import type {CardioEntry, Draft} from './types';
export type CardioUnsaved = {name: string; duration_s: number | null; distance_km: number | null; avg_hr: number | null; notes: string | null};
export type CardioState = {saved: Draft; local: Draft; conflict: boolean; unsaved: CardioUnsaved[]; syncedAt: number};
export const entriesOf = (draft: Draft): CardioEntry[] => draft.entries ?? [];
export function editable(entry: CardioEntry) {
 return {exercise_id: entry.exercise_id, duration_s: entry.running_since ? null : entry.duration_s, distance_km: entry.distance_km, avg_hr: entry.avg_hr, notes: entry.notes};
}
export function sameInput(a: Draft, b: Draft): boolean {
 return JSON.stringify(entriesOf(a).map(editable)) === JSON.stringify(entriesOf(b).map(editable)) && (!a.free || a.routine_name === b.routine_name);
}
export function changes(local: Draft, saved: Draft): CardioUnsaved[] {
 const before = entriesOf(saved);
 return entriesOf(local).flatMap((entry, i) => !before[i] || JSON.stringify(editable(entry)) !== JSON.stringify(editable(before[i]))
  ? [{name: entry.name || 'Ejercicio desconocido', duration_s: entry.duration_s, distance_km: entry.distance_km, avg_hr: entry.avg_hr, notes: entry.notes}] : []);
}
export type CardioAction =
 | {type: 'edit'; index: number; patch: Partial<CardioEntry>} | {type: 'rename'; name: string} | {type: 'addEntry'; entry: CardioEntry}
 | {type: 'saved'; sent: Draft; draft: Draft; at: number} | {type: 'conflict'} | {type: 'load'; draft: Draft; at: number} | {type: 'discardList'};
export const initialState = (draft: Draft, at: number): CardioState => ({saved: draft, local: draft, conflict: false, unsaved: [], syncedAt: at});
export function cardioReducer(state: CardioState, action: CardioAction): CardioState {
 switch (action.type) {
  case 'edit': return state.conflict ? state : {...state, local: {...state.local, entries: entriesOf(state.local).map((e, i) => i === action.index ? {...e, ...action.patch} : e)}};
  case 'rename': return state.conflict || !state.local.free ? state : {...state, local: {...state.local, routine_name: action.name}};
  case 'addEntry': return state.conflict ? state : {...state, local: {...state.local, entries: [...entriesOf(state.local), action.entry]}};
  case 'saved': {
   if (sameInput(state.local, action.sent)) return {...state, saved: action.draft, local: action.draft, syncedAt: action.at};
   const local = entriesOf(state.local);
   return {...state, saved: action.draft, syncedAt: action.at, local: {...action.draft, routine_name: state.local.free ? state.local.routine_name : action.draft.routine_name, entries: entriesOf(action.draft).map((s, i) => local[i] ? {...s, distance_km: local[i].distance_km, avg_hr: local[i].avg_hr, notes: local[i].notes, duration_s: s.running_since ? s.duration_s : local[i].duration_s} : s)}};
  }
  case 'conflict': return {...state, conflict: true, unsaved: changes(state.local, state.saved)};
  case 'load': return {saved: action.draft, local: action.draft, conflict: false, unsaved: [], syncedAt: action.at};
  case 'discardList': return {...state, unsaved: []};
 }
}
export const DAY_S = 86400;
export function entrySeconds(entry: CardioEntry, serverNow: string | undefined, syncedAt: number, now: number): number {
 const base = entry.duration_s ?? 0;
 if (!entry.running_since) return base;
 const since = Date.parse(entry.running_since), at = serverNow ? Date.parse(serverNow) : NaN;
 const marks = Number.isFinite(since) && Number.isFinite(at) ? at - since : 0;
 return Math.min(DAY_S, base + Math.max(0, Math.floor((marks + Math.max(0, now - syncedAt)) / 1000)));
}
export function formatClock(seconds: number): string {
 const total = Math.max(0, Math.floor(seconds)), p = (n: number) => String(n).padStart(2, '0');
 return p(Math.floor(total / 3600)) + ':' + p(Math.floor((total % 3600) / 60)) + ':' + p(total % 60);
}
export const runningIndex = (draft: Draft) => entriesOf(draft).findIndex(e => e.running_since);
